import {initWanted,quitHunt,settleHunt} from './wanted.js';
import {initNest,followNest,missing,water} from './brood.js';
import {heroes} from './content.js';
import {createRun,fightTick} from './run.js';
import {points,byId,distance,region,rim,start,goods,posts,pushOut} from './country.js';
export function hatch(){
 const s=createRun();s.enemies=[];s.events=[];s.remaining=0;
 Object.assign(s.player,start,{outside:true});
 s.land={visited:[region(start)],regrow:{},track:'elder',bag:{berry:0,cap:0,moss:0,soup:0,tonic:0},
  xp:{Gathering:0,Cooking:0,Hunting:0,Building:0,Commerce:0},shells:0,met:false,freed:[],relics:[],
  den:0,board:false,down:{},mp:100,food:100,water:100,sleep:100,yaw:0,pitch:.37,zoom:7};
 return initWanted(initNest(s));
}
export function ready(s,o){if(o.kind==='little')return missing(s.land,o.id);return o.kind!=='plant'||!(s.land.regrow[o.id]>s.time)}
export function near(s){let best=null,gap=3.05;
 for(const o of points){const d=distance(o,s.player);if(d<gap&&ready(s,o)){best=o;gap=d}}
 return best;
}
export function roam(s,keys,dt){
 const l=s.land;
 l.food=Math.max(0,l.food-dt*.27);l.water=Math.max(0,l.water-dt*.35);l.sleep=Math.max(0,l.sleep-dt*.18);
 l.mp=Math.min(100,l.mp+(Math.min(l.food,l.water,l.sleep)>0?2:.4)*dt);
 if(l.nest.pal==='nori')l.mp=Math.min(100,l.mp+3*dt);
 if(l.nest.pal==='briar')s.player.dashCd=Math.max(0,s.player.dashCd-dt);
 patrols(s,dt);
 const before=s.enemies;
 fightTick(s,keys,dt);pushOut(s.player,l.den);
 for(const e of before)if(e.hp<=0&&!e.contract){l.down[e.slot]=s.time+55;l.shells++;earn(l,'Hunting',10)}
 if(s.phase==='lost'){recall(s,true);l.falls=(l.falls||0)+1}
 else settleHunt(s);
 for(const a of s.allies)if(distance(a,s.player)>12){a.x=s.player.x;a.z=s.player.z}
 const p=s.player,d=Math.hypot(p.x,p.z);
 if(d>rim){p.x*=rim/d;p.z*=rim/d}
 followNest(s,dt);
 const zone=region(p);if(!s.land.visited.includes(zone))s.land.visited.push(zone);
}

export const mastery=xp=>Math.min(100,1+Math.floor(xp/30));
const ok=msg=>({ok:true,msg}),no=msg=>({ok:false,msg});
const add=(l,k,n)=>l[k]=Math.min(100,l[k]+n);
const earn=(l,k,n=10)=>l.xp[k]=Math.min(2970,l.xp[k]+n);
export function act(s,id,verb=''){
 const o=byId[id],l=s.land,p=s.player,b=l.bag;
 if(!o||!ready(s,o)||distance(p,o)>3.05)return no('Move closer first.');
 switch(o.kind){
  case 'plant':{
   const qty=(mastery(l.xp.Gathering)>=3?2:1)+(l.nest.pal==='pipkin'?1:0);
   b[o.item]+=qty;l.regrow[id]=s.time+36;earn(l,'Gathering');
   return ok(`+${qty} ${goods[o.item]} · Gathering +10`);
  }
  case 'elder':l.met=true;return ok('Tilla marked the snares on your map.');
  case 'pot':{
   const tea=verb==='tonic',kind=tea?'tonic':'soup',extra=tea?'moss':'cap';
   if(!b.berry||!b[extra])return no(`Need a Glowberry and ${goods[extra]}.`);
   b.berry--;b[extra]--;b[kind]++;earn(l,'Cooking',15);return ok(`${goods[kind]} packed · Cooking +15`);
  }
  case 'trade':{
   if(verb==='buy'){
    if(l.shells<3)return no('You need 3 shells.');l.shells-=3;b.cap++;return ok('Bought a Honeycap for 3 shells.');
   }
   const tea=verb==='tea',item=tea?'tonic':'soup';
   if(!b[item])return no(`Make ${goods[item]} at the fire first.`);
   if(verb==='sell'&&l.paidSoup>=s.time||tea&&l.paidTea>=s.time)return no('Pip is still serving that batch. Try again soon.');
   const price=tea?9:7;b[item]--;l.shells+=price;l[tea?'paidTea':'paidSoup']=s.time+60;earn(l,'Commerce');return ok(`Order filled · +${price} shells`);
  }
  case 'den':{
   if(verb==='build'){
    if(l.den>=2)return no('Your lantern lodge is finished.');
    const cost=l.den?12:6;if(l.shells<cost)return no(`Need ${cost} shells. Sell cooked food to Pip.`);
    l.shells-=cost;l.den++;earn(l,'Building',30);p.maxHp+=10;p.hp+=10;return ok(`${l.den===1?'Burrow':'Lantern lodge'} built · +10 max HP`);
   }
   p.hp=p.maxHp;l.sleep=100;l.mp=100;l.clock=(l.clock||0)+80;return ok('A proper slime nap. HP, MP and rest are full.');
  }
  case 'well':l.water=100;l.mp=100;return ok(water(s)?'Dew spring · Your crops ripened!':'Dew spring · Water and MP restored.');
  case 'writ':return no('Check the wanted poster.');
  case 'little':case 'nursery':return no('Use the nursery trail.');
  default:return encounter(s,o);
 }
}
export function consume(s,item){
 const l=s.land,p=s.player;
 if(!goods[item]||!(l.bag[item]>0))return no('Your pack is empty.');
 l.bag[item]--;
 const [hp,f,w,m]={berry:[6,12,18,0],cap:[8,25,0,0],moss:[0,0,4,22],soup:[42,70,20,0],tonic:[20,5,70,65]}[item];
 p.hp=Math.min(p.maxHp,p.hp+hp);add(l,'food',f);add(l,'water',w);add(l,'mp',m);return ok(`Used ${goods[item]}.`);
}

