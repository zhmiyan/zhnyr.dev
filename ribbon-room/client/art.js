import { papers, costumes } from '../core/booth.js';
import { decode, encode, slots, find, colors, tones, covered } from '../core/studio.js';
import { starlight } from '../core/stars.js';
import { flavors, ingredient } from '../core/cafe.js';
import { drawSky } from './observatory.js';

const atlases = {};
const sprites = new Map();
// width, height, first row on the editing mask, x and y on the paper doll
const pieces = {
  hair:[384,272,0,0,0], tops:[320,224,544,32,222],
  bottoms:[320,144,992,32,332], shoes:[192,192,1280,96,464],
  dresses:[320,256,0,32,222], bows:[320,320], pals:[320,320]
};
// Parallel texture and tone-mask pages; original atlas coordinates stay stable.
const sheets={
  tops:['tops','tailor'],bottoms:['bottoms','pleats'],shoes:['shoes','steps'],
  dresses:['gala','day'],bows:['bows','flowers','jewels','treats','tickets']
};
const fabricOffset={tailor:0,pleats:448,steps:736,gala:1120,day:1632};
const clips = [
  [-89,57,132,-.32], [-30,34,204,-.2], [0,25,133,0],
  [0,52,236,0], [92,61,132,.27], [-88,78,98,-.35]
];
const canvasOf = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
const rgb = hex => hex.slice(1).match(/../g).map(x => parseInt(x,16));

export async function loadArt(images) {
  await Promise.all(Object.entries(images).map(async ([name,url]) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    atlases[name] = image;
  }));
}

// The mask's white regions are skin, gray is protected, and black takes dye.
// Map shadows and highlights separately to keep dark seams and white lace.
function tint(ctx,box,maskY,skin,dye,mid,atlas) {
  const [x,y,w,h] = box;
  const pixels = ctx.getImageData(0,0,w,h);
  const data = pixels.data;
  let mask;
  if (maskY != null) {
    const sample = canvasOf(w,h).getContext('2d');
    const offset=fabricOffset[atlas];
    const map=offset==null ? atlases.mask : atlases.weave;
    sample.drawImage(map,x,y+(offset??maskY),w,h,0,0,w,h);
    mask = sample.getImageData(0,0,w,h).data;
  }
  const scale = rgb(tones[skin]).map((c,i) => c/[253,220,204][i]);
  const hue = dye && rgb(colors[dye]);
  for (let n=0; n<data.length; n+=4) {
    if (!data[n+3]) continue;
    const m = mask ? mask[n] : 0;
    const tan = Math.max(0,(m-128)/127);
    const light = .29*data[n]+.56*data[n+1]+.15*data[n+2];
    const strength = hue ? Math.max(0,1-m/127)*Math.max(0,Math.min(1,(light-16)/28,(253-light)/22)) : 0;
    for (let j=0;j<3;j++) {
      let v = data[n+j]*(1+tan*(scale[j]-1));
      if (strength) {
        const target = light < mid ? hue[j]*light/mid : hue[j]+(255-hue[j])*(light-mid)/(255-mid);
        v += (target-v)*strength;
      }
      data[n+j] = v;
    }
  }
  ctx.putImageData(pixels,0,0);
}

function scene(index,id) {
  if (index>=6) {
    const img=atlases[id];
    const span=Math.min(img.width,img.height);
    const ctx=canvasOf(1024,1024).getContext('2d');
    ctx.drawImage(img,(img.width-span)/2,(img.height-span)/2,span,span,0,0,1024,1024);
    return ctx.canvas;
  }
  if (index === 0) return atlases.room;
  if (index === 5) {
    const ctx = canvasOf(1024,1024).getContext('2d');
    ctx.drawImage(atlases.room,0,0);
    const frame = ctx.getImageData(0,0,1024,1024);
    for (let i=0;i<frame.data.length;i+=4) {
      const [r,g,b] = [frame.data[i],frame.data[i+1],frame.data[i+2]];
      frame.data[i]=b*.84; frame.data[i+1]=g*.86; frame.data[i+2]=r*.9+25;
    }
    ctx.putImageData(frame,0,0);
    return ctx.canvas;
  }
  const ctx = canvasOf(613,613).getContext('2d');
  const n = index-1;
  ctx.drawImage(atlases.places,n%2*613,Math.floor(n/2)*613,613,613,0,0,613,613);
  return ctx.canvas;
}

