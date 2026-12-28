// Each route index points to one enemy and one companion. The first six IDs are
// stable across versions. A seal is an actual victory, not a stage threshold.
const crossing = (()=>{
  const ports=[
    {name:'Hearthwick',key:'home',at:[14,63],enemies:[0,1,2,3,4,5],
      note:'The ferry leaves the village when all six lanterns are lit.',
      memory:'Pip slipped a ticket into the last parcel. “You’ve looked out that window long enough.”'},
    {name:'Pearl Quay',key:'quay',at:[36,29],enemies:[6,7],
      note:'A dark lighthouse and a ferry loaded with pearls.',
      memory:'A shell was jammed in the lighthouse lens. Now the beam turns, and the keeper waves us north.',
      orders:['Jetty post','Shell market','Lost charts','Pier pickpocket','Salt polish','Harbor rush','Tide lights','Reef patrol','Last ferry'],
      lines:['Mind the gulls!','Someone paid me in shells.','That light should be turning.','Only borrowed the anchor.','Salt gets in everything.','Two ferries at once!','A pearl for the keeper.','I see fins by the pier.']},
    {name:'Maple Hollow',key:'hollow',at:[59,65],enemies:[8,9],
      note:'Follow the lanterns beneath the copper leaves.',
      memory:'Crumb returned the missing lantern. The fox led us to a bridge hidden under a hundred red leaves.',
      orders:['Leaf letters','Orchard gifts','Mushroom lore','Missing lantern','Amber polish','Harvest rush','Foxfire fair','Bridge watch','Red moon'],
      lines:['This one smells of maple.','I grew these myself!','The mushrooms hum at dusk.','Lantern? What lantern?','Resin keeps the rain off.','The whole orchard is hungry.','I count nine little flames.','That bridge was not there before.']},
    {name:'Frostspire',key:'spire',at:[84,32],enemies:[10,11],
      note:'Carry a parcel to the observatory beneath the aurora.',
      memory:'Orla found our roofs through the telescope. Below a crooked little star, someone had left the oven light on.',
      orders:['Snowbound post','Winter roses','Star charts','Mitten thief','Frostproofing','Summit rush','Aurora fair','Night telescope','Starfall'],
      lines:['A letter from home!','They flower through the ice.','A star has gone missing.','I have four cold paws.','This won’t freeze tonight.','The sky is lighting up!','The bells are made of ice.','Something eclipsed the moon.']}
  ];
  const raids=[
    ['Clawberry',1,'Shell toss','Tidal snap',30,3250,'A moving dessert blocks the pier.'],
    ['Pearldrake',7,'Sea spray','Pearl storm',28,2950,'The last pearl is under its chin.'],
    ['Sporepuff',0,'Spore puff','Briar roll',23,2750,'The mushrooms have started to walk.'],
    ['Emberveil',5,'Foxfire','Nine flames',31,3210,'One of the lanterns grew a tail.'],
    ['Rimehorn',3,'Ice charge','Glacier fall',39,3700,'Listen for hooves on the ice.'],
    ['Asterwing',2,'Moon feather','Eclipse',32,3020,'A star wakes above the observatory.']
  ];
  const allies=[
    ['Berrybud','Start shielded'],['Opal','+8 burst healing'],['Puff','+3 tool XP per order'],
    ['Flicker','+8 burst damage'],['Drift','+18 max HP'],['Nova','+4 vs weaknesses']
  ];
  const traits=[
    ['Shell guard','Grows a 12 HP shell.',f=>{f.echo=Math.max(f.echo,12);}],
    ['Undertow','Pulls the next two timers closer.',f=>{f.attack-=730;f.shot=Math.max(0,f.shot-220);}],
    ['Drowsy spores','Slows throws that are not yet charged.',f=>{if(f.charge<3)f.shot+=420;}],
    ['Rekindle','Heals 14 HP when a hit lands.',(f,blocked)=>{if(!blocked)f.hp=Math.min(f.max,f.hp+14);}],
    ['Cold snap','Removes one charge unless blocked.',(f,blocked)=>{if(!blocked)f.charge=Math.max(0,f.charge-1);}],
    ['Eclipse','Summons a tiny shadow and hastens the next strike.',f=>{f.echo=Math.max(f.echo,6);f.attack-=600;}]
  ];
  const size=ports.reduce((n,p)=>n+p.enemies.length,0);
  const mail={notes:['Field notes','+36 tool XP'],stock:['Supplies','+3 weakness items'],guard:['Guard','Start shielded']};
  const seals=s=>s.mode==='work'?Math.floor(((s.level-1)%10)/3):3;
  const init=()=>({route:0,stamps:Array(size).fill(0),booking:-1,mail:'notes',parcels:0,delivered:false});
  function chooseMail(s,id){
    if(s.mode!=='work'||!Object.hasOwn(mail,id))return false;
    s.mail=id;return true;
  }
  function deliver(s,weak){
    if(s.delivered||s.mode!=='gate')return;
    s.parcels++;s.delivered=true;
    if(s.mail==='notes')s.toolXp+=36;
    if(s.mail==='stock')s.bag[weak]+=3;
  }
  const port=s=>ports.find(p=>p.enemies.includes(s.route));
  function visit(s,day,slot,base){
    const p=port(s);
    if(!p.orders)return base;
    const line=p.lines[slot]||base.line;
    return {...base,title:p.orders[slot],line,xp:base.xp+4};
  }
  function book(s,id){
    if(!Number.isInteger(id)||id< -1||id>=ports.length||s.stamps.includes(0))return false;
    s.booking=id;
    return true;
  }
  function next(s){
    if(s.booking!==-1){
      const ids=ports[s.booking].enemies;
      return ids.reduce((a,b)=>s.stamps[b]<s.stamps[a]?b:a);
    }
    const missing=s.stamps.indexOf(0);
    return missing<0?(s.route+1)%size:missing;
  }
  function migrate(s){
    // Earlier loops only visited Hearthwick. Do not unlock foreign allies just
    // because the player has hundreds of wins, or swap out a boss mid-shift.
    Object.assign(s,init());
    for(let i=0;i<6;i++)s.stamps[i]=Math.floor(s.wins/6)+Number(i<s.wins%6);
    s.route=(s.wins-Number(s.mode==='won'))%6;
    if(s.wins>=6&&s.mode==='work'&&s.level%10===1&&!s.progress)s.route=6;
    s.revision=3;
  }
  function valid(s,count){
    return typeof s.mail==='string'&&Object.hasOwn(mail,s.mail)&&count(s.parcels)&&s.parcels<=s.wins+1&&
      typeof s.delivered==='boolean'&&!(s.mode==='work'&&s.delivered)&&Array.isArray(s.stamps)&&s.stamps.length===size&&s.stamps.every(count)&&
      s.stamps.reduce((a,b)=>a+b,0)+s.star.clears===s.wins&&count(s.route)&&s.route<size&&
      (s.mode!=='won'||s.stamps[s.route]>0)&&
      Number.isInteger(s.ally)&&(s.wins===0?s.ally===-1:s.stamps[s.ally]>0)&&
      (s.booking===-1||(count(s.booking)&&s.booking<ports.length&&!s.stamps.includes(0)));
  }
  return {mail,chooseMail,deliver,seals,init,port,ports,raids,traits,allies,book,next,visit,migrate,valid};
})();
if(typeof module!=='undefined') module.exports=crossing;
