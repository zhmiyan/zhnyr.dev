import {heroes} from './content.js';

// Fields are deliberately away from the village and the old patrol posts.
export const warrants=[
 {id:'quill',name:'Reed toll',x:0,z:27,icon:'archer',boss:'Penny Quickdraw',title:'The Toll Collector',
  rumor:'“One harmless slime,” she said. She brought a whole quiver.',team:['archer','squire','squire'],hp:100,marks:[[0,0]],pay:8,
  gear:'Sun feather',effect:'Decoys burst wider and hit for 52 instead of 34.'},
 {id:'prism',name:'Glass orchard',x:38,z:-8,icon:'mage',boss:'Vesper Vale',title:'The Glass Witch',
  rumor:'Her spell lands where you are headed. Turn back when the circle locks.',team:['mage','archer','squire'],hp:140,marks:[[-4,0],[4,0]],pay:13,
  gear:'Rime glass',effect:'Your decoy chills nearby hunters. Slam shatters the frost.'},
 {id:'crest',name:'Warden’s pass',x:-24,z:-43,icon:'champion',boss:'Marshal Gilt',title:'The Last Writ',
  rumor:'Dodge his leap. Watch the spokes of light when he lands.',team:['champion','knight','squire'],hp:205,marks:[[0,4],[-4,-3],[4,-3]],pay:20,
  gear:'Heart crest',effect:'Heal 12 HP when a decoy bursts beside an enemy.'},
].map(o=>({...o,kind:'writ',verb:'Ring the bell'}));
export const contract=id=>warrants.find(o=>o.id===id);
export const unlocked=(w,o)=>{const i=warrants.indexOf(o);return i===0||i>0&&!!w.clears[warrants[i-1].id]};
export const famous=w=>warrants.every(o=>w.clears[o.id]);
export const bounty=w=>warrants.reduce((n,o)=>n+(w.clears[o.id]?o.pay*25:0)+(w.red[o.id]?250:0),25);
export const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function initWanted(s){
 if(!s?.land)return s;
 s.land.wanted??={active:null,clears:{},red:{},worn:null,decoy:null,cool:0,last:null};
 return s;
}
const no=msg=>({ok:false,msg});
export function ring(s,id,red=false){
 const l=s.land,w=l.wanted,o=contract(id);
 if(!o||!unlocked(w,o)||red&&!famous(w))return no('That writ is still sealed.');
 if(w.active)return no('There is already a hunting party on your trail.');
 if(l.nest.lead)return no('Bring the little one to the nursery first.');
 if(range(s.player,o)>3.05)return no('Reach the bell before you ring it.');
 const seals=o.marks.map(([x,z])=>({x:o.x+x,z:o.z+z}));
 w.active={id,red,elapsed:0,seals,total:seals.length};w.last=null;l.track=id;
 const party=red?[...o.team,'mage']:o.team;
 party.forEach((kind,i)=>{
  const {wind,range:r,hp:base}=heroes[kind],a=i*2*Math.PI/party.length;
  const hp=Math.ceil((i?base:o.hp)*(red?1.35:1));
  const x=o.x+Math.sin(a)*6.5,z=o.z-Math.cos(a)*6.5;
  s.enemies.push({id:s.nextId++,kind,x,z,vx:0,vz:0,tx:x,tz:z,r:heroes[kind].r,hp,maxHp:hp,wind:0,windMax:wind*(red?.81:1),range:r,
   cool:1.25,chill:0,outside:true,alert:true,contract:id,post:id,captain:i===0});
 });
 return {ok:true,msg:'Break the gold seals with Slam or a decoy!'};
}
export function quitHunt(s,reason){
 const w=s.land.wanted,a=w.active;if(!a)return;
 s.enemies=s.enemies.filter(e=>!e.contract);s.shots=s.shots.filter(o=>!o.contract);
 w.active=null;w.decoy=null;w.last={id:a.id,won:false,reason};
}

export function wear(s,id){
 const w=s.land.wanted,o=contract(id);
 if(!o||!w.clears[id])return no('Win that trophy first.');
 w.worn=w.worn===id?null:id;
 return {ok:true,msg:w.worn?`${o.gear} equipped.`:'Trophy put away.'};
}
export const shielded=(s,e)=>!!(e.captain&&s.land?.wanted?.active?.seals.length);
export function breakSeals(s,at,r){
 const fight=s.land?.wanted?.active;if(!fight?.seals.length)return;
 fight.seals=fight.seals.filter(o=>{
  if(range(at,o)>r)return true;
  s.events.push({type:'seal',x:o.x,z:o.z,power:1.3});return false;
 });
}
export const canTrick=w=>!!(w.active||w.clears.quill);
export function doubleTick(s,input,dt,hit,hurt){
 const l=s.land,w=l.wanted,p=s.player,a=w.active;
 if(a){
  a.elapsed+=dt;
  if(a.echo){
   const m=a.echo;m.wind-=dt;
   if(m.wind<=0){
    if(range(p,m)<=m.range)hurt(s,16,m.source);
    s.events.push({type:'strike',x:m.x,z:m.z,range:m.range,power:1.1});a.echo=null;
   }
  }
 }
 w.cool=Math.max(0,w.cool-dt);
 if(input.decoy&&canTrick(w)&&!w.cool&&l.mp>=20){
  w.decoy={x:p.x,z:p.z,vx:0,vz:0,r:.54,life:2.35,gear:w.worn};w.cool=6;l.mp-=20;
  s.events.push({type:'trick',x:p.x,z:p.z,power:.95});
 }
 const d=w.decoy;
 if(!d)return;
 d.life-=dt;if(d.life>0)return;
 w.decoy=null;
 const radius=d.gear==='quill'?5.3:4;
 breakSeals(s,d,radius);
 let count=0;
 for(const e of s.enemies){
  if(e.hp<=0||!e.alert||range(d,e)>radius+e.r)continue;
  if(d.gear==='prism')e.chill=4;
  hit(s,e,d.gear==='quill'?52:34,'double',p.id);count++;
 }
 if(d.gear==='crest'&&count){const heal=Math.min(12,p.maxHp-p.hp);p.hp+=heal;
  if(heal)s.events.push({type:'heal',x:p.x,z:p.z,heal,power:.8});}
 s.events.push({type:'pop',x:d.x,z:d.z,range:radius,power:1.55});
}
export function settleHunt(s){
 const l=s.land,w=l.wanted,a=w.active;if(!a)return;
 const o=contract(a.id);
 if(range(s.player,o)>13||Math.hypot(s.player.x,s.player.z)<15){quitHunt(s,'Left the clearing');return}
 if(a.red&&a.elapsed>=45){quitHunt(s,'The writ expired');return}
 if(a.seals.length||s.enemies.some(e=>e.contract===o.id))return;
 const book=a.red?w.red:w.clears,prior=book[o.id],best=!prior||a.elapsed<prior;
 if(best)book[o.id]=a.elapsed;
 const pay=prior?(a.red?6:3):o.pay*(a.red?2:1);
 l.shells+=pay;l.xp.Hunting=Math.min(2970,l.xp.Hunting+(prior?5:25));
 if(!prior&&!a.red)w.worn=o.id;
 w.last={id:o.id,won:true,red:a.red,elapsed:a.elapsed,pay,best,first:!prior};w.active=null;
 s.shots=s.shots.filter(b=>!b.contract);
 s.events.push({type:'writ',x:s.player.x,z:s.player.z,power:1.5});
}
