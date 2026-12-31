const {test} = require('node:test');
const assert = require('node:assert/strict');
const g = require('../core/bakery.js');

test('each night has its own visible second-phase threat, and even a bad loadout never stalls',()=>{
  const s=g.fresh('dresser'), mechanics=new Set();
  s.preferred=0;
  for(let tick=0;tick<36000 && s.wins<12;tick++){
    const e=g.step(s,50);
    if(e?.type==='hit'&&e.trait)mechanics.add(e.trait);
  }
  assert.equal(mechanics.size,12);
  assert.equal(s.wins,12);
});

test('the first victory hatches a little ally; only a defeated boss can be brought along',()=>{
  const s=g.fresh();
  assert.equal(s.ally,-1);assert.equal(g.befriend(s,0),false);
  until(s,'won');assert.equal(s.ally,0);
  assert.ok(g.bonuses(s).health>100);
  assert.equal(g.befriend(s,1),false);
  until(s,'work');until(s,'won');
  const previous=g.bonuses(s).damage;
  assert.ok(g.befriend(s,1));assert.ok(g.bonuses(s).damage>previous);
  assert.deepEqual(g.restore(JSON.stringify(s)),s);
  assert.equal(g.befriend(s,1.5),false);
  assert.equal(g.befriend(s,6),false);
});

test('elapsed time is independent of frame splits including 2x, a retry and a hidden shop',()=>{
  assert.equal(typeof g.advance,'function');
  const a=g.fresh(), b=g.fresh();
  g.advance(a,-500);assert.deepEqual(a,b);
  for(let i=0;i<5000;i++)g.advance(a,89,2);
  g.advance(b,445000,2);
  assert.deepEqual(a,b);assert.ok(a.wins>=8);
  const weak=g.fresh('dresser');until(weak,'fight');
  const bag=[...weak.bag];weak.fight.hearts=1;weak.fight.attack=1;
  g.advance(weak,50);assert.equal(weak.mode,'lost');assert.deepEqual(weak.bag,bag);
  g.advance(weak,3600);assert.equal(weak.fight.rally,1);
  g.advance(weak,60000);assert.ok(weak.wins>=1);
  assert.deepEqual(g.restore(JSON.stringify(weak)),weak);
});

test('upgrade actual unversioned saves from all five scenes just once, keeping the tray and fight',()=>{
  for(const old of require('./legacy.json')){
    const s=g.restore(JSON.stringify(old));
    assert.equal(s.revision,8);
    for(const key of ['level','mode','baked','wins','progress','preferred','perk','bag','pantry'])assert.deepEqual(s[key],old[key]);
    if(old.fight)assert.equal(s.fight.hp,old.fight.hp);
    assert.equal(s.auto,true);
    assert.equal(g.total(s.friends),s.baked);
    assert.deepEqual(g.restore(JSON.stringify(s)),s);
    for(let t=0;t<240000;t+=50)g.step(s,50);
    assert.ok(s.level>old.level && s.wins>old.wins);
    assert.deepEqual(g.restore(JSON.stringify(s)),s);
    for(const broken of [{role:'not a class'},{toolXp:-3},{friends:[]},{revision:9},{wait:1e16}]){
      assert.deepEqual(g.restore(JSON.stringify({...s,...broken})),g.fresh());
    }
  }
});

test('live raid: reinforcements absorb real stock, a final rush, class bursts and earned bonuses',()=>{
  for(const role of ['baker','dresser']) {
    const s=g.fresh(role);
    until(s,'fight');
    const events=[], stock=g.total(s.bag);
    let elapsed=0,echo=false,rush=false;
    for(;elapsed<60000&&s.mode==='fight';elapsed+=50){
      const e=g.step(s,50);
      if(s.fight.echo>0)echo=true;
      if(s.fight.phase===3)rush=true;
      if(e)events.push(e);
    }
    assert.ok(echo&&rush,'A summoned echo and a final rush should both be visible');
    assert.ok(elapsed>=12000,'avoid the old seven-second win');
    assert.equal(s.mode,'won');
    assert.ok(events.some(e=>e.target==='echo'));
    assert.ok(events.some(e=>e.type==='burst'&&e.skill===g.craft(s).burst));
    assert.ok(events.some(e=>e.type==='hit' && !e.blocked));
    assert.equal(stock-g.total(s.bag),events.filter(e=>e.damage>0&&e.id!==undefined).length);
    assert.ok(g.bonuses(s).damage>g.bonuses(g.fresh(role)).damage);
    assert.ok(g.bonuses(s).speed>1);
    assert.ok(g.bonuses(s).armor>0);
  }
});

function until(s, mode, budget = 120000) {
  for (let i=0; i<budget && s.mode!==mode; i+=50) g.step(s,50);
  assert.equal(s.mode,mode,`Stage ${s.level}: ${s.mode} instead of ${mode}`);
}

test('start once: all six village bosses, intermissions and a new morning without a tap', () => {
  const s=g.fresh();
  for(let i=0;i<6;i++){
    until(s,'gate');
    assert.equal(s.level,(i+1)*10);
    until(s,'fight',6000);
    until(s,'won');
    until(s,'work',7000);
    assert.equal(s.wins,i+1);
    assert.ok(s.perk);
  }
});

test('Pippa and Mina each train through work; their catalogs and gear are distinct',()=>{
  for (const role of ['baker','dresser']) {
    const s=g.fresh(role);
    assert.equal(s.role,role);
    const days=[];
    while(s.mode==='work'){
      const job=g.work(s).job;
      days.push(job);
      assert.ok(s.pantry[role==='baker'?'flour':'cotton']>=0);
      assert.equal(g.bake(s),false);
      const xp=s.xp,tool=s.toolXp;
      for(let i=0;i<300&&g.work(s)?.job.id===job.id;i++)g.step(s,50);
      assert.ok(s.xp>xp && s.toolXp>tool);
    }
    assert.equal(days[0].name,role==='baker'?'Butter roll':'Sun bow');
    assert.equal(new Set(days.map(x=>x.visit.title)).size,9);
    assert.equal(g.total(s.friends),9);
    assert.ok(g.rank(s.xp).level>1 && g.rank(s.toolXp).level>1);
    assert.deepEqual(g.restore(JSON.stringify(s)),s);
    assert.equal(s.coatXp,0);
    until(s,'won'); assert.ok(s.coatXp>0);
    until(s,'work');assert.equal(g.total(s.bag),0);
    assert.equal(g.total(s.friends),9);
    assert.equal(g.restore(JSON.stringify(s)).role,role);
  }
});