export function sprite(key,id,look) {
  const item = find(key,id);
  if (!item) return null;
  const tone = pieces[key]?.[2] == null ? 'peach' : (look?.tone ?? 'peach');
  const dye = look?.[key] === id && look.dye[key];
  const cacheKey = [key,id,tone,dye].join('/');
  if (sprites.has(cacheKey)) return sprites.get(cacheKey);
  let result;
  if (key === 'scenes') result = scene(item.index,id);
  else {
    const [w,h,maskY] = pieces[key];
    const atlas=sheets[key]?.[Math.floor(item.index/6)] ?? key;
    const box = [item.index%3*w,Math.floor(item.index%6/3)*h,w,h];
    const ctx = canvasOf(w,h).getContext('2d');
    ctx.drawImage(atlases[atlas],...box,0,0,w,h);
    if (tone !== 'peach' || dye) tint(ctx,box,maskY,tone,dye,item.mid,atlas);
    result = ctx.canvas;
  }
  if (sprites.size >= 84) sprites.delete(sprites.keys().next().value);
  sprites.set(cacheKey,result);
  return result;
}

export function thumbnail(key,id,look) {
  const ctx = canvasOf(252,192).getContext('2d');
  let tile = sprite(key,id,look);
  const index = find(key,id).index;
  // Crop to the garment in the drawer. The composite on the stage keeps its limbs.
  const ends = [165,164,142,159,145,177,177,175,164,172,169,169];
  const cuffs = [149,154,97,168,108,174];
  const socks = [73,30,56,60,69,64,62,60,48,62,58,60];
  if (key==='dresses' || (index>=6 && key==='tops')) {
    // Hide skin on the rack without trimming the scalloped hem or sleeves.
    const [w,h]=pieces[key];
    const page=sheets[key][Math.floor(index/6)];
    const cut=canvasOf(w,h).getContext('2d',{willReadFrequently:true});
    cut.drawImage(atlases.weave,index%3*w,fabricOffset[page]+Math.floor(index%6/3)*h,w,h,0,0,w,h);
    const mask=cut.getImageData(0,0,w,h).data;
    cut.clearRect(0,0,w,h);cut.drawImage(tile,0,0);
    const image=cut.getImageData(0,0,w,h);
    for(let i=0;i<mask.length;i+=4) if(mask[i]>42)image.data[i+3]=0;
    cut.putImageData(image,0,0);tile=cut.canvas;
  } else if (key === 'tops') {
    const cut = canvasOf(tile.width,tile.height).getContext('2d');
    cut.drawImage(tile,0,0);
    const cuff = cuffs[index];
    for (let y=cuff;y<=ends[index]+3;y++) {
      let half = 81;
      if (index===2) half = 43 + Math.max(0,(y-104)*.35);
      if (index===4) half = 57;
      const end = Math.round(tile.width/2-half);
      cut.clearRect(0,y,end,1);
      cut.clearRect(tile.width-end,y,end,1);
    }
    tile = cut.canvas;
  }
  const crop = { hair:[0,0,384,264], tops:[24,3,272,ends[index]],
    bottoms:[41,0,238,[114,106,113,110,114,102,116,108,119,105,115,116][index]],
    dresses:[10,6,300,230],
    shoes:[2,socks[index],188,192-socks[index]], bows:[0,18,320,284],
    pals:[0,0,320,320] }[key] || [0,0,tile.width,tile.height];
  const scale = Math.min(250/crop[2],190/crop[3]);
  const w = crop[2]*scale, h = crop[3]*scale;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tile,...crop,(252-w)/2,(192-h)/2,w,h);
  return ctx.canvas;
}

