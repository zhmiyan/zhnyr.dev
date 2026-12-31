import * as T from 'three';
import {regalia} from './regalia.js';
import {makeNursery} from './lanterns.js';
import {Batch,combine,circle,random,TAU} from '../garden/kit.js';
import {points,sites,plants,terrain,region,distance,rim,byId} from '../../core/country.js';
import {ready,rescued} from '../../core/wild.js';

const step=18;
const palette=(x,z)=>({'Cinderwood':1,'Starfall Ridge':2,'Guild March':1}[region({x,z})]||0);
const stone=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
function mesh(b,name){const m=new T.Mesh(combine(b).geometry,stone);m.name=name;return m}
const roads=sites.map(o=>[o.x,o.z-4,o.x*o.x+(o.z-4)**2]);
function path(x,z){
 const dz=z-4;
 for(const [u,v,d] of roads){const t=Math.min(1,Math.max(0,(x*u+dz*v)/d));if((x-u*t)**2+(dz-v*t)**2<1.5)return true}
 return false;
}
function shroom(b,x,z,h,key,r){
 const y=terrain(x,z);b.place(x,y,z,r()*TAU,()=>{
  b.loft(circle(7),[[-.12,.21,.21,'bark',.7],[.85,.13,.13,'ivory',.87],[1.1,.17,.17,'ivory',1]]);
  b.loft(circle(9),[[.82,.33,.33,'ivory',.55],[.92,.76,.76,'ivory',.88],[1.08,.73,.73,key,.83],[1.43,.46,.46,key,1.15],[1.52,.14,.14,key,1.2]]);
  for(const [u,v] of circle(6))b.puff(.54*u,1.31,.54*v,.086,.068,.083,'ivory');
 },0,h);
}
function tree(b,x,z,r){
 const h=2.9+r()*3.8,y=terrain(x,z),t=r(),key=t<.28?'lime':t<.78?'mint':'pine';
 b.place(x,y,z,t*TAU,()=>{
  b.loft(circle(6),[[-.35,.7,.68,'bark',.48],[.75,.42,.41,'bark',.78],[h,.26,.26,'bark',.87]]);
  if(t<.28){for(let j=0;j<3;j++)b.loft(circle(8),[[h*.5+j*1.3,2-j*.37,2-j*.37,'cedar',.64],[h*.62+j*1.3,1.92-j*.38,1.92-j*.38,'pine',.97],[h*.5+3.55+j*1.3,.04,.04,'mint',1.1]])}
  else for(let j=0;j<4;j++){
   const a=j*2.1;b.puff(j===3?0:1.25*Math.cos(a),h+(j===3?1.52:0),j===3?0:1.25*Math.sin(a),1.97,1.77,1.95,j===3?'lime':key,.74+r()*.33);
  }
 });
}
function chunk(i,j){
 const grove=[],x0=i*step,z0=j*step,b=new Batch(palette(x0+9,z0+9)),r=random((i+70)*7001+(j+36)*51);
 for(let m=0;m<=step;m++)for(let n=0;n<=step;n++){
  const x=x0+m,z=z0+n,road=path(x,z),d=Math.hypot(x,z);
  const tone=.80+Math.sin(z*.7+x*.15)*.075+Math.cos(x*.4)*.08+r()*.1;
  const k=b.point(x,terrain(x,z),z,d>=rim?'stone':road?'fleck':'lawn',tone,road?'worn':'sun',road?.55:r()*.51);
  if(m&&n)b.quad(k-step-2,k-step-1,k,k-1);
 }
 for(let n=0;n<109;n++){
  const x=x0+step*r(),z=z0+step*r(),y=terrain(x,z),d=Math.hypot(x,z);
  if(d>rim){if(n%7===0)b.puff(x,y,z,4,2+r()*7,3.5,'stone');continue}
  if(path(x,z)){
   if(n%3===0)b.puff(x,y+.013,z,.19+r()*.19,.035,.16,'worn',1.19);continue;
  }
  if(n<6&&d>12&&points.every(o=>distance(o,{x,z})>3.8)){
   const top=new Batch(b.chapter);
   if(n%4===0||region({x,z})==='Honeycap Wilds')shroom(top,x,z,1.4+r()*2,'roof',r);else tree(top,x,z,r);
   const crown=mesh(top,`Grove ${i}:${j}:${n}`);crown.userData={x,z};grove.push(crown);
  }else if(n%15===0)b.puff(x,y-.12,z,.6,.34,.48,'worn',1);
  else {
   const id=b.point(x-.14,y-.07,z,'ivy',.77);b.point(x+.14,y-.07,z,'ivy',.77);b.point(x-.12,y+.15+r()*.25,z,'lime',1.22);b.indices.push(id,id+1,id+2);
   if(n%7===0)b.puff(x,y+.16,z,.092,.096,.09,n%2?'blossom':'ivory',1.29);
  }
 }
 const floor=mesh(b,`Meadow ${i}:${j}`);for(const crown of grove)floor.add(crown);return floor;
}
function house(b,x,z,tint='roof',n=1){
 b.place(x,-.04,z,0,()=>{
  b.loft(circle(12),[[-.25,1.8,1.8,'stone',.65],[.38,1.77,1.77,'cap',.89],[.42,1.68,1.68,'ivory',.71],[2.45,1.47,1.47,'ivory',.98]]);
  b.loft(circle(15),[[2.19,1.62,1.62,'bark',.7],[2.34,2.17,2.17,'bark',.82],[2.56,2.34,2.34,tint,.72],[2.76,2.29,2.29,tint,1],[3.84,1.38,1.38,tint,1.18],[4.32,.38,.38,tint,1.23]]);
  b.block(-.85,3.38,-.13,.52,1.35,.63,'stone');b.block(-.85,4.58,-.13,.7,.22,.78,'cap');
  for(const [u,v] of circle(9))b.puff(u*1.88,3.21,v*1.88,.24,.16,.22,'ivory',1.1);
  b.block(0,.07,1.57,1.24,1.74,.35,'bark');b.puff(0,1.72,1.57,.62,.48,.19,'bark');
  b.puff(.35,1,1.78,.1,.1,.1,'gilt');b.puff(0,1.58,1.78,.27,.22,.04,'lamp',1.4);
  for(const sign of [-1,1]){
   b.puff(sign*1.15,1.32,1.12,.49,.46,.22,'bark');b.puff(sign*1.15,1.32,1.24,.39,.37,.18,'lamp',1.5);
   b.block(sign*1.13,.76,1.21,.84,.18,.46,'bark');b.puff(sign*1.15,.99,1.33,.45,.2,.23,'mint');
   for(let k=-1;k<2;k++)b.puff(sign*1.15+.26*k,1.16,1.4,.12,.11,.12,'blossom');
  }
 },0,n);
}
function lantern(b,x,z){
 b.block(x,0,z,.15,2.6,.15,'bark');b.block(x,2.38,z,.91,.12,.16,'bark');
 b.block(x+.35,1.82,z,.36,.54,.36,'lamp',.08,1.7);b.block(x+.35,2.31,z,.42,.12,.42,'brass');
 b.block(x+.35,1.72,z,.39,.12,.39,'brass');
}
function town(o,level=0){
 const b=new Batch(palette(o.x,o.z));
 if(o.kind==='den'){
  if(level)house(b,0,-2.35,level===2?'silk':'pine',level===2?1.14:.88);
  else{b.puff(0,.08,-1,1.36,.23,1.08,'sun');b.block(0,.15,-1,1.7,.18,1.42,'silk');b.puff(.1,.41,-1.36,.6,.14,.27,'ivory')}
  if(level===2){lantern(b,2.5,0);lantern(b,-2.5,0)}
 }else if(o.kind==='elder'){
  house(b,-2,-5,'roof',1.08);house(b,-6,-7,'silk',.83);lantern(b,-1.7,-.6);
  for(let k=0;k<4;k++)b.puff(-3.4-k,.2,.2,.78,.45,.53,'pine');
 }else if(o.kind==='gate'){
  for(const sign of [-1,1]){
   for(let j=0;j<5;j++)b.block(2.26*sign,j*.91,-1,.98,.9,1.16,j%2?'stone':'cap');
   b.block(2.26*sign,4.47,-1,1.28,.38,1.38,'brass');b.puff(2.26*sign,5.32,-1,.47,.88,.47,'gilt',1.44);
   b.block(3.27*sign,1.35,-1,1.16,2.48,.14,'silk');b.block(3.27*sign,3.81,-1,1.51,.16,.27,'brass');
   b.puff(3.27*sign,2.5,-.91,.3,.5,.08,'gilt');
  }
  b.block(0,4.1,-1,4.58,.91,1.24,'stone');b.block(0,4.92,-1,3.4,.44,1.4,'cap');
  b.puff(0,2,-.96,2.12,2.49,.32,'well');b.puff(0,1.89,-.62,1.67,2.12,.2,'magic');
  b.puff(0,4.61,-.17,.72,.8,.18,'gilt');b.puff(0,4.61,.03,.37,.41,.14,'rune');
 }else if(o.kind==='trade'){
  house(b,2,-4,'tile',.88);b.block(0,.04,-1.32,3.55,.91,1.18,'bark');
  for(const sign of [-1,1])b.block(sign*1.57,0,-1.56,.18,2.94,.18,'bark');
  for(let i=0;i<9;i++){
   const x=(i-4)*.43,col=i%2?'ivory':'roof';b.block(x,2.66,-1.32,.435,.52,2.1,col);b.puff(x,2.61,-.35,.34,.26,.15,col);
   b.puff(x*.86,1.13,-1.1,.19,.24,.21,i%3?'tile':'lime');
  }
 }else if(o.kind==='well'||o.kind==='pot'){
  const well=o.kind==='well';
  for(const [x,z] of circle(10))b.puff(x,.23,z,.38,.4,.35,'stone');
  b.loft(circle(12),[[.05,.57,.57,'grout',1],[.72,.89,.89,'stone',1],[.78,.86,.86,'cap',1],[.83,.8,.8,well?'magic':'tile',1.55]]);
  if(well){b.puff(0,1.12,0,.13,.68,.13,'rune');b.puff(0,1.79,0,.45,.15,.45,'magic')}
  else for(let i=0;i<6;i++)b.puff(Math.cos(i)*.91,.61,Math.sin(i)*.91,.19,.45,.15,'lamp',1.55);
 }else if(o.kind==='trap'){
  b.block(0,-.19,0,2.2,.34,2.2,'bark');b.block(0,2.13,0,2.2,.23,2.2,'brass');
  for(const [x,z] of circle(12))b.block(x,.06,z,.113,2.1,.113,'stone');
  b.block(0,1,1,.52,.55,.18,'gilt');b.block(0,1.1,1.12,.17,.21,.1,'grout');
 }else if(o.kind==='tower'){
  for(const sign of [-1,1]){
   const x=sign*3;b.loft(circle(9),[[-2,1.55,1.55,'stone',.7],[5,1.45,1.45,'stone',1],[5.2,1.73,1.73,'cap',1],[5.83,1.75,1.75,'cap',1],[5.94,2,2,'roof',1],[9.2,.03,.03,'roof',1.3]]);
   b.place(x,0,-2,0,()=>{b.block(0,-.51,0,1.6,6.4,.31,'cap');b.block(0,2,.23,.87,3,.18,'silk');b.puff(0,3.6,.39,.36,.52,.13,'gilt')});
  }
  b.block(0,4.7,0,7,1.2,1,'stone');b.block(0,.1,0,2.3,2.2,.4,'bark');b.block(0,.38,.26,1.83,1.65,.1,'ivory');b.puff(0,1.14,.4,.6,.49,.1,'roof');
 }else{
  for(let i=0;i<3;i++)b.block(0,i*.35,0,2.6-i*.49,.35,2.6-i*.49,'stone');
  b.puff(0,2.2,0,.72,1.48,.72,'magic',1.4,0,4);lantern(b,-1.7,0);
 }
 const m=mesh(b,o.id==='den'?'Den':o.id==='gate'?'Mossgate':o.id);m.position.set(o.x,terrain(o.x,o.z),o.z);return m;
}
function shrub(item){
 const b=new Batch(0);
 if(item==='cap')shroom(b,0,0,.78,'tile',random(55));
 else for(let j=0;j<6;j++){
  const x=Math.sin(j*2.4)*.44,z=Math.cos(j*2.4)*.44;
  b.puff(x,.33,z,.39,.38,.39,'pine');b.puff(x,.58,z,.31,.26,.31,'mint');
  b.puff(x,.83,z,.158,.187,.158,item==='berry'?'roof':'rune',1.51);
 }
 return mesh(b,item);
}
export function valley(root){
 const land=new T.Group();root.add(land);const active=new Map(),houses=new Map(),crop=new Map(),stems={};
 let level=-1,oldKey='';
 const nurseryView=makeNursery(land,mesh),guild=regalia(land,mesh);
 for(const o of sites)if(!['den','little','nursery','writ'].includes(o.kind)){const m=town(o);houses.set(o.id,m);land.add(m)}
 for(const o of plants){const m=(stems[o.item]??=shrub(o.item)).clone();crop.set(o,m);land.add(m);m.position.set(o.x,terrain(o.x,o.z),o.z)}
 const loop=new T.Mesh(new T.TorusGeometry(1.56,.064,6,48),new T.MeshBasicMaterial({color:0x84fffb}));
 loop.position.set(1,1.93,-10.33);loop.scale.y=1.32;land.add(loop);
 const peaks=new Batch(0);for(let j=0;j<56;j++){
  const a=j*2.4,r=rim+11+9*Math.sin(j);
  peaks.place(Math.sin(a)*r,0,Math.cos(a)*r,a,()=>peaks.loft(circle(7),[[-8,16,16,'deep',1],[8,10,10,'cedar',1],[17+7*Math.sin(a*3),2,2,'stone',1],[19+7*Math.sin(a*3),.01,.01,'ivory',1]]));
 }
 land.add(mesh(peaks,'Outer crags'));
 return {count:()=>active.size,update(s,camera){
  const p=s.player,l=s.land,i=Math.floor(p.x/step),j=Math.floor(p.z/step),key=`${i}:${j}`;
  if(key!==oldKey){
   const keep=new Set();for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++){
    const k=`${a}:${b}`;keep.add(k);if(!active.has(k)){const m=chunk(a,b);active.set(k,m);land.add(m)}
   }
   for(const [k,m] of active)if(!keep.has(k)){m.traverse(part=>part.geometry.dispose());m.removeFromParent();active.delete(k)}oldKey=key;
  }
  // Only cut foliage on the player-camera segment. Ground, roads and scenery
  // on the far side of the slime remain rendered in this very same chunk.
  if(camera){
   const bell=byId[l.wanted?.active?.id];
   const dx=camera.x-p.x,dz=camera.z-p.z,denom=dx*dx+dz*dz||1;
   for(const floor of active.values())for(const crown of floor.children){
    const u=crown.userData.x-p.x,v=crown.userData.z-p.z;
    const t=Math.min(1,Math.max(0,(u*dx+v*dz)/denom));
    crown.visible=(u-t*dx)**2+(v-t*dz)**2>11.56&&(!bell||distance(crown.userData,bell)>10);
   }
  }
  if(level!==l.den){const prev=houses.get('den');prev?.removeFromParent();prev?.geometry.dispose();level=l.den;
   const m=town(sites.find(o=>o.id==='den'),level);houses.set('den',m);land.add(m)}
  for(const [o,m] of crop)m.visible=ready(s,o)&&distance(o,p)<36;
  nurseryView(s);guild(s);
  for(const o of sites)if(houses.has(o.id))houses.get(o.id).visible=distance(o,p)<42&&!(o.kind==='trap'&&rescued(l,o.id));
  loop.scale.x=.98+.045*Math.sin(s.time*3);
 }};
}