export const rescued=(l,id)=>l.freed.includes(id)||l.relics.includes(id)||(id==='rook'&&l.board);
export function guards(s,id){return s.enemies.filter(o=>o.post===id).length}
function patrols(s,dt){
 const l=s.land,p=s.player,safe=Math.hypot(p.x,p.z)<15;
 if(safe)s.shots=s.shots.filter(b=>!b.bad);
 s.enemies=s.enemies.filter(e=>distance(byId[e.post],p)<32);
 for(const [id,...kinds] of posts){
  const post=byId[id];if(rescued(l,id)||distance(p,post)>26)continue;
  kinds.forEach((kind,i)=>{
   const slot=`${id}-${i}`;if(l.down[slot]>s.time||s.enemies.some(e=>e.slot===slot))return;
   const {r,hp,wind,range}=heroes[kind],angle=i*2.35+id.length,x=post.x+Math.cos(angle)*3,z=post.z+Math.sin(angle)*3;
   s.enemies.push({slot,id:s.nextId++,post:id,angle,kind,x,z,vx:0,vz:0,r,hp,maxHp:hp,tx:x,tz:z,wind:0,windMax:wind,range,cool:.4,chill:0,outside:true});
  });
 }
 for(const e of s.enemies){
  if(e.contract)continue;
  const post=byId[e.post];
  e.alert=!safe&&distance(p,post)<(e.alert?17:11.5);
  if(e.alert)continue;
  e.wind=0;e.cool=.32;const a=e.angle+s.time*.48;
  const dx=post.x+3.6*Math.cos(a)-e.x,dz=post.z+3.6*Math.sin(a)-e.z;
  const k=Math.min(4,3.8/Math.max(.01,Math.hypot(dx,dz)));
  e.vx=k*dx;e.vz=k*dz;e.x+=dt*e.vx;e.z+=dt*e.vz;
 }
 s.remaining=s.enemies.length;
}
export function recall(s,fallen=false){
 const l=s.land,p=s.player;if(!fallen&&l.mp<20)return no('Recall needs 20 MP.');
 if(!fallen&&l.nest.lead)return no('Walk your little one home before recalling.');
 quitHunt(s,fallen?'Fell in battle':'Recalled home');
 if(fallen&&l.nest.lead)Object.assign(l.nest.lead,start);
 l.wanted.decoy=null;
 if(!fallen)l.mp-=20;
 Object.assign(p,start,{vx:0,vz:0,dashing:0,invuln:2,touched:[],queued:false});
 if(fallen)p.hp=p.maxHp;
 s.phase='fight';s.shots=[];s.drops=[];s.enemies=[];l.yaw=0;l.track='elder';
 for(const a of s.allies)Object.assign(a,start);
 return ok('Back in the Hollow.');
}
export function morph(s,id){
 const a=byId[id],l=s.land,p=s.player;
 if(!l.freed.includes(id))return no('Free this mob first.');
 p.form=l.board?'crown':a.element;p.element=a.element;p.r=l.board?.9:.7;
 return ok(`${a.element} bloodline equipped.`);
}
function encounter(s,o){
 const l=s.land,p=s.player,id=o.id;
 if(rescued(l,id))return no('Already reclaimed.');
 if(o.kind==='gate')return {ok:true,dungeon:true};
 if(guards(s,id)>0||posts.find(v=>v[0]===id)?.slice(1).some((_,i)=>!l.down[`${id}-${i}`]))return no('Drive off the guild patrol first.');
 if(o.kind==='trap'){
  l.freed.push(id);s.allies.push({kind:o.icon,id:s.nextId++,x:p.x+1,z:p.z,vx:0,vz:0,r:.4,outside:true,cool:0,healCd:6});
  p.level++;p.maxHp+=15;p.hp=p.maxHp;morph(s,id);
  return ok(`${o.name} joins you! ${o.element.toUpperCase()} unlocked.`);
 }
 if(o.kind==='relic'){
  l.relics.push(id);l.shells+=6;p.perk={west:'spring',east:'quake',north:'fork'}[id];
  p.dashMax=p.perk==='spring'?1:1.65;p.slamMax=p.perk==='quake'?2.5:3.8;
  return ok(`${o.name} · ${p.perk} equipped, +6 shells.`);
 }
 if(l.freed.length<3)return no('Rescue the three captives to break the bounty seal.');
 l.board=true;p.crown='fury';p.form='crown';p.r=.9;p.level++;p.hp=p.maxHp;l.shells+=20;
 return ok('Bounty destroyed! You rule the valley. +20 shells');
}