function ground(ctx,x,y,width) {
  ctx.save();
  ctx.translate(x,y); ctx.scale(width,width*.18);
  const shadow = ctx.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,'#5c21386e'); shadow.addColorStop(1,'#57243e00');
  ctx.fillStyle = shadow; ctx.fillRect(-1,-1,2,2); ctx.restore();
}

export function render(canvas,look) {
  const {width:w,height:h} = canvas;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const bgWidth = Math.max(h,w);
  ctx.drawImage(sprite('scenes',look.scenes),(w-bgWidth)/2,0,bgWidth,h);
  const unit = h/1024;
  const scale = unit*1.19;
  const foot = .863*h, center = look.pals ? w*.478 : w/2;
  const size = Math.min(218*unit,w*.26);
  const x = Math.min(w-size*.57,center+258*unit);
  if (find('scenes',look.scenes).index>=6) {
    // Story art can end in open water. Give the doll and pet a shared footing.
    const width=Math.min(w*.98,(look.pals?711:510)*unit);
    const height=(look.pals?141:107)*unit;
    const mid=look.pals?Math.min((center+x)/2,w*.99-width/2):center;
    ctx.drawImage(atlases.display,mid-width/2,foot-height*.39,width,height);
  }
  drawDoll(ctx,look,center,foot,scale,unit);
  if (look.pals) {
    const y = foot+size*.09;
    ground(ctx,x,y-5*unit,size*.51);
    ctx.drawImage(sprite('pals',look.pals),x-size/2,y-size,size,size);
  }
  const alt = slots.filter(k=>!covered(look,k)).map(k => find(k,look[k])?.label).filter(Boolean).join(', ');
  canvas.setAttribute('aria-label',alt);
  return canvas;
}

function drawDoll(ctx,look,center,foot,scale,unit=scale/1.19) {
  ground(ctx,center,foot-5*unit,168*unit);
  ctx.save();
  ctx.translate(center-192*scale,foot-647*scale);
  ctx.scale(scale,scale);
  const layers=look.dresses ? ['shoes','dresses','hair'] : ['shoes','bottoms','tops','hair'];
  for (const key of layers) {
    ctx.drawImage(sprite(key,look[key],look),pieces[key][3],pieces[key][4]);
  }
  if (look.bows) {
    const [x,y,size,angle] = clips[find('bows',look.bows).index] ?? [-91,76,93,-.18];
    ctx.translate(x+192,y); ctx.rotate(angle);
    ctx.drawImage(sprite('bows',look.bows,look),-size/2,-size/2,size,size);
  }
  ctx.restore();
}

// Use the exact same petals on the workbench, the character sprite and the photo.
export function corsage(ids) {
  const canvas=canvasOf(420,310);
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(sprite('bows','ribbon'),85,65,250,250);
  for(const [slot,x,y,size] of [[1,0,49,160],[2,260,49,160],[0,103,2,214]]) {
    if (ids[slot]) ctx.drawImage(sprite('bows',ids[slot]),x,y,size,size);
  }
  return canvas;
}
export function withPin(id,ids) {
  const model=atlases[id];
  const c=canvasOf(model.width,model.height);
  const ctx=c.getContext('2d');
  ctx.drawImage(model,0,0);
  const [x,y]=id.startsWith('ren') ? [.798,.555] : [.875,.572];
  const size=model.height*.099;
  ctx.shadowColor='#36152596';ctx.shadowBlur=4;ctx.shadowOffsetY=3;
  ctx.drawImage(corsage(ids),x*c.width-size*.5,y*c.height-size*.4,size,size*31/42);
  c.dataset.flowers=ids.join(',');
  c.id='lapel';
  c.className='hero';
  return c;
}

