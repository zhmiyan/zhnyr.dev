// Browser-independent rules. No wall clock: only a visible, active shift works.
const bakery = (() => {
  const staples = ['flour', 'butter', 'egg', 'honey', 'berries', 'chocolate'];
  const recipes = [
    ['Butter roll', {flour:2, butter:1}, 7],
    ['Star cookie', {flour:1, butter:1, egg:1}, 8],
    ['Croissant', {flour:2, butter:2}, 9],
    ['Honey waffle', {flour:1, egg:2, honey:1}, 10],
    ['Berry tart', {butter:1, flour:2, berries:2}, 11],
    ['Cocoa ring', {chocolate:2, flour:1, egg:1}, 12],
    ['Blueberry muffin', {berries:2, egg:1, flour:2}, 13],
    ['Cloud cake', {berries:2, butter:2, egg:2}, 14]
  ].map(([name,needs,power],id) => ({name,needs,power,id}));
  function fresh() {
    return {level:1,mode:'work',pantry:Object.fromEntries(staples.map(k=>[k,0])),bag:recipes.map(()=>0),
      baked:0,progress:0,help:0,boost:0,preferred:-1,auto:true,fight:null,perk:'',wins:0};
  }
  const total = items => items.reduce((sum,n)=>sum+n,0);
  const chapter = level => Math.floor((level-1)/10);
  function order(level) {
    if(level%10===0) return null;
    const tier=chapter(level), slot=(level-1)%10;
    const r=recipes[(slot+3*tier)%recipes.length];
    const needs={...r.needs};
    if(slot===8 || tier>0) {
      const extra=staples[(slot+tier)%staples.length];
      needs[extra]=(needs[extra]||0)+1;
    }
    return {...r,needs,count:slot===8 ? 4 : 2+Number(slot%3===2)};
  }
  const phases=['Gather','Mix','Bake','Pack'];
  function work(s) {
    const job=order(s.level);
    if(!job) return null;
    const supply=Object.entries(job.needs).flatMap(([id,n])=>Array(n).fill(id));
    const duration=[supply.length*450,1700,2550,1040];
    let within=s.progress, index=0;
    while(index<3 && within>=duration[index]) within-=duration[index++];
    return {job,supply,phase:phases[index],index,within,duration:duration[index],length:total(duration)};
  }
  function bake(s) {
    const job=order(s.level);
    if(s.mode!=='work'||!job) return false;
    const cost=Object.entries(job.needs);
    if(cost.some(([key,n])=>s.pantry[key]<n)) return false;
    for(const [key,n] of cost) s.pantry[key]-=n;
    s.bag[job.id]+=job.count+Number(s.help>=3)+Number(s.perk==='batch');
    s.baked++;s.level++;s.progress=s.help=s.boost=0;
    if(s.level%10===0) s.mode='gate';
    return true;
  }
  function prepare(s,ms) {
    const w=work(s);
    const before = Math.floor(s.progress/450);
    s.progress+=ms;
    const collected=Math.min(w.supply.length,Math.floor(s.progress/450));
    for(let i=before;i<collected;i++){
      s.pantry[w.supply[i]]++;
    }
    if(s.progress>=w.length){
      const previous=s.bag[w.job.id];
      if(bake(s))return {type:'bake',id:w.job.id,count:s.bag[w.job.id]-previous};
    } else if(collected>before) return {type:'gather',id:w.supply[collected-1]};
  }
  const bosses=[
    ['Jamjaw',4,'Jelly splash'],['Fudge Goliath',5,'Cocoa quake'],
    ['Meringue Mage',7,'Vanilla vortex'],['Count Crumble',6,'Midnight bite'],
    ['Queen Brûlée',3,'Honey sting'],['The Layer King',2,'Candied fire']
  ];
  function boss(level) {
    const tier=chapter(level), id=tier%bosses.length;
    const [name,weak,move]=bosses[id];
    return {id,name,weak,move,hp:207+id*10+Math.min(21,Math.floor(tier/6)*4)};
  }
  function begin(s) {
    if(!['gate','lost'].includes(s.mode)||s.level%10!==0||total(s.bag)<12) return false;
    s.mode='fight';
    s.fight={hp:boss(s.level).hp,hearts:100,charge:0,shot:500,attack:3250,shield:0,stock:[...s.bag]};
    return true;
  }
  function nextAmmo(s) {
    const weak=boss(s.level).weak;
    if(s.bag[s.preferred]>0) return s.preferred;
    if(s.bag[weak]) return weak;
    return s.bag.findLastIndex(n=>n>0);
  }
  function lose(s) {
    s.bag=[...s.fight.stock];
    s.mode='lost';
  }
  function fire(s,burst) {
    const f=s.fight, id=nextAmmo(s), b=boss(s.level);
    if(id<0) {lose(s);return {type:'empty'};}
    s.bag[id]--;
    const damage=(recipes[id].power+(s.perk==='power'?3:0))*(id===b.weak?2:1)*(burst?4:1);
    f.hp=Math.max(0,f.hp-damage);
    if(burst){f.charge=0; f.shield=1;}
    else {f.charge=Math.min(3,f.charge+1);f.shot=1070;}
    if(f.hp===0){s.wins++;s.level++;s.mode='won';}
    return {type:burst?'burst':'throw',id,damage,weak:id===b.weak};
  }
  function special(s) {
    if(s.mode!=='fight'||s.fight.charge<3) return false;
    return fire(s,true);
  }
  function fightStep(s,ms) {
    const f=s.fight;
    f.attack-=ms;f.shot-=ms;
    if(s.auto&&f.charge===3&&f.shot<450) return special(s);
    if(f.attack<=0){
      const blocked=f.shield===1;
      f.shield=0;f.attack=3250;
      if(!blocked) f.hearts=Math.max(0,f.hearts-25);
      if(!f.hearts) lose(s);
      return {type:'hit',blocked};
    }
    if(f.shot<=0) return fire(s,false);
  }
  function continueShift(s,perk) {
    if(s.mode!=='won'||!['speed','batch','power'].includes(perk))return false;
    s.perk=perk;s.mode='work';s.fight=null;
    return true;
  }
  function step(s,ms) {
    if(s.mode==='fight') return fightStep(s,ms);
    if(s.mode==='work') {
      s.boost=Math.max(0,s.boost-ms);
      return prepare(s,ms*(s.perk==='speed'?1.4:1));
    }
  }
  function assist(s) {
    if(s.mode!=='work'||s.boost>0||s.help>=3)return false;
    s.help++;s.boost=450;
    return prepare(s,630) || {type:'help'};
  }
  function restore(raw) {
    const count=n=>Number.isSafeInteger(n)&&n>=0;
    const tray=a=>Array.isArray(a)&&a.length===recipes.length&&a.every(count);
    try {
      const s=JSON.parse(raw);
      if(!s||!count(s.level)||s.level<1||!count(s.wins)||!count(s.baked)||
        s.wins+s.baked+1!==s.level||s.wins!==chapter(s.level)||!tray(s.bag)||
        !['work','gate','fight','lost','won'].includes(s.mode)||
        typeof s.auto!=='boolean'||!Number.isInteger(s.preferred)||s.preferred< -1||s.preferred>=recipes.length||
        !['','batch','power','speed'].includes(s.perk)||!count(s.help)||s.help>3||
        !Number.isFinite(s.progress)||s.progress<0||!Number.isFinite(s.boost)||
        !staples.every(k=>count(s.pantry[k])))return fresh();
      if(['fight','gate','lost'].includes(s.mode)!==(s.level%10===0))return fresh();
      if(s.mode==='work') {
        const w=work(s);
        if(s.progress>=w.length)return fresh();
        const items=w.supply.slice(0,Math.floor(s.progress/450));
        if(!staples.every(k=>s.pantry[k]===items.filter(x=>x===k).length))return fresh();
      } else if(s.mode==='gate') {
        if(total(s.bag)<12)return fresh();
      } else {
        const f=s.fight;
        if(!f||!tray(f.stock)||total(f.stock)<12||!count(f.hp)||!count(f.hearts)||!count(f.charge)||
           ![0,1].includes(f.shield)||!Number.isFinite(f.shot)||!Number.isFinite(f.attack))return fresh();
        if(s.mode==='won'&&(s.level%10!==1||f.hp!==0))return fresh();
      }
      return s;
    } catch {return fresh();}
  }
  return {recipes,staples,fresh,total,chapter,order,work,bake,step,boss,begin,nextAmmo,special,continueShift,assist,restore};
})();
if(typeof module!=='undefined') module.exports=bakery;
