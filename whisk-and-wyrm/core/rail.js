// Cloudrail is a side trip. A seat is not a ferry booking or another shop's save.
const rail=(()=>{
  const lines=[
    ['Peachwind','peach',[0,1,2,3]],
    ['Seaglass','sea',[4,5,6,7]],
    ['Moonpine','pine',[8,9,10,11]],
    ['Aurora','aurora',[12,13,14]]
  ].map(([name,key,crew],id)=>({id,name,key,crew}));
  const riders=[
    ['Posy','Is this the windmill stop?','I put a blossom in your parcel. It was a whole tree when I packed it.'],
    ['Buttons','Tickets, please! Oh. That’s me.','The cap is two sizes too big. I’ve sewn a map into the lining.'],
    ['Bumbleby','One delivery for the sun!','I made it as far as the windmill. The sun can fetch its own letter.'],
    ['Fleece','Have you seen my cloud?','Found it! It got caught in the orchard. I’ll knit you a scarf.'],
    ['Skipper','Wave at the lighthouse!','The keeper blinked the lamp three times. That’s how we say hello.'],
    ['Crumb','My house has a window now.','The smallest shell on the whole beach was just right for a teacup.'],
    ['Pebble','I saved you the window seat.','I counted seven islands. Then one rolled over and went back to sleep.'],
    ['Frill','The sea has freckles today.','I bottled a little sea sparkle. Shake it when the nights get long.'],
    ['Wick','Keep a light on for me?','I lit the last lamp by the bridge. You can see it from the bakery.'],
    ['Specs','I read better by moonlight.','On page forty the river turns left. On page forty-one it’s home.'],
    ['Morel','Is my hat on straight?','It rained on the way back. My hat grew two little hats of its own.'],
    ['Velvet','Which star is yours?','I took the long way home so I could walk beneath your star.'],
    ['Rime','Can you hear the snow?','A tiny bell fell out of the sky. It rings whenever the snow comes.'],
    ['Sapphire','Last stop? Five more minutes…','I fell asleep on your ticket. The little paw print still counts.'],
    ['Plume','Race you to the palace!','I flew above the northern lights. From up there they look like ribbons.']
  ].map(([name,hello,letter],id)=>({id,name,hello,letter,line:lines.find(l=>l.crew.includes(id)).id}));
  function init(start=0){
    return {start,rides:riders.map(()=>0),first:riders.map(()=>0),aurora:false,seat:-1,lead:-1};
  }
  function stop(s){
    const slot=[2,5,8].indexOf(s.level%10);
    if(slot<0||s.mode!=='work'||s.star.active)return -1;
    return s.rail.aurora?3:slot;
  }
  function next(s,line){
    const {crew}=lines[line],{rides}=s.rail;
    if(crew.includes(s.rail.seat))return s.rail.seat;
    return crew.reduce((a,b)=>rides[b]<rides[a]?b:a);
  }
  function rider(s){
    const line=stop(s);
    return line<0?null:riders[next(s,line)];
  }
  function canReserve(s,id){
    if(!Number.isInteger(id)||id< -1||id>=riders.length)return false;
    if(id>=12&&!s.star.clears)return false;
    const active=stop(s);
    return active<0||![id,s.rail.seat].some(n=>riders[n]?.line===active);
  }
  function reserve(s,id){
    if(!canReserve(s,id))return false;
    s.rail.seat=id;return true;
  }
  function serve(s,guest){
    if(!guest)return;
    const {id}=guest;
    if(!s.rail.rides[id])s.rail.first[id]=s.level;
    s.rail.rides[id]++;
    if(s.rail.seat===id)s.rail.seat=-1;
    if(s.rail.lead<0&&complete(s,guest.line))s.rail.lead=lines[guest.line].crew[0];
  }
  const complete=(s,line)=>lines[line].crew.every(n=>s.rail.rides[n]>0);
  function conduct(s,id){
    if(!Number.isInteger(id)||!riders[id]||s.mode==='fight'||!complete(s,riders[id].line))return false;
    s.rail.lead=id;return true;
  }
  function power(s,id){
    const gold=s.rail.rides[id]>=3;
    const [heal,delay,guard]=[
      [gold?24:14,0,false],[gold?8:0,0,true],[0,gold?2750:1750,false],[gold?22:12,0,true]
    ][riders[id].line];
    return {id,heal,delay,guard,gold};
  }
  function whistle(s,max){
    const f=s.fight,id=s.rail.lead;
    if(id<0||!f.hearts||f.called)return null;
    const p=power(s,id);f.called=true;
    f.hearts=Math.min(max,f.hearts+p.heal);
    f.attack+=p.delay;
    if(p.guard)f.shield=1;
    return p;
  }
  // Start is a count of paid orders at import, not the stage (raids have no tickets).
  const paid=n=>Math.floor((n+1)/3);
  function valid(s,count){
    const a=s.rail;
    if(!a||!count(a.start)||a.start>s.baked||typeof a.aurora!=='boolean'||
       a.aurora!==(s.receipts[0]?.boss===12)||a.aurora&&(!s.star.clears||s.star.active)||
       ![a.rides,a.first].every(v=>Array.isArray(v)&&v.length===riders.length&&v.every(count))||
       ![a.seat,a.lead].every(i=>Number.isInteger(i)&&i>=-1&&i<riders.length)||
       (a.seat>=12&&!s.star.clears)||(s.fight&&typeof s.fight.called!=='boolean'))return false;
    if(a.rides.reduce((n,x)=>n+x,0)>paid(s.baked)-paid(a.start))return false;
    if(a.lead!==-1&&!complete(s,riders[a.lead].line))return false;
    const issued=new Set();
    return riders.every(({id,line})=>{
      const first=a.first[id];
      if(!a.rides[id])return first===0;
      if(issued.has(first)||first<=0||first>=s.level||first-Math.floor(first/10)<=a.start)return false;
      issued.add(first);
      return line===3?s.star.clears>0&&[2,5,8].includes(first%10):first%10===2+3*line;
    });
  }
  return {init,valid,lines,riders,stop,next,rider,serve,canReserve,reserve,complete,conduct,power,whistle};
})();
if(typeof module!=='undefined')module.exports=rail;
