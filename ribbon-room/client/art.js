import { slots, find, colors, tones } from '../core/studio.js';

const atlases = {};
const sprites = new Map();
// width, height, first row on the editing mask, x and y on the paper doll
const pieces = {
  hair:[384,272,0,0,0], tops:[320,224,544,32,222],
  bottoms:[320,144,992,32,332], shoes:[192,192,1280,96,464],
  bows:[320,320], pals:[320,320]
};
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
function tint(ctx,box,maskY,skin,dye,mid) {
  const [x,y,w,h] = box;
  const pixels = ctx.getImageData(0,0,w,h);
  const data = pixels.data;
  let mask;
  if (maskY != null) {
    const sample = canvasOf(w,h).getContext('2d');
    sample.drawImage(atlases.mask,x,y+maskY,w,h,0,0,w,h);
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

function scene(index) {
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
  if (key === 'scenes') result = scene(item.index);
  else {
    const [w,h,maskY] = pieces[key];
    const box = [item.index%3*w,Math.floor(item.index/3)*h,w,h];
    const ctx = canvasOf(w,h).getContext('2d');
    ctx.drawImage(atlases[key],...box,0,0,w,h);
    if (tone !== 'peach' || dye) tint(ctx,box,maskY,tone,dye,item.mid);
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
  const ends = [165,164,142,159,145,177];
  const cuffs = [149,154,97,168,108,174];
  const socks = [73,30,56,60,69,64];
  if (key === 'tops') {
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
    bottoms:[41,0,238,[114,106,113,110,114,102][index]],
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
  ground(ctx,center,foot-5*unit,168*unit);
  ctx.save();
  ctx.translate(center-192*scale,foot-647*scale);
  ctx.scale(scale,scale);
  for (const key of ['shoes','bottoms','tops','hair']) {
    ctx.drawImage(sprite(key,look[key],look),pieces[key][3],pieces[key][4]);
  }
  if (look.bows) {
    const [x,y,size,angle] = clips[find('bows',look.bows).index];
    ctx.translate(x+192,y); ctx.rotate(angle);
    ctx.drawImage(sprite('bows',look.bows,look),-size/2,-size/2,size,size);
  }
  ctx.restore();
  if (look.pals) {
    const size = Math.min(218*unit,w*.26);
    const x = Math.min(w-size*.57,center+258*unit);
    const y = foot+size*.09;
    ground(ctx,x,y-5*unit,size*.51);
    ctx.drawImage(sprite('pals',look.pals),x-size/2,y-size,size,size);
  }
  const alt = slots.map(k => find(k,look[k])?.label).filter(Boolean).join(', ');
  canvas.setAttribute('aria-label',alt);
  return canvas;
}
