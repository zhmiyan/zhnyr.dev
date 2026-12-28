const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../core/bakery.js');
function bakeToGate(s) {
  for(let i=0;i<2500&&s.mode==='work';i++)g.step(s,75);
  assert.equal(s.mode,'gate');
}

test('ten levels per boss; attacks spend the actual chosen pastry and cannot start empty',()=>{
  assert.equal(typeof g.begin,'function');
  const s=g.fresh();assert.equal(g.begin(s),false);
  bakeToGate(s);assert.equal(s.level,10);
  const empty=structuredClone(s);empty.bag.fill(0);assert.equal(g.begin(empty),false);
  const id=g.boss(s.level).weak;
  s.preferred=id;
  const before=s.bag[id];assert.ok(before>0);assert.ok(g.begin(s));
  let e;
  for(let i=0;i<20&&!e;i++)e=g.step(s,100);
  assert.equal(e.type,'throw');assert.equal(e.id,id);assert.equal(s.bag[id],before-1);
  assert.ok(e.damage>=2*g.recipes[id].power);
});

test('six village bosses and the first two ferry bosses can be beaten in auto, with a working order after each fight',()=>{
  const s=g.fresh();const seen=new Set();
  for(let tier=1;tier<=8;tier++){
    bakeToGate(s);assert.equal(s.level,tier*10);
    seen.add(g.boss(s).name);assert.ok(g.begin(s));
    for(let i=0;i<800&&s.mode==='fight';i++)g.step(s,100);
    assert.equal(s.mode,'won');assert.equal(s.level,tier*10+1);assert.equal(s.wins,tier);
    assert.equal(g.continueShift(s,'speed'),true);assert.equal(s.mode,'work');
  }
  assert.equal(seen.size,8);
});

test('manual loss restores the starting tray for a fair retry; charged burst uses a real pastry',()=>{
  const s=g.fresh();bakeToGate(s);s.auto=false;
  const stock=[...s.bag];g.begin(s);
  assert.equal(g.special(s),false);
  for(let i=0;i<800&&s.mode==='fight';i++)g.step(s,100);
  assert.equal(s.mode,'lost');assert.equal(s.level,10);assert.deepEqual(s.bag,stock);
  assert.equal(g.begin(s),true);
  for(let i=0;i<100&&s.fight.charge<3;i++)g.step(s,100);
  let n=g.total(s.bag);assert.equal(g.special(s).type,'burst');
  assert.equal(g.total(s.bag),n-1);assert.equal(s.fight.charge,0);
});