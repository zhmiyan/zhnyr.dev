// Pure, deterministic shift simulation. The browser supplies elapsed time, not rewards.
const bakery = ((data,travel,township,festival,train,hollow,cove) => {
  const {residents}=data;
  const raids=[...data.raids,...travel.raids];
  const {supplies:staples,goods:recipes}=data.baker;
  const {roles,partner,invite,trusted,help}=festival;
  const craft = s => roles.includes(s.role)?data[s.role]:data.baker;
  const total = items => items.reduce((sum,n)=>sum+n,0);
  const chapter = level => Math.floor((level-1)/10);
  function fresh(role='baker') {
    const {supplies,goods}=craft({role});
    return {...travel.init(),...township.init(),revision:8,tide:cove.init(),nest:hollow.init(),rail:train.init(),star:festival.init(),role,ally:-1,level:1,mode:'work',pantry:Object.fromEntries(supplies.map(k=>[k,0])),
      bag:goods.map(()=>0),baked:0,progress:0,help:0,boost:0,preferred:-1,auto:true,
      fight:null,perk:'',wins:0,wait:0,carry:0,xp:0,toolXp:0,coatXp:0,friends:residents.map(()=>0)};
  }
  // Each rank needs 60, 90, 120, ... XP. Work and gear each own their XP.
  function rank(xp){
    const n=Math.floor((Math.sqrt(9+4*xp/15)-3)/2);
    return {level:1+n,current:xp-15*n*(n+3),need:60+30*n};
  }
  function order(level,role='baker') {
    if(level%10===0) return null;
    const {goods,supplies}=craft({role});
    const tier=chapter(level), slot=(level-1)%10;
    const r=goods[(slot+3*tier)%goods.length];
    const needs={...r.needs};
    if(slot===8 || tier>0) {
      const extra=supplies[(slot+tier)%supplies.length];
      needs[extra]=(needs[extra]||0)+1;
    }
    const visit=data.visit(tier,slot);
    return {...r,needs,visit,slot,count:(slot===8 ? 4 : 2+Number(slot%3===2))+visit.bonus};
  }
  // Cache the immutable ticket, not a mutable save. Repeated frames don't rebuild a shopping list.
  let plan;
  function ticket(s){
    if(plan?.level===s.level && plan.role===s.role && plan.route===s.route && plan.festival===s.star.active) return plan;
    const job=order(s.level,s.role);
    if(!job)return null;
    job.visit=s.star.active?festival.festivalVisit(job.slot,job.visit):travel.visit(s,chapter(s.level),job.slot,job.visit);
    if(s.star.active&&job.slot===5)job.count+=3;
    const supply=Object.entries(job.needs).flatMap(([id,n])=>Array(n).fill(id));
    const duration=[supply.length*450,1700,2550,1040];
    plan={role:s.role,festival:s.star.active,route:s.route,level:s.level,job,supply,duration,length:total(duration)};
    return plan;
  }
  function work(s) {
    const t=ticket(s);
    if(!t)return null;
    let within=s.progress,index=0;
    while(index<3 && within>=t.duration[index]) within-=t.duration[index++];
    return {job:t.job,supply:t.supply,phase:craft(s).phases[index],index,within,duration:t.duration[index],length:t.length};
  }
  function bake(s) {
    if(s.mode!=='work')return false;
    const job=ticket(s)?.job;
    if(!job)return false;
    const cost=Object.entries(job.needs);
    if(cost.some(([key,n])=>s.pantry[key]<n)) return false;
    for(const [key,n] of cost) s.pantry[key]-=n;
    s.bag[job.id]+=countFor(s,job);
    s.xp+=job.visit.xp+(township.built(s,1)?2:0);
    s.toolXp+=job.visit.tools+(s.ally===8?3:0);
    train.serve(s,train.rider(s));
    hollow.warm(s);
    cove.rescue(s);
    s.friends[job.visit.guest]++;
    s.baked++;s.level++;s.progress=s.help=s.boost=0;
    if(s.level%10===0){s.mode='gate';s.wait=3600;travel.deliver(s,boss(s).weak);}
    return true;
  }
  function prepare(s,ms) {
    const w=ticket(s);
    const before = Math.floor(s.progress/450);
    s.progress+=ms;
    const collected=Math.min(w.supply.length,Math.floor(s.progress/450));
    for(let i=before;i<collected;i++){
      s.pantry[w.supply[i]]++;
    }
    if(s.progress>=w.length){
      const previous=s.bag[w.job.id];
      if(bake(s))return {type:'bake',id:w.job.id,visit:w.job.visit,count:s.bag[w.job.id]-previous};
    } else if(collected>before) return {type:'gather',id:w.supply[collected-1]};
  }
  const allies=[
    ['Jelly bean','+12 max HP'],['Truffle','+2 damage'],['Snowdrop','+15% work speed'],
    ['Nib','+5 HP on burst'],['Bumble','−3 damage taken'],['Shortstack','+1 stock per order'],...travel.allies
  ];
  function befriend(s,id){
    if(s.mode==='fight'||!Number.isInteger(id)||id<0||!s.stamps[id])return false;
    s.ally=id;
    return true;
  }
  function countFor(s,job){
    return job.count+Number(s.help>=3)+Number(s.perk==='batch')+Number(s.ally===5);
  }
  function bonuses(s){
    const hero=rank(s.xp).level, tool=rank(s.toolXp).level, coat=rank(s.coatXp).level;
    const regulars=s.friends.filter(n=>n>=3).length;
    return {
      speed:1+(township.built(s,0)?0.05:0)+(township.built(s,5)?0.1:0)+Math.min(.30,(tool-1)*.03)+(s.perk==='speed' ? .4 : 0)+(s.ally===2 ? .15 : 0),
      damage:(township.built(s,2)?2:0)+Math.min(12,hero-1)+(s.perk==='power'?3:0)+(s.ally===1?2:0),
      armor:(township.built(s,4)?2:0)+Math.min(9,coat-1)+(s.ally===4?3:0), health:100+(township.built(s,3)?12:0)+regulars*4+(s.ally===0?12:s.ally===10?18:0)
    };
  }
  // A shield blocks strike damage. The second-phase arena effects still resolve.
  const traits=[
    ['Sticky jam','Delays the next throw.', f=>{f.shot+=350;}],
    ['Aftershock','Strikes again sooner.', f=>{f.attack-=1000;}],
    ['Sugar frost','Steals a charge.', f=>{f.charge=Math.max(0,f.charge-1);}],
    ['Drain','Recovers 11 HP.', f=>{f.hp=Math.min(f.max,f.hp+11);}],
    ['Hive guard','Restores a small echo.', f=>{f.echo=Math.max(f.echo,8);}],
    ['Crown fire','Cuts the delay between attacks by 44%.', f=>{f.attack=Math.round(f.attack*.56);}],
    ...travel.traits
  ];
  function boss(input) {
    if(input?.star?.active)return festival.boss;
    const numeric=typeof input==='number';
    const tier=chapter(numeric?input:input.level-Number(input.mode==='won'));
    const id=numeric?tier%raids.length:input.route;
    const [name,weak,move,ultimate,power,delay,story]=raids[id];
    const cycle=Math.floor(tier/6);
    const [trait,warning]=traits[id];
    return {id,name,weak,move,ultimate,power:power+Math.min(14,cycle*3),delay,story,trait,warning,
      hp:375+(id%6)*16+Math.min(300,cycle*70)};
  }
  function begin(s) {
    if(!['gate','lost'].includes(s.mode)||s.level%10!==0||total(s.bag)<12)return false;
    if(s.mode==='lost')s.retries++;
    const rally=s.mode==='lost'?Math.min(4,s.fight.rally+1):0;
    const b=boss(s), hearts=bonuses(s).health;
    s.mode='fight';s.wait=0;
    s.fight={hp:b.hp,max:b.hp,hearts,charge:0,shot:550,attack:b.delay,shield:Number(s.ally===6||(s.delivered&&s.mail==='guard')),
      phase:1,echo:0,glow:0,drone:0,helper:'',called:false,rally,stock:[...s.bag]};
    return true;
  }
  function nextAmmo(s) {
    const weak=boss(s).weak;
    if(s.bag[s.preferred]>0)return s.preferred;
    if(s.bag[weak])return weak;
    // Save restorative items for injuries, use piercing goods on the summoned echo.
    if(s.mode==='fight'){
      const gift=s.fight.echo?'pierce':s.fight.hearts<50?'heart':null;
      const ix=craft(s).goods.findLastIndex(r=>r.gift===gift&&s.bag[r.id]);
      if(ix>=0)return ix;
    }
    return s.bag.findLastIndex(n=>n>0);
  }
  function lose(s) {
    s.bag=[...s.fight.stock];
    s.mode='lost';s.wait=3600;
  }
  function fire(s,burst) {
    const f=s.fight, id=nextAmmo(s), b=boss(s);
    if(id<0){lose(s);return {type:'empty'};}
    s.bag[id]--;
    const role=craft(s), item=role.goods[id], bonus=bonuses(s);
    const weak=id===b.weak, target=f.echo?'echo':'hp';
    const power=item.power+bonus.damage+8*f.rally+Number(weak&&s.ally===11)*4;
    const damage=power*(weak?2:1)*(burst?4:1)*(f.echo&&item.gift==='pierce'?2:1)+(burst&&s.ally===9?8:0);
    f[target]=Math.max(0,f[target]-damage);
    // Each burst uses a real crafted item to light one lantern. Three flames
    // trigger a joint strike. The next volley begins a fresh set of lanterns.
    let chorus=false;
    if(s.star.active&&burst){
      f.glow=(f.glow+1)%3;chorus=f.glow===0;
      if(chorus){f.hp=Math.max(0,f.hp-105);f.echo=0;f.hearts=bonus.health;}
    }
    // The owl follows the thrown item, but bypasses the echo without a second spend.
    const owl=burst&&s.role==='wood'?12:0;
    const pulse=!burst&&f.drone?9:0;
    if(pulse)f.drone--;
    if(burst&&s.role==='coder')f.drone=2;
    f.hp=Math.max(0,f.hp-owl-pulse);
    if(burst){
      f.charge=0;f.shield=1;f.shot=1150;
      if(s.role==='dresser') f.attack+=700;
      if(s.role==='baker') f.hearts=Math.min(bonus.health,f.hearts+8);
      if(s.ally===3||s.ally===7) f.hearts=Math.min(bonus.health,f.hearts+(s.ally===7?8:5));
    }else{
      f.charge=Math.min(3,f.charge+1);f.shot=item.gift==='spark'?940:1230;
    }
    if(item.gift==='heart') f.hearts=Math.min(bonus.health,f.hearts+6);
    if(item.gift==='guard') f.shield=1;
    if(item.gift==='slow') f.attack+=320;
    let support='',guardian=-1;
    // One echo at the halfway point; its own health so it really intercepts throws.
    if(f.phase===1 && f.hp<=f.max*.55 && f.hp>0){
      f.phase=2;f.echo=Math.ceil(f.max*.105);f.shot+=550;
      support=festival.intervene(s,bonus.health);
    }else if(f.phase===2 && f.hp<=f.max*.24 && !f.echo){
      f.phase=3;f.attack=Math.min(f.attack,1800);
      guardian=cove.rush(s,bonus.health);
    }
    if(!f.hp){
      if(f.helper)s.star.bonds[roles.indexOf(f.helper)]++;
      festival.finish(s);s.wins++;if(s.wins===1)s.ally=0;
      s.level++;s.xp+=50;s.coatXp+=40;s.mode='won';s.wait=s.star.active?12000:4800;
    }
    return {type:burst?'burst':'throw',id,damage,owl,pulse,chorus,support,guardian,weak,target,gift:item.gift,skill:burst?role.burst:''};
  }
  function special(s) {
    if(s.mode!=='fight'||s.fight.charge<3) return false;
    return fire(s,true);
  }
  function fightStep(s,ms) {
    const f=s.fight;
    f.attack-=ms;f.shot-=ms;
    if(s.auto&&f.charge===3&&f.shot<=490)return special(s);
    if(f.attack<=0){
      const b=boss(s), blocked=!!f.shield;
      const damp=f.helper==='coder'?(trusted(s,'coder')?7:4):0;
      const damage=blocked?0:Math.max(1,b.power+(f.phase===3?9:0)-bonuses(s).armor-5*f.rally-damp);
      f.shield=0;f.attack=b.delay-(f.phase-1)*275;
      const trait=f.phase>1?b.trait:'';
      if(trait&&s.star.active){
        if(!blocked&&f.glow)f.glow--;
      }else if(trait)traits[b.id][2](f,blocked);
      f.hearts=Math.max(0,f.hearts-damage);
      s.coatXp+=blocked?14:10;
      const whistle=blocked?null:train.whistle(s,bonuses(s).health);
      if(!f.hearts)lose(s);
      return {type:'hit',blocked,damage,trait,whistle};
    }
    if(f.shot<=0)return fire(s,false);
  }
  function continueShift(s,perk) {
    if(s.mode!=='won'||!['speed','batch','power'].includes(perk))return false;
    const delivered=total(s.bag);
    s.coatXp+=delivered;township.deliver(s,delivered);s.bag.fill(0);
    s.rail.aurora=s.star.active;
    festival.morning(s,travel.next(s),township.settled(s)===township.projects.length);s.delivered=false;
    s.perk=perk;s.mode='work';s.fight=null;
    return true;
  }
  function step(s,ms) {
    hollow.tick(s,ms);
    if(s.mode==='fight') return fightStep(s,ms);
    if(s.mode!=='work'){
      s.wait=Math.max(0,(s.wait||0)-ms);
      if(s.wait) return;
      if(s.mode==='won'){
        continueShift(s,s.perk||'speed');
        return {type:'open'};
      }
      if(s.mode==='lost') s.auto=true;
      if(begin(s)) return {type:'raid'};
      return;
    }
    if(s.mode==='work') {
      s.boost=Math.max(0,s.boost-ms);
      return prepare(s,ms*bonuses(s).speed);
    }
  }
  // Run the same fixed ticks in the foreground and on visibility return. Only surface
  // the last event: a catch-up never queues a backlog of sounds or DOM effects.
  const MAX_GAP=8*60*60*1000;
  function advance(s,elapsed,speed=1){
    if(!Number.isFinite(elapsed)||elapsed<=0)return;
    const ms=s.carry+Math.min(MAX_GAP,Math.floor(elapsed))*(speed===2?2:1);
    s.carry=ms%50;
    let event;
    for(let left=ms;left>=50;left-=50)event=step(s,50)||event;
    return event;
  }
  function assist(s) {
    if(s.mode!=='work'||s.boost>0||s.help>=3)return false;
    s.help++;s.boost=450;
    return prepare(s,630) || {type:'help'};
  }
  function upgrade(old){
    // Legacy stage is not an XP level. Reconstruct only completed, paid tickets.
    const s=Object.assign(fresh(),old,{role:'baker',revision:2,auto:true});
    s.wait={work:0,gate:3600,fight:0,lost:3600,won:4800}[s.mode];
    s.ally=s.wins?0:-1;
    s.xp=50*s.wins;s.coatXp=40*s.wins;s.toolXp=0;s.friends=residents.map(()=>0);
    for(let i=0;i<9;i++){
      const n=Math.floor(s.baked/9)+Number(i<s.baked%9), v=data.visit(0,i);
      s.xp+=v.xp*n;s.toolXp+=v.tools*n;s.friends[v.guest]+=n;
    }
    if(s.fight){
      const b=boss(1+((s.wins-Number(s.mode==='won'))%6)*10);
      const max=207+b.id*10+Math.min(21,Math.floor((s.level-1-Number(s.mode==='won'))/60)*4);
      // Do not refill or re-fight an in-progress boss on update.
      Object.assign(s.fight,{max,rally:0,echo:0,phase:s.fight.hp<=max*.55?2:1});
    }
    return s;
  }
  function decode(raw) {
    const count=n=>Number.isSafeInteger(n)&&n>=0;
    const tray=a=>Array.isArray(a)&&a.length===recipes.length&&a.every(count);
    try {
      const stored=JSON.parse(raw);
      if(!stored||!count(stored.level)||stored.level<1||!count(stored.wins)||!count(stored.baked)||
        stored.wins+stored.baked+1!==stored.level||stored.wins!==chapter(stored.level))return null;
      const s=stored.revision===undefined?upgrade(stored):stored;
      if(s.revision===2)travel.migrate(s);
      if(s.revision===3)Object.assign(s,township.init(s),{revision:4});
      if(s.revision===4){
        s.revision=5;s.star=festival.init();
        if(s.fight){s.fight.helper='';s.fight.drone=0;s.fight.glow=0;}
      }
      if(s.revision===5){
        s.rail=train.init(s.baked);s.revision=6;
        s.rail.aurora=s.receipts?.[0]?.boss===12;
        if(s.fight)s.fight.called=false;
      }
      if(s.revision===6){s.nest=hollow.init(s.baked);s.revision=7;}
      if(s.revision===7){s.tide=cove.init(s.baked);s.revision=8;}
      if(s.revision!==8||!cove.valid(s,count)||!festival.valid(s,count)||!hollow.valid(s,count)||!travel.valid(s,count)||!township.valid(s,count)||!train.valid(s,count)||!roles.includes(s.role)||!tray(s.bag)||
         ![s.xp,s.coatXp,s.toolXp].every(count)||!Number.isFinite(s.carry)||s.carry<0||s.carry>=50||!count(s.wait)||s.wait>(s.mode==='won'&&s.star.active?12000:4800)||
         !Array.isArray(s.friends)||s.friends.length!==residents.length||!s.friends.every(count)||total(s.friends)!==s.baked||
         !['work','gate','fight','lost','won'].includes(s.mode)||
         s.auto!==true||!Number.isInteger(s.preferred)||s.preferred< -1||s.preferred>=recipes.length||
         !['','batch','power','speed'].includes(s.perk)||!count(s.help)||s.help>3||
         !Number.isFinite(s.progress)||s.progress<0||!Number.isFinite(s.boost)||
         !craft(s).supplies.every(k=>count(s.pantry[k])))return null;
      if(['fight','gate','lost'].includes(s.mode)!==(s.level%10===0))return null;
      if(s.mode!=='work'&&(s.progress!==0||craft(s).supplies.some(k=>s.pantry[k]!==0)))return null;
      if(s.mode==='work'){
        // Each fulfilled order pays at least two items. Older versions may carry
        // extra stock from earlier days, but no version spends it before night.
        if(total(s.bag)<2*((s.level-1)%10)||s.fight!==null)return null;
        const w=ticket(s);
        if(s.progress>=w.length)return null;
        const items=w.supply.slice(0,Math.floor(s.progress/450));
        if(!craft(s).supplies.every(k=>s.pantry[k]===items.filter(x=>x===k).length))return null;
      }else if(s.mode==='gate'){
        if(total(s.bag)<12)return null;
      }else{
        const f=s.fight;
        if(f&&f.drone===undefined)f.drone=0;
        if(!f||!count(f.glow)||f.glow>2||(!s.star.active&&f.glow)||!count(f.drone)||f.drone>2||(f.drone&&s.role!=='coder')||!tray(f.stock)||total(f.stock)<12||!count(f.hp)||!count(f.hearts)||!count(f.charge)||f.charge>3||
           ![0,1].includes(f.shield)||!Number.isFinite(f.shot)||!Number.isFinite(f.attack)||
           f.shot>3000||f.attack>30000||!count(f.max)||f.max<1||f.max>1000||f.hp>f.max||
           ![1,2,3].includes(f.phase)||!count(f.echo)||f.echo>f.max||!count(f.rally)||f.rally>4)return null;
        if(s.mode==='won'&&(s.level<=1||s.level%10!==1||f.hp!==0))return null;
        if(s.mode==='lost'&&s.bag.some((n,i)=>n!==f.stock[i]))return null;
        if(s.mode==='fight'&&(!f.hp||!f.hearts||s.bag.some((n,i)=>n>f.stock[i])))return null;
      }
      return s;
    }catch{return null;}
  }
  function restore(raw,fallback='baker'){
    return decode(raw)??fresh(fallback);
  }
  return {tide:cove,nest:hollow,rail:train,projects:township.projects,built:township.built,settled:township.settled,target:township.target,focus:township.focus,
    roles,partner,invite,trusted,help,decode,mail:travel.mail,chooseMail:travel.chooseMail,seals:travel.seals,port:s=>s.star?.active?festival.square:travel.port(s),ports:travel.ports,book:travel.book,
    next:s=>s.star.active&&s.booking===-1?s.route:travel.next(s),grand:festival.boss,decorate:festival.decorate,prizes:festival.prizes,allies,befriend,countFor,advance,MAX_GAP,bonuses,craft,residents,rank,recipes,staples,fresh,total,chapter,order,work,bake,step,boss,begin,nextAmmo,special,continueShift,assist,restore};
})(typeof module!=='undefined'?require('./town.js'):town,typeof module!=='undefined'?require('./crossing.js'):crossing,
   typeof module!=='undefined'?require('./commons.js'):commons,typeof module!=='undefined'?require('./wish.js'):wish,
   typeof module!=='undefined'?require('./rail.js'):rail,
   typeof module!=='undefined'?require('./nest.js'):nest,
   typeof module!=='undefined'?require('./tide.js'):tide);
if(typeof module!=='undefined') module.exports=bakery;