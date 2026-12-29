import {clamp,impact} from './feel.js';
const art='bud ember frost thorn crown bat mushroom wisp squire archer mage champion dash slam gem royal ring'.split(' ');
export async function loadArt(){
 const pictures={};await Promise.all(art.map(async id=>{const i=new Image();i.src=`./assets/${id}.webp`;await i.decode();pictures[id]=i}));return pictures;
}
export function edge(a,w,h){
 if(a.x>7&&a.x<w-7&&a.y>8&&a.y<h-6)return null;
 const dx=a.x-w/2,dy=a.y-h/2,t=Math.min((w/2-17)/Math.abs(dx),(h/2-90)/Math.abs(dy));
 return {x:w/2+t*dx,y:h/2+t*dy,angle:Math.atan2(dy,dx)};
}
const colors={bud:'#61ffd6',crown:'#ffdf6e',thorn:'#bcff67',ember:'#ff9952',frost:'#93eaff'};
export function createInk(canvas,art){
 const c=canvas.getContext('2d');let w=0,h=0,items=[],pr,flat,calm,t;
 function resize(width,height,ratio){w=width;h=height;canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);c.setTransform(ratio,0,0,ratio,0,0)}
 function oval(a,x,y,fill,stroke,width=2){
  c.beginPath();c.ellipse(a.x,a.y,Math.max(.01,x),Math.max(.01,y),0,0,6.284);
  if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function line(a,b,color,width){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineWidth=width;c.strokeStyle=color;c.stroke()}
 function text(s,a,color,size){c.font=`${size}px Lilita, sans-serif`;c.lineWidth=3.7;c.strokeStyle='#15252a';c.strokeText(s,a.x,a.y);c.fillStyle=color;c.fillText(s,a.x,a.y)}
 function unit(o){return pr(o.x+1,0,o.z).x-pr(o.x,0,o.z).x}
 function aim(o){
  if(!(o.wind>0))return;
  const src=pr(o.x,.72,o.z),dest=pr(o.tx,.04,o.tz),power=clamp(1-o.wind/o.windMax,0,1);
  const r=Math.max(9,unit({x:o.tx,z:o.tz})*o.range);
  if(o.kind==='archer'){
   c.lineCap='round';line(src,dest,'#6f172c88',7);c.setLineDash([7,5]);line(src,dest,'#ffb584',2+power);c.setLineDash([]);
   oval(dest,9,8,'#ff6c5988','#fff3c6');
  }else{
   oval(dest,r,r*.77,'#ff432c42','#932031',4);oval(dest,r,r*.77,null,'#ff9983',2);
   oval(dest,r*power,r*.77*power,'#ff642b55','#fff4c8',1.6);
  }
 }
 function sprite(o,id,size,a){
  const m=unit(o),side=m*size;const lift=calm?0:Math.abs(Math.sin(t*7+o.id))*Math.min(.22,Math.hypot(o.vx||0,o.vz||0)*.034);
  const bounce=id==='bat'||id==='wisp'?.55:0;
  oval(a,m*o.r,m*o.r*.55,'#08291e69');
  c.save();c.translate(a.x,a.y-(bounce+lift)*m);c.rotate(calm?0:clamp((o.vx||0)*.018,-.25,.25));
  c.drawImage(art[id]||art.squire,-side*.5,-side*.84,side,side);c.restore();
 }
 function actor(o,hero=false,enemy=false){
  const a=pr(o.x,0,o.z),m=unit(o),r=m*o.r;
  const big=o.kind==='champion';const size=hero?o.r*2.65:big?2.95:enemy?2:1.36;
  if(flat)sprite(o,hero?o.form:o.kind,size,a);
  if(hero){
   oval(a,r*1.19,r*.83,null,'#12322a9e',4);oval(a,r*1.19,r*.83,null,colors[o.form],2);
   if(o.invuln>.01){const q=pr(o.x,.48,o.z);oval(q,r*1.46,r*1.3,'#b6ffe82b','#d1ffeb',2)}
   if(t<3.2){const y=a.y-m*size*.95-10;text('YOU',{x:a.x,y},'#a3ffcd',15);}
  }
  if(enemy){
   const p=edge(a,w,h);
   if(p){c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.beginPath();c.moveTo(9,0);c.lineTo(-5,6);c.lineTo(-5,-6);c.closePath();c.lineWidth=2;c.strokeStyle='#681329';c.stroke();c.fillStyle='#ff9073';c.fill();c.restore();return}
   const y=a.y-size*m*(flat?.89:.81)-4,bw=clamp(m*(big?2.5:1.12),big?41:19,big?86:42);
   c.fillStyle='#301d28';c.fillRect(a.x-bw*.5-1,y-1,bw+2,6);c.fillStyle=big?'#ffcc59':'#ff6759';c.fillRect(a.x-bw*.5,y,bw*clamp(o.hp/o.maxHp,0,1),4);
   if(o.wind>0)text('!',{x:a.x,y:y-5},'#ffdc64',21);
  }
 }
 function events(s,dt){
  for(const e of s.events){
   if(!Number.isFinite(e.x+e.z))continue;
   const {color,sparks}=impact(e,calm);
   const caption=e.type==='perfect'?'Perfect!':e.type==='hurt'?`−${Math.round(e.damage)}`:e.type==='hit'?Math.round(e.damage):'';
   if(caption)items.push({...e,life:.57,span:.57,color,caption,offset:Math.random()*.38-.19});
   if(['dash','slam','kill','evolve','perfect'].includes(e.type))items.push({...e,span:.36,life:.36,color,ring:true});
   if(flat){for(let i=0;i<sparks;i++)items.push({...e,span:.4,life:.4,color,dx:Math.random()*8-4,dz:Math.random()*8-4,dy:Math.random()*5})}
  }
  if(items.length>260)items.splice(0,items.length-260);
  items=items.filter(it=>{
   const k=1-it.life/it.span,age=k*it.span,m=unit(it);c.globalAlpha=Math.min(1,(1-k)*2);
   if(it.ring){const r=m*(.25+(it.type==='slam'?(it.range||3.35):1.1)*(1-(1-k)**3));oval(pr(it.x,.1,it.z),r,r*.78,null,it.color,4-k*3)}
   else if(it.caption){const a=pr(it.x+it.offset,1.45+1.38*k,it.z);text(it.caption,a,it.color,it.type==='hit'?18:23)}
   else{const a=pr(it.x+it.dx*age,.55+it.dy*age-7*age*age,it.z+it.dz*age);oval(a,2.6,2.6,it.color)}
   c.globalAlpha=1;it.life-=dt;return it.life>0;
  });
 }
 return {resize,reset(){items=[]},render(s,dt,frame,paper,steady){
  calm=steady;flat=paper;t=s.time;pr=frame.project;
  c.clearRect(0,0,w,h);c.textAlign='center';c.lineJoin='round';c.lineCap='round';
  if(paper){
   const m=Math.min(w/16.5,h/20)*40/frame.fov;
   const cx=w*.5-frame.x*m+frame.force*m*Math.cos(t*103),cy=h*.5-frame.z*m*.81+frame.force*m*Math.sin(t*121);
   pr=(x,y,z)=>({x:cx+x*m,y:cy+z*m*.81-y*m*.70});
   const span=m*26;c.fillStyle=['#102f2c','#381d21','#191c3b'][Math.floor((s.wave-1)/2)];c.fillRect(0,0,w,h);
   // Mirror the forest beyond the play ring on wide screens.
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    if(Math.abs(cx+i*span-w*.5)>w*.5+span*.51||Math.abs(cy+j*span*.81-h*.5)>h*.5+span*.42)continue;
    c.save();c.translate(cx+i*span,cy+j*span*.81);c.scale(i?-1:1,j?-.81:.81);c.drawImage(art.ring,-span*.5,-span*.5,span+.7,span+.7);c.restore();
   }
   if(s.wave>2){c.fillStyle=s.wave>4?'#30197572':'#bf492a62';c.fillRect(0,0,w,h)}
  }
  for(const o of s.drops){const a=pr(o.x,.31+(calm?0:Math.cos(t*5+o.id)*.095),o.z),d=clamp(unit(o)*.93,15,42);oval(a,d*.52,d*.52,'#fff7aa50');if(o.kind==='heart'){text('♥',{x:a.x,y:a.y+d*.32},'#ff6074',d)}else c.drawImage(art.gem,a.x-d*.5,a.y-d*.5,d,d)}
  for(const o of s.enemies)aim(o);
  for(const o of s.enemies)actor(o,false,true);
  for(const o of s.allies)actor(o);
  actor(s.player,true);
  for(const o of s.shots){
   const a=pr(o.x,.65,o.z),b=pr(o.x-o.vx*.044,.65,o.z-o.vz*.044),r=clamp(unit(o)*o.r,4,19),tint=o.bad?'#ff5248':colors[s.player.form];
   line(a,b,tint+'aa',r*1.65);oval(a,r+1,r+1,tint,o.bad?'#850f28':'#18535a',1.7);oval(a,r*.6,r*.6,'#fffbd8');
  }
  events(s,dt);
 }};
}
