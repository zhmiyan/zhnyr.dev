// Mosswild · Little Lanterns. The guild's nine seal plates share edges.
const crosses=Array.from({length:9},(_,i)=>{
 let bits=1<<i;
 if(i>=3)bits|=1<<(i-3);if(i<6)bits|=1<<(i+3);
 if(i%3)bits|=1<<(i-1);if(i%3<2)bits|=1<<(i+1);
 return bits;
});
export const press=(mask,n)=>mask^crosses[n];
const paths=new Map([[0,[]]]);
for(const [mask,path] of paths)for(let i=0;i<9;i++){
 const m=press(mask,i);if(!paths.has(m))paths.set(m,[i,...path]);
}
export const solution=mask=>paths.get(mask)?.slice()||[];
export const nursery={kind:'nursery',id:'nursery',x:0,z:12,name:'Lantern nursery',icon:'bud',verb:'Tend nursery'};
export const lost=[
 {id:'pipkin',name:'Pipkin',x:-24,z:21,icon:'ember',food:'berry',gift:'Find one extra fruit per wild harvest.',moves:[0,8],line:'The guild put me in a jar. I ate the label.'},
 {id:'nori',name:'Nori',x:20,z:-17,icon:'frost',food:'moss',gift:'Recover 3 extra MP each second.',moves:[1,2,6,4],line:'I was following a firefly. Then the lid closed.'},
 {id:'briar',name:'Briar',x:-41,z:-35,icon:'thorn',food:'cap',gift:'Recharge Dash twice as fast.',moves:[0,1,3,5,7,8],line:'They wrote “common drop” on my cage. Rude.'},
].map(o=>({...o,kind:'little',verb:`Free ${o.name}`,lock:o.moves.reduce(press,0)}));

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const yes=msg=>({ok:true,msg}),no=msg=>({ok:false,msg});
const here=(s,o)=>gap(s.player,o)<=3.05;
export const little=id=>lost.find(o=>o.id===id);
export function initNest(s){
 const l=s.land;
 l.nest??={home:[],lead:null,locks:{},love:{},pal:null,beds:[null,null,null],festival:0};
 l.xp.Nurturing??=0;
 return s;
}
export const missing=(l,id)=>!l.nest.home.includes(id)&&l.nest.lead?.id!==id;
export const maskAt=(s,o)=>(s.land.nest.locks[o.id]||[]).reduce(press,o.lock);
export function tapSeal(s,id,n){
 const o=little(id),b=s.land.nest;
 if(!o||!here(s,o)||!missing(s.land,id))return no('Approach a lost slime.');
 if(b.lead)return no(`Bring ${little(b.lead.id).name} home first.`);
 const list=b.locks[id]||[];
 if(n==='undo'){if(!list.length)return no('No steps to undo.');list.pop()}
 else if(n==='reset')list.length=0;
 else if(Number.isInteger(n)&&n>=0&&n<9&&list.length<90)list.push(n);
 else return no('Reset the seal and try again.');
 b.locks[id]=list;
 if(maskAt(s,o))return yes('');
 b.lead={id,x:o.x,z:o.z};delete b.locks[id];s.land.track='nursery';
 return yes(`${o.name} is free! Walk to the nursery.`);
}
export function followNest(s,dt){
 const b=s.land.nest,p=s.player,a=b.lead;
 b.festival=Math.max(0,b.festival-dt);
 if(!a)return;
 const d=gap(p,a);if(d<=1.12)return;
 const step=Math.min(d-1.12,dt*(d>4?10:6.8));
 a.x+=(p.x-a.x)*step/d;a.z+=(p.z-a.z)*step/d;
}
function nurture(s,xp){s.land.xp.Nurturing=Math.min(2970,s.land.xp.Nurturing+xp)}
export function welcome(s){
 const b=s.land.nest,a=b.lead;
 if(!a||!here(s,nursery)||gap(a,nursery)>4.6)return no('Wait at the nursery for your little one.');
 b.home.push(a.id);b.love[a.id]=0;b.lead=null;s.land.shells+=4;nurture(s,15);
 return yes(`${little(a.id).name} moved in · +4 shells`);
}

export const crops=['berry','cap','moss'];
export function garden(s,n,verb){
 const l=s.land,b=l.nest,bed=b.beds[n];
 if(!here(s,nursery)||!Number.isInteger(n)||n<0||n>=b.beds.length)return no('Stand by the nursery beds.');
 if(verb==='harvest'){
  if(!bed||bed.at>s.time)return no('Not ripe yet.');
  l.bag[bed.kind]+=3;b.beds[n]=null;nurture(s,5);return yes('A full basket! +3 harvested.');
 }
 if(bed||!crops.includes(verb)||!(l.bag[verb]>0))return no('You need one ingredient and an empty bed.');
 l.bag[verb]--;b.beds[n]={kind:verb,at:s.time+24};return yes('Planted! A drink at the spring ripens all beds.');
}
export function water(s){
 let count=0;
 for(const crop of s.land.nest.beds)if(crop&&crop.at>s.time){count++;crop.at=s.time}
 return count;
}
export function craving(b,o){return b.love[o.id]===2?null:b.love[o.id]===1?'soup':o.food}
export function feed(s,id){
 const l=s.land,b=l.nest,o=little(id);
 if(!o||!b.home.includes(id)||!here(s,nursery))return no('Visit your little one at the nursery.');
 const item=craving(b,o);
 if(!item)return no(`${o.name} is already full.`);
 if(!(l.bag[item]>0))return no('Check the map for ingredients.');
 l.bag[item]--;b.love[id]++;nurture(s,15);
 if(b.love[id]===1){b.pal=id;return yes(`${o.name} follows you now!`)}
 return yes(`${o.name} lit a lantern!`);
}
export function befriend(s,id){
 const b=s.land.nest;
 if(!little(id)||!(b.love[id]>0)||!b.home.includes(id))return no('Offer this little one a snack first.');
 b.pal=b.pal===id?null:id;return yes(b.pal?`${little(id).name} joins your travels.`:'Your friend is resting at the nursery.');
}
export const glowing=b=>lost.every(o=>b.love[o.id]===2);
export function parade(s){
 const b=s.land.nest;
 if(!here(s,nursery)||!glowing(b)||b.festival>0)return no('Light every lantern and meet at the nursery.');
 b.festival=12;return yes('Lantern parade!');
}
