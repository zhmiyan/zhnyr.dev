import {warrants} from './wanted.js';
import {lost,nursery} from './brood.js';
// The valley, its borders, stations and harvest slots are shared by both views.
export const rim=84;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const start={x:0,z:5};
export const sites=[
 {id:'elder',name:'Tilla · brood mother',x:-1.2,z:2.7,kind:'elder',icon:'mushroom',verb:'Talk to Tilla'},
 {id:'pot',name:'Soup fire',x:-6,z:1,kind:'pot',icon:'ember',verb:'Cook'},
 {id:'spring',name:'Dew spring',x:4,z:1,kind:'well',icon:'frost',verb:'Drink'},
 {id:'trade',name:'Pip’s night market',x:8,z:6,kind:'trade',icon:'bat',verb:'Trade'},
 {id:'den',name:'Your burrow',x:-8,z:8,kind:'den',icon:'bud',verb:'Tend burrow'},
 {id:'gate',name:'Mossgate · dungeon',x:1,z:-10,kind:'gate',icon:'royal',verb:'Enter Mossgate'},
 {id:'bell',name:'Bramble Bat',x:-33,z:-12,kind:'trap',icon:'bat',verb:'Free Bramble',element:'ember'},
 {id:'cap',name:'Mallow Cap',x:32,z:16,kind:'trap',icon:'mushroom',verb:'Free Mallow',element:'thorn'},
 {id:'lumen',name:'Lantern Wisp',x:13,z:-44,kind:'trap',icon:'wisp',verb:'Free Lantern',element:'frost'},
 {id:'rook',name:'Guild watchtower',x:0,z:61,kind:'tower',icon:'champion',verb:'Tear up bounty'},
 {id:'west',name:'Sunken crown',x:-58,z:30,kind:'relic',icon:'royal',verb:'Read relic'},
 {id:'north',name:'Starfall cairn',x:-26,z:-64,kind:'relic',icon:'gem',verb:'Read relic'},
 {id:'east',name:'The old oath',x:60,z:-24,kind:'relic',icon:'thorn',verb:'Read relic'},
];
export const posts=[
 ['bell','squire','archer'],['cap','squire','squire','mage'],['lumen','knight','archer','mage'],['rook','champion','knight','archer'],
 ['west','knight','squire'],['north','archer','mage'],['east','knight','mage'],
];
export const byId=Object.fromEntries(sites.map(s=>[s.id,s]));
export const plants=[];
export const goods={berry:'Glowberry',cap:'Honeycap',moss:'Star moss',soup:'Brood soup',tonic:'Night tea'};
const beds=[[3.5,6.5,'berry'],[-3.6,5.8,'cap'],[-5,10,'berry'],[8,-4,'moss'],[-10,-4,'cap'],[4,12,'cap'],[-3,-6,'berry'],[-11,3,'moss']];
for(let i=0;i<65;i++){
 const a=i*2.4,r=17+(i*19%60);
 beds.push([Math.cos(a)*r,Math.sin(a)*r,['cap','berry','moss'][i%3]]);
}
for(const [i,[x,z,item]] of beds.entries()){
 const b={id:`b${i}`,kind:'plant',item,x,z,icon:item==='berry'?'ember':item==='cap'?'mushroom':'thorn',verb:`Pick ${goods[item]}`,name:goods[item]};
 if(sites.every(p=>distance(p,b)>2.4)){plants.push(b);byId[b.id]=b}
}
// Append after harvest slots: adding a nest must not delete an old foraging site.
sites.push(nursery,...lost,...warrants);
for(const o of [nursery,...lost,...warrants])byId[o.id]=o;
export const points=[...sites,...plants];
export function region({x,z}){
 if(Math.hypot(x,z)<16)return 'Mirekin Hollow';
 if(z>46&&Math.abs(x)<30)return 'Guild March';
 if(z>Math.abs(x))return 'Sundrop Fen';
 if(-z>Math.abs(x))return 'Starfall Ridge';
 return x<0?'Cinderwood':'Honeycap Wilds';
}
export const terrain=(x,z)=>{
 const u=Math.max(0,Math.min(1,(Math.hypot(x,z)-12)/28));
 return u*u*(3-2*u)*(.95*Math.sin(x*.135+z*.04)+1.1*Math.cos(z*.164)+.56*Math.sin(z*.085+x*.086)+Math.max(0,-z-16)*.072);
};
export const shadeAt=(x,z)=>Math.max(0,Math.min(1,(Math.hypot(x,z)-rim+1)*.1));

// Padded solid footprints. Doorsteps, resource patches and cage releases stay walkable.
const buildings=[[-3.2,-2.3,2.18],[-7.2,-4.3,1.7],[10,2,1.82],[-1.26,-11,1.03],[3.26,-11,1.03],[-3,61,1.96],[3,61,1.96]];
const furnished=[...buildings,[-8,5.65,2.2]];
export function pushOut(p,den){
 for(const [x,z,r] of den?furnished:buildings){
  const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz);
  if(d<r){p.x=x+(d?dx/d:1)*r;p.z=z+(d?dz/d:0)*r}
 }
}
// Predict the first obstruction ahead. Veer along the near tangent, never warp.
export function steer(p,goal,den){
 const len=Math.max(.001,distance(goal,p));const dx=(goal.x-p.x)/len,dz=(goal.z-p.z)/len;
 let nearest=Math.min(len,4.5),out={x:dx,z:dz};
 for(const [x,z,r] of den?furnished:buildings){
  const u=x-p.x,v=z-p.z,q=u*dx+v*dz,lateral=u*dz-v*dx;
  if(q<.02||q>nearest||Math.abs(lateral)>r+.06)continue;
  const d=Math.hypot(u,v),sin=Math.min(.999,(r+.17)/d),cos=Math.sqrt(1-sin*sin),sign=lateral>=0?1:-1;
  out={x:(u*cos-sign*v*sin)/d,z:(v*cos+sign*u*sin)/d};nearest=q;
 }
 return out;
}
