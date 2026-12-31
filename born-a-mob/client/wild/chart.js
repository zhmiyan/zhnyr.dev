import {terrain,region,rim,sites} from '../../core/country.js';
import {rescued} from '../../core/wild.js';
const tints={'Mirekin Hollow':'#418863','Cinderwood':'#b95837','Starfall Ridge':'#52669e','Honeycap Wilds':'#7d9844','Sundrop Fen':'#368585','Guild March':'#9e7042'};
export function chartPosition(p){return {x:50+p.x/(rim+6)*50,y:50+p.z/(rim+6)*50}}
const canvasPoint=p=>{const {x,y}=chartPosition(p);return [x*6,y*6]};
let relief;
export function chart(canvas,s){
 const c=canvas.getContext('2d');
 if(!relief){
  relief=document.createElement('canvas');relief.width=relief.height=600;const b=relief.getContext('2d');
  for(let x=-rim;x<=rim;x++)for(let z=-rim;z<=rim;z++){
   if(Math.hypot(x,z)>rim)continue;
   const [u,v]=canvasPoint({x,z});b.fillStyle=tints[region({x,z})];b.fillRect(u,v,4,4);
   const h=terrain(x,z);b.fillStyle=(Math.round(h*4)%4===0?'#fff6c229':'#0b344c24');b.fillRect(u,v,4,4);
  }
  b.strokeStyle='#ffe79ba6';b.lineWidth=3;b.setLineDash([5,6]);
  for(const o of sites){b.beginPath();b.moveTo(300,313);b.lineTo(...canvasPoint(o));b.stroke()}
 }
 c.drawImage(relief,0,0);c.lineWidth=5;c.font='25px Lilita,sans-serif';c.textAlign='center';c.lineJoin='round';
 function dot(o,color,r){const [x,y]=canvasPoint(o);c.fillStyle=color;c.strokeStyle='#183637';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke()}
 for(const o of sites){if(o.kind==='writ'){dot(o,s.land.wanted.clears[o.id]?'#fddf85':'#ff7157',12);continue}if(o.kind==='little'){if(!s.land.nest.home.includes(o.id)&&s.land.nest.lead?.id!==o.id)dot(o,'#ff9fb3',11);continue}dot(o,rescued(s.land,o.id)?'#99ac9e':o.kind==='trap'?'#ffd85f':o.kind==='tower'?'#ff897c':'#fff6d2',o.kind==='trap'?11:7)}
 for(const [txt,x,y] of [['Starfall',320,105],['Cinderwood',143,227],['Hollow',300,365],['Honeycap',466,328],['Fen',197,438],['Guild',300,461]]){
  c.strokeStyle='#14383c';c.strokeText(txt,x,y);c.fillStyle='#fff5d4';c.fillText(txt,x,y);
 }
 dot(s.player,'#78ffdc',15);dot(s.player,'#103f39',4);
}