// A booth print is a deterministic recipe. Render it identically on the desk,
// on the proof, on a shared fragment, in the album and at export resolution.
export function boothPrint(canvas,{partner,outfit,frame,chapter=false}) {
  const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
  const look=decode(outfit),second=decode(partner);
  const {stage,style,paper,flip,marks,caption}=frame;
  const [,baseColor,ink]=papers[paper];
  ctx.fillStyle=baseColor;ctx.fillRect(0,0,1080,1260);
  const img=atlases[stage],square=Math.min(img.width,img.height);
  const focus=stage==='pier'?.69:.5;
  ctx.drawImage(img,(img.width-square)*focus,(img.height-square)/2,square,square,32,32,1016,1016);
  ctx.drawImage(atlases.display,60,790,960,201);
  const you=flip?747:333,other=1080-you;
  const person=partner==='leo'?'Lia':partner==='ren'?'Rina':'Friend';
  if(second)drawDoll(ctx,second,other,882,1.02);
  else {
    const guest=atlases['mini'+(style*2+(partner==='leo'?1:0))];
    const w=guest.width*665/guest.height;
    ground(ctx,other,876,142);ctx.drawImage(guest,other-w/2,217,w,665);
  }
  drawDoll(ctx,look,you,882,1.02);
  if(look.pals){
    ground(ctx,540,943,113);ctx.drawImage(sprite('pals',look.pals),442,760,196,196);
  }
  for(const [id,x,y] of marks)ctx.drawImage(sprite('bows',id),x-88,y-88,176,176);
  const label=caption.trim() || (second?'Side by side':'You & '+person);
  ctx.textAlign='center';ctx.fillStyle=ink;ctx.font='660 66px Petal,serif';ctx.fillText(label,540,1142,940);
  ctx.font='900 26px Button,sans-serif';
  ctx.fillText('RIBBON ROOM     ·     '+(chapter?person.toUpperCase()+' & ME     ·     CHAPTER V':'POCKET BOOTH'),540,1211);
  canvas.setAttribute('aria-label',`${label} · ${second?'Two looks':person+' in '+costumes[style]} · ${marks.length} stickers`);
  return canvas;
}

// Print from the recorded looks, rather than taking a screenshot of the live scene.
export function drawPostcard(canvas,{look,who,name,title,pin,sky,dish,place,flip,message,frame}) {
  if(frame)return boothPrint(canvas,{partner:who,outfit:encode(look),chapter:true,
    frame:{...frame,stage:place,flip,caption:message.trim()||frame.caption}});
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.fillStyle='#fff7e9';ctx.fillRect(0,0,1080,1260);
  const back=atlases[place];
  const span=Math.min(back.width,back.height);
  const focus=place==='platform' ? .78 : place==='hill' ? .69 : .5;
  ctx.drawImage(back,(back.width-span)*focus,(back.height-span)/2,span,span,32,32,1016,1016);
  if (sky) {
    const shade=ctx.createLinearGradient(0,32,0,430);
    shade.addColorStop(0,'#090f36b3');shade.addColorStop(1,'#090f3600');
    ctx.fillStyle=shade;ctx.fillRect(32,32,1016,400);
    drawSky(ctx,sky,starlight(look),282,49,516,310);
  }
  const left=dish?337:sky?372:333;
  const heroineX=flip ? 1080-left : left;
  const partnerX=1080-heroineX;
  const foot=dish?884:sky?957:930;
  const partner=atlases['mini'+((dish?6:sky?4:pin?2:0)+(who==='leo'?1:0))];
  const height=dish?676:sky?606:775,width=partner.width*height/partner.height;
  if(dish)ctx.drawImage(atlases.display,58,805,964,183);
  ground(ctx,partnerX,foot-7,sky?148:192);
  ctx.drawImage(partner,partnerX-width/2,foot-height,width,height);
  drawDoll(ctx,look,heroineX,foot,dish ? 1.04 : sky ? .93 : 1.17);
  if(look.pals) {
    const petX=dish?(flip?906:174):540, petY=dish?916:974;
    ground(ctx,petX,petY-9,135);
    const size=dish?166:sky?178:242;
    ctx.drawImage(sprite('pals',look.pals),petX-size/2,petY-size,size,size);
  }
  if(dish)ctx.drawImage(sundae(dish.parts),388,676,304,342);
  if(pin) ctx.drawImage(corsage(pin),partnerX+24,foot-height*.588,115,85);
  ctx.textAlign='center';ctx.fillStyle='#7d3948';ctx.font='600 73px Chapter,serif';
  ctx.fillText(message.trim() || title,540,1141,910);
  ctx.font='900 26px Button,sans-serif';ctx.fillStyle='#844e50';
  ctx.fillText(`RIBBON ROOM     ·     ${name.toUpperCase()} & ME     ·     CHAPTER ${dish?'IV':sky?'III':pin?'II':'I'}`,540,1206);
  canvas.setAttribute('aria-label',`You and ${name} · ${message.trim() || title}`);
}

