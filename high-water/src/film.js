/* Shared between the offline browser edition and the frame-accurate video export.
   The type, atmospheric light and silhouette cels are applied over the Wasm gate. */
const paintings = 'earth bay heels mark storm tide ruin reef hill seed dawn tree echo'.split(' ');
const lines = [
 [7.36,12.96,'On my sixth birthday, Mama caught me cheating.'],
 [13.55,17.24,'“Heels down, Lina.”'],
 [18.6,24.66,'She drew the line a little higher anyway.'],
 [32.44,37.66,'After the typhoon, I found Mama’s pencil.'],
 [38.07,43.02,'I used it to measure the sea.'],
 [44.1,49.07,'Twice we’d voted on moving the school uphill.'],
 [49.43,53.99,'Both times, I’d voted to wait.'],
 [59.32,65.01,'At low tide I can still find my desk.'],
 [66.07,71.32,'I carried our doorframe up to the new school.'],
 [71.7,75.91,'A boy helped me plant a tree.'],
 [76.12,81.54,'“Will there still be people here in a hundred years?”'],
 [81.76,84.13,'“I don’t know,” I said.'],
 [84.42,87.92,'“Then who’s it for?”'],
 [112.56,116.45,'“Heels down.”']
];
const dates = [[.44,5.56,2027],[25.9,31.2,2050],[54.84,59.12,2100],[88.24,94.52,2200]];
const smooth = v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
const fade = (t,a,b,d)=>smooth((t-a)/d)*smooth((b-t)/d);
function glow(c,x,y,r,rgb,amount) {
 const g=c.createRadialGradient(x,y,0,x,y,r);
 for(const [k,p] of [[0,1],[.085,.56],[.29,.24],[.69,.066],[1,0]])g.addColorStop(k,`rgba(${rgb},${p*amount})`);
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function cels(c,wasm){
 const data=new Float32Array(wasm.memory.buffer,wasm.sprites(),wasm.count()*8);
 for(let k=0;k<data.length;k+=8){
  const type=data[k],x=data[k+1]*1600,y=data[k+2]*900,r=data[k+3],theta=data[k+4],p=data[k+5],a=data[k+6],h=data[k+7];
  c.globalAlpha=a;
  switch(type){
  case 0: // star field
   c.fillStyle=h>.76?'#ffdeb6':'#cfebff';c.fillRect(x,y,r,r);
   if(r>1.54){c.globalAlpha=a*.23;c.fillRect(x-2*r,y,5*r,.8);c.fillRect(x,y-2*r,.8,5*r)}break;
  case 1: // slanted rain; draw clipped sheets in depth order
   c.fillStyle='#d1eedf';c.beginPath();c.moveTo(x,y);c.lineTo(x+theta*r,y+r);c.lineTo(x+theta*r+.7+r*.015,y+r);c.lineTo(x+.36,y);c.fill();break;
  case 2:
   c.fillStyle=h>.5?'#fff7d0':'#d7f0f4';c.beginPath();c.arc(x,y,r,0,6.29);c.fill();break;
  case 3: // tern, wings fold up before levelling in the glide
   c.save();c.translate(x,y);c.rotate(theta);c.scale(r,r);c.fillStyle='#172e34';
   c.beginPath();c.moveTo(-.38,.07);c.lineTo(-.14,-.025);c.quadraticCurveTo(.18,-.38-p*.59,.86,-.32-p*.78);c.quadraticCurveTo(.29,-.23-p*.49,.10,.028);c.lineTo(.47,.095);c.lineTo(.13,.136);c.quadraticCurveTo(-.28,-.21-p*.47,-1,-.12-p*.57);c.quadraticCurveTo(-.46,-.32-p*.63,-.04,.04);c.fill();c.restore();break;
  case 4: // reef fish: hinged tail, blue body, silver flank catches a sunbeam
   c.save();c.translate(x,y);c.rotate(theta);c.scale(r,Math.abs(r));c.fillStyle=h>.66?'#144257':'#0b3649';
   c.beginPath();c.moveTo(.47,0);c.bezierCurveTo(.23,-.224,.028,-.171,-.32,0);c.lineTo(-.52+.07*p,-.137+.056*p);c.quadraticCurveTo(-.47,.011,-.516+.07*p,.168+.044*p);c.lineTo(-.29,.04);c.quadraticCurveTo(.18,.284,.47,0);c.fill();
   c.globalAlpha=a*(.28+.21*p);c.fillStyle=h>.7?'#f3b644':'#8bdeda';c.beginPath();c.moveTo(.44,0);c.quadraticCurveTo(.23,-.21,-.29,.01);c.quadraticCurveTo(.09,-.05,.44,0);c.fill();c.restore();break;
  case 5:
   c.strokeStyle='#b9f6ff';c.lineWidth=.9;c.beginPath();c.arc(x,y,r,0,6.29);c.stroke();c.fillStyle='#ebffff';c.fillRect(x-r*.38,y-r*.82,r*.43,r*.29);break;
  case 6:
   c.save();c.translate(x,y);c.rotate(theta);c.scale(r,r*p);c.fillStyle=h>.59?'#af4923':h>.28?'#d8ab43':'#727824';
   c.beginPath();c.moveTo(-.58,0);c.quadraticCurveTo(-.10,-.46,.59,-.12);c.quadraticCurveTo(.14,.25,-.58,0);c.fill();c.restore();break;
  case 7:
   c.fillStyle='#fff9ce';c.fillRect(x-r,y,r*2,1.5);c.fillRect(x,y-r*.5,1.2,r);break;
  }
 }
 c.globalAlpha=1;
}
function exposure(c,i,t){
 c.save();c.globalCompositeOperation='screen';
 if([1,2,3,8,9,11,12,13].includes(i)){
  const x=[0,1385,1390,1490,0,0,0,0,265,1250,0,1440,1255,895][i];
  glow(c,x,200+60*Math.sin(.64*t),720,'255,168,61',.19+.038*Math.sin(2*t));
 } else if(i===7){
  glow(c,1090,50,900,'115,238,235',.23);
  for(let j=0;j<8;j++){
   const x=1080+j*78,y=Math.sin(t*1.12+j)*66;
   let g=c.createLinearGradient(x,0,x-600,870);g.addColorStop(0,'rgba(164,255,244,.115)');g.addColorStop(1,'rgba(127,226,225,0)');
   c.fillStyle=g;c.beginPath();c.moveTo(x-30,0);c.lineTo(x+6,0);c.lineTo(x-570+y,900);c.lineTo(x-805+y,900);c.fill();
  }
 } else if(i===0||i===10||i===14){
  const u=i===0?t/7:i===10?(t-87.5)/8.5:(t-118.6)/7.4;
  glow(c,1210-300*u,170,1150,'18,82,161',.12);
  if(i!==14)glow(c,1420-130*u,141,330,'250,191,110',.24+.08*Math.sin(4*u));
 }
 c.restore();
}
function setText(c,size,family){c.font=`600 ${size}px ${family}, serif`;c.textBaseline='alphabetic'}
function smallCaps(c,s,x,y,size,spacing,center=false){
 setText(c,size,'Plex');c.textAlign='left';
 const dx=c.measureText('E').width+spacing;
 if(center)x-=(dx*s.length-spacing)/2;
 for(const ch of s){c.fillText(ch,x,y);x+=dx;}
}
function letter(c,t,portrait,still,left){
 let say='',opacity=0;
 c.save();
 for(const [a,b,y] of dates){
  if(t<=a||t>=b)continue;
  if(portrait)c.translate(left*1600-68,0);
  const alpha=fade(t,a,b,.78);c.globalAlpha=alpha;
  const drift=still?0:12*(1-smooth((t-a)/1.45));
  const dark=c.createLinearGradient(0,0,955,0);
  dark.addColorStop(0,'rgba(2,12,17,.59)');dark.addColorStop(1,'rgba(2,10,12,0)');c.fillStyle=dark;c.fillRect(0,0,955,900);
  c.fillStyle='#f8e9c8';smallCaps(c,'EARTH',143,362+drift,portrait?38:28,10);
  c.fillStyle='#fff6e4';setText(c,portrait?187:160,'Cormorant');c.textAlign='left';c.fillText(String(y),131,506+drift);
  const length=(still?1:smooth((t-a-.19)/1.35))*126;
  c.fillStyle='#f87e52';c.beginPath();c.moveTo(141,546);c.lineTo(141+length,542);c.lineTo(141+length,546);c.lineTo(143,550);c.fill();
 }
 for(const [a,b,text] of lines){
  if(t<=a||t>=b)continue;
  say=text;opacity=fade(t,a,b,.48);
  if(portrait)break;
  c.globalAlpha=opacity;
  const g=c.createLinearGradient(0,506,0,900);
  g.addColorStop(0,'rgba(3,10,11,0)');g.addColorStop(.62,'rgba(3,10,11,.50)');g.addColorStop(1,'rgba(3,10,11,.79)');c.fillStyle=g;c.fillRect(0,506,1600,394);
  setText(c,48,'Cormorant');c.textAlign='center';c.fillStyle='#fff8e9';c.shadowColor='rgba(3,8,13,.95)';c.shadowBlur=7;c.shadowOffsetY=2;c.fillText(text,800,793,1408);c.shadowBlur=c.shadowOffsetY=0;
 }
 if(t>119){
  c.globalAlpha=smooth((t-119)/1.84);c.fillStyle='#fff3d9';setText(c,94,'Cormorant');c.textAlign='center';c.fillText('A Little Higher',800,593);
  c.fillStyle='#f4ab77';smallCaps(c,'A FILM BY SAPPHIRE',800,671,19,6,true);
 }
 c.restore();return {say,opacity};
}
function makeFilm(wasm,ctx,surface,load){
 const raw=surface(16,9),r=raw.getContext('2d',{alpha:false});
 const slots=[-1,-1];let image;
 function shot(i,t,opacity,w,h,still){
  const slot=i%2,id=wasm.plate(i);
  if(slots[slot]!==id){load(id,new Uint8ClampedArray(wasm.memory.buffer,wasm.input(slot),1664*936*4));slots[slot]=id;}
  if(raw.width!==w||raw.height!==h){raw.width=w;raw.height=h;image=r.createImageData(w,h);}
  const ptr=wasm.paint(i,t,w,h,slot,still?1:0);
  image.data.set(new Uint8ClampedArray(wasm.memory.buffer,ptr,w*h*4));r.putImageData(image,0,0);
  r.save();r.scale(w/1600,h/900);exposure(r,i,still?0:t);cels(r,wasm);r.restore();
  ctx.globalAlpha=opacity;ctx.drawImage(raw,0,0,1600,900);ctx.globalAlpha=1;
 }
 return function frame(t,units,portrait=false,still=false,poster=false){
  const i=wasm.shot(t),a=wasm.dissolve(t),w=units*16,h=units*9;
  ctx.setTransform(ctx.canvas.width/1600,0,0,ctx.canvas.height/900,0,0);
  shot(i,t,1,w,h,still);
  if(a>0)shot(i+1,t,a,w,h,still);
  if(t>24.71&&t<26.15){ctx.fillStyle=`rgba(0,6,11,${.93*fade(t,24.71,26.15,.65)})`;ctx.fillRect(0,0,1600,900)}
  if(t>86.88&&t<88.17){ctx.fillStyle=`rgba(0,3,7,${fade(t,86.88,88.17,.62)})`;ctx.fillRect(0,0,1600,900)}
  if(poster)return;
  // A second framing pass: follow the focal point of each shot on portrait
  // screens without cutting off the year, the children's faces, or a line.
  let left=0;
  if(portrait){
   const centers=[.62,.56,.565,.538,.51,.58,.535,.50,.665,.5,.618,.597,.46,.53,.5];
   const focus=centers[i]+a*((centers[i+1]??.5)-centers[i]);
   left=Math.max(0,Math.min(1-portrait,focus-.5*portrait));
   ctx.canvas.style.setProperty('--offset',String(left));
  }
  return letter(ctx,t,portrait,still,left);
 };
}
if(typeof module==='object' && module.exports)module.exports={makeFilm,paintings,lines,dates,smallCaps,setText};
