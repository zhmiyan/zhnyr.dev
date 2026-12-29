import {Batch,circle,TAU} from '../garden/kit.js';
import {distance,terrain} from '../../core/country.js';
import {lost,nursery,missing,glowing} from '../../core/brood.js';

const colors=['tile','rune','lime'];
export function placeLittle(s,o,i,flat=false){
 const {land:l,player:p}=s,b=l.nest,t=s.time;
 if(missing(l,o.id))return {x:o.x,z:o.z,kind:'lost'};
 if(b.lead?.id===o.id)return {...b.lead,kind:'lead'};
 if(b.festival>0){const a=t*1.7+i*TAU/3;return {x:p.x+2*Math.sin(a),z:p.z+2*Math.cos(a),kind:'dance'}}
 if(b.pal===o.id){const a=flat?0:l.yaw;return {x:p.x-1.45*Math.cos(a)-.8*Math.sin(a),z:p.z-1.45*Math.sin(a)+.8*Math.cos(a),kind:'pal'}}
 return {x:nursery.x+(i-1)*1.86,z:nursery.z+1.14,kind:'home'};
}
function little(b,key,i){
 b.loft(circle(14),[[0,.34,.34,'deep',.6],[.07,.49,.49,key,.68],[.29,.51,.51,key,.92],[.58,.42,.42,key,1.13],[.74,.22,.22,key,1.3],[.79,.06,.06,key,1.3]]);
 for(const side of [-1,1]){
  b.puff(.163*side,.434,.436,.071,.101,.038,'grout',.35);
  b.puff(.175*side,.476,.468,.024,.024,.018,'ivory',1.8);
  b.puff(.283*side,.34,.411,.071,.036,.032,'blossom',1.2);
  b.puff(.122*side,.8+i*.03,-.02,.155,.132+i*.031,.082,i===2?'blossom':i===0?'sun':'ivory',1.32);
 }
 b.puff(0,.31,.493,.05,.043,.02,'deep',.5);b.puff(-.24,.6,.26,.096,.058,.083,'ivory',1.56);
}
function makeArch(b){
 for(const side of [-1,1]){
  b.block(3.18*side,0,1.35,.24,3.18,.24,'bark');b.block(3.18*side,2.9,1.35,.42,.27,.42,'gilt');
  b.puff(side*3.18,3.5,1.35,.52,.53,.53,'blossom');
  for(let i=0;i<7;i++)b.puff((3.3+.26*Math.cos(i))*side,.29,1.21-i*.41,.47,.42,.47,i%2?'mint':'lime');
 }
 for(let i=-9;i<=9;i++){
  const x=i*.35,y=2.58+x*x*.052;
  b.block(x,y,1.35,.4,.108,.11,'bark',.01);
  if(i%2===0)b.puff(x,y-.113,1.35,.15,.2,.15,i%4?'lamp':'blossom',1.6);
 }
 for(let i=-1;i<=1;i++){
  b.block(i*1.55,0,2.56,1.42,.29,1.02,'bark');b.block(i*1.55,.26,2.56,1.27,.08,.88,'grout');
  for(const side of [-1,1])b.block(i*1.55,.15,2.56+.48*side,1.44,.2,.09,'brass');
 }
}
function makeSnare(b){
 b.loft(circle(10),[[-.15,1.16,1.16,'grout',1],[.16,1.18,1.18,'brass',1],[.23,1,1,'cap',1]]);
 for(const [x,z] of circle(8,Math.PI/8))b.block(x,.21,z,.085,1.38,.085,'brass');
 b.loft(circle(10),[[1.58,1.13,1.13,'bark',.72],[1.72,1.08,1.08,'roof',.95],[2.1,.22,.22,'tile',1.2]]);
 b.puff(0,2.23,0,.19,.27,.19,'gilt',1.4);
}
export function makeNursery(land,mesh){
 function add(name,draw){const b=new Batch(0);draw(b);const m=mesh(b,name);land.add(m);return m}
 const arch=add('Lantern arch',makeArch);arch.position.set(nursery.x,0,nursery.z);
 const kids=lost.map((o,i)=>{
  const color=colors[i],body=add('Little '+o.id,b=>little(b,color,i));
  const snare=add('Snare '+o.id,makeSnare);snare.position.set(o.x,terrain(o.x,o.z),o.z);
  const bed=add('Bed '+o.id,b=>{
   b.loft(circle(10),[[0,.65,.55,'bark',1],[.2,.83,.74,'brass',1],[.3,.78,.73,color,1.3],[.33,.58,.57,'ivory',1]]);
   for(const [x,z] of circle(9))b.puff(x*.73,.3,z*.63,.15,.12,.15,'sun');
  });bed.position.set((i-1)*1.86,0,nursery.z+1.14);
  const lamp=add('Lamp '+o.id,b=>{
   b.block(0,-.18,0,.08,.55,.08,'bark');b.puff(0,-.28,0,.36,.42,.36,color,1.85);
   b.block(0,-.72,0,.38,.12,.38,'gilt');b.block(0,-1.04,0,.08,.34,.08,'roof');
  });lamp.position.set(bed.position.x,2.46,nursery.z+1.35);
  const patch=['berry','moss','cap'].map((k,index)=>{
   const m=add(`Crop ${k} ${i}`,b=>{for(const [x,z] of circle(4)){
    b.puff(x*.35,.2,z*.23,.25,.23,.2,'mint');b.puff(x*.35,.41,z*.23,.18,.21,.18,['roof','rune','lamp'][index],1.4);
   }});m.position.set((i-1)*1.55,.35,nursery.z+2.56);return {m,k};
  });
  return {o,body,snare,bed,lamp,patch};
 });
 const sky=add('Festival lights',b=>{for(let i=0;i<42;i++){
  const a=i*2.4,r=3+i%9;b.puff(Math.sin(a)*r,2+i%6,Math.cos(a)*r,.11,.19,.11,i%3?colors[i%3]:'lamp',1.9);
 }});
 return s=>{
  const l=s.land,b=l.nest,close=distance(s.player,nursery)<36;
  arch.visible=close;sky.visible=close&&glowing(b);sky.position.set(nursery.x,Math.sin(s.time*.9)*.37,nursery.z);sky.rotation.y=s.time*(b.festival?.5:.07);
  kids.forEach(({o,body,snare,bed,lamp,patch},i)=>{
   const slot=placeLittle(s,o,i),d=distance(slot,s.player);
   snare.visible=d<36&&slot.kind==='lost';body.visible=d<32;
   const floor=slot.kind==='home'?.34:slot.kind==='lost'?.23:0;
   const hop=Math.abs(Math.sin(s.time*(slot.kind==='dance'?7:4.6)+i*1.6));
   body.position.set(slot.x,terrain(slot.x,slot.z)+floor+hop*(slot.kind==='dance'?.71:.145),slot.z);
   body.rotation.y=Math.atan2(s.player.x-slot.x,s.player.z-slot.z);body.scale.y=.85+hop*.17;
   bed.visible=close&&b.home.includes(o.id);lamp.visible=close&&b.love[o.id]===2;
   const plant=b.beds[i];for(const {m,k} of patch){m.visible=close&&plant?.kind===k;if(m.visible)m.scale.setScalar(plant.at<=s.time?1:.38)}
  });
 };
}