export function writeNote(canvas,photo,lines) {
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff6e3'; ctx.fillRect(0,0,1080,1260);
  ctx.textAlign='left';
  ctx.fillStyle='#8d3847';ctx.font='900 34px Button,sans-serif';
  if(photo.frame){
    ctx.fillText('JUBILEE PIER    /    CARRIAGE NINE',87,122);
    for(const [i,[id]] of photo.frame.marks.slice(0,6).entries())ctx.drawImage(sprite('bows',id),84+i*144,155,124,124);
  } else if (photo.sky) {
    const {sky,look}=photo;
    ctx.drawImage(atlases.dome,22,20,1036,486);
    ctx.fillStyle='#080e30a8';ctx.fillRect(22,20,1036,486);
    ctx.textAlign='center';ctx.fillStyle='#ffedc2';ctx.font='900 25px Button,sans-serif';
    ctx.fillText(`STARLING HILL    /    ${sky.points.length} STARS`,540,72);
    drawSky(ctx,sky,starlight(look),284,74,512,308);
    ctx.font='600 70px Chapter,serif';ctx.fillText(sky.name,540,460,942);
    ctx.textAlign='left';
  } else {
    ctx.fillText('LIGHTHOUSE BAY    /    RETURN TICKET',87,122);
    ctx.save();ctx.translate(900,153);ctx.rotate(.15);
    ctx.drawImage(corsage(photo.pin),-125,-90,250,185);ctx.restore();
  }
  ctx.fillStyle='#412945';ctx.font=photo.sky?'500 54px Hand,serif':'500 66px Hand,serif';
  let y=photo.sky?600:345;
  for (const message of lines) {
    let row='';
    for (const part of message.split(' ')) {
      if (ctx.measureText(row+' '+part).width>885) {
        if(row) {ctx.fillText(row,86,y,900); y+=photo.sky?62:82;}
        row='';
      }
      row+= (row?' ':'')+part;
    }
    ctx.fillText(row,86,y,900);y+=photo.sky?92:133;
  }
  ctx.textAlign='right';ctx.font='500 100px Hand,serif';
  ctx.fillText('— '+photo.name,969,1090);
  ctx.fillStyle='#8d3847';ctx.font='900 32px Button,sans-serif';ctx.textAlign='center';
  ctx.fillText(photo.frame?'RIBBON ROOM    ·    THE LAST PICTURE':photo.sky?'RIBBON ROOM    ·    A SKY OF OUR OWN':'RIBBON ROOM    ·    TWO SEATS TO THE SEA',540,1190);
  canvas.setAttribute('aria-label',photo.name+': '+lines.join(' '));
}

// Print three saved outfits in the order chosen, using the live scene compositor.
export function drawStrip(looks,caption) {
  const canvas=canvasOf(1800,792), ctx=canvas.getContext('2d');
  canvas.id='trio';canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',looks.map(caption).join(' · '));
  ctx.fillStyle='#fff6e9';ctx.fillRect(0,0,1800,792);
  ctx.fillStyle='#9e3858';ctx.textAlign='center';ctx.font='700 48px Petal,serif';
  ctx.fillText('Ribbon Room',900,68);
  const scene=canvasOf(556,556);
  looks.forEach((look,i)=>{
    const x=42+i*580;
    ctx.drawImage(render(scene,look),x,106);
    ctx.fillStyle='#bd6680';ctx.font='900 22px Button,sans-serif';
    ctx.fillText('0'+(i+1),x+278,704);
    ctx.fillStyle='#5b2d41';ctx.font='650 40px Petal,serif';
    ctx.fillText(caption(look),x+278,756,535);
  });
  return canvas;
}

// The three transparent illustrations meet at the rim, scoop and garnish.
// The tray, reveal, photo and recipe use the same geometry and uncropped layers.
function drawLayer(ctx,i,id,x,y,size) {
  const atlas=atlases[['cups','scoops','treats'][i]];
  const {index}=ingredient(i,id);
  ctx.drawImage(atlas,index%3*320,Math.floor(index/3)*320,320,320,x,y,size,size);
}
export function sampleLayer(i,id) {
  const c=canvasOf(154,138);
  drawLayer(c.getContext('2d'),i,id,0,-8,154);
  return c;
}
export function sundae(parts,c=canvasOf(480,540)) {
  const ctx=c.getContext('2d');ctx.clearRect(0,0,480,540);ctx.imageSmoothingQuality='high';
  if(parts[0])ground(ctx,240,515,150);
  for(const [i,y,size] of [[0,198,398],[1,59,318],[2,3,158]]) {
    if(parts[i])drawLayer(ctx,i,parts[i],240-size/2,y,size);
  }
  const desc=parts.map((id,i)=>ingredient(i,id)?.label).filter(Boolean).join(', ');
  c.setAttribute('role','img');c.setAttribute('aria-label',desc||'Choose a sundae base');return c;
}
export function recipeCard(canvas,dish,note,signer) {
  const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.fillStyle='#fff5e5';ctx.fillRect(0,0,1080,1260);
  ctx.drawImage(atlases.parlor,30,30,1020,574);
  ctx.fillStyle='#39171a55';ctx.fillRect(30,30,1020,574);
  ctx.drawImage(sundae(dish.parts),278,76,524,590);
  ctx.textAlign='center';ctx.fillStyle='#963c57';ctx.font='900 26px Button,sans-serif';
  ctx.fillText('S U G A R B E L L    /    S U N D A E   B A R',540,704);
  ctx.font='700 70px Petal,serif';ctx.fillText(dish.name,540,794,932);
  const items=flavors(dish.parts);
  ctx.fillStyle='#633844';ctx.font='800 35px Button,sans-serif';ctx.fillText(items.join('  ·  '),540,859,969);
  if(note){
    ctx.font='500 52px Hand,serif';
    let y=949;
    for(const line of note){
      let row='';
      for(const word of line.split(' ')){
        if(row && ctx.measureText(row+' '+word).width>920){ctx.fillText(row,540,y,930);y+=55;row='';}
        row+=(row?' ':'')+word;
      }
      ctx.fillText(row,540,y,930);y+=57;
    }
    ctx.textAlign='right';ctx.font='500 76px Hand,serif';ctx.fillText('— '+signer,974,1196);
  }else{
    for(const [i,id] of dish.parts.entries())drawLayer(ctx,i,id,146+i*280,900,220);
    ctx.font='800 31px Button,sans-serif';ctx.fillText('RIBBON ROOM    ·    MY RECIPE',540,1194);
  }
  canvas.setAttribute('aria-label',[dish.name,...items,...(note||[]),signer].filter(Boolean).join(' · '));
  return canvas;
}