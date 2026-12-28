const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../core/bakery');

test('the next morning applies leftovers once, respects a focus, keeps outfit XP, and records an exact receipt',()=>{
  const s=g.fresh();assert.equal(g.focus(s,5),true);
  assert.equal(g.focus(s,6),false);
  until(s,p=>p.mode==='won');const n=g.total(s.bag),before=s.coatXp;
  assert.ok(n>0);assert.equal(s.goods,0);
  const copy=g.restore(JSON.stringify(s));assert.ok(g.continueShift(copy,'speed'));
  assert.equal(copy.goods,n);assert.equal(copy.construction[5],n);
  assert.equal(copy.coatXp,before+n);assert.equal(copy.receipts.length,1);
  const r=copy.receipts[0];assert.equal(r.boss,0);assert.equal(r.goods,n);
  assert.deepEqual([r.xp,r.tool,r.coat],[copy.xp,copy.toolXp,copy.coatXp]);
  assert.equal(g.continueShift(copy,'speed'),false);
  assert.deepEqual(g.restore(JSON.stringify(copy)),copy);
  assert.equal(g.restore(JSON.stringify({...copy,goods:-1})).level,1);
});

test('all three shops can finish a village unattended, bonuses are applied and the ledger stays bounded',()=>{
  for(const role of g.roles){
    const s=g.fresh(role);g.advance(s,3600000);
    assert.equal(g.settled(s),6);assert.equal(s.focus,-1);assert.equal(s.receipts.length,5);
    assert.equal(g.focus(s,1),false);
    assert.deepEqual(s.construction,g.projects.map(p=>p.cost));
    assert.equal(s.receipts[0].night,s.wins-Number(s.mode==='won'));
    const base=structuredClone(s);base.construction.fill(0);
    for(const field of ['health','armor','speed','damage'])assert.ok(g.bonuses(s)[field]>g.bonuses(base)[field]);
    assert.deepEqual(g.restore(JSON.stringify(s)),s);
  }
});

function until(s,check,limit=160000){
  for(let i=0;i<limit&&!check(s);i+=50)g.step(s,50);
  assert.ok(check(s),`stuck at ${s.level} ${s.mode}`);
}

test('Rowan pays wood recipes and the clockwork owl hits through a shielded echo on burst',()=>{
  const s=g.fresh('wood');
  assert.equal(g.craft(s).job,'Woodmaker');
  assert.equal(g.craft(s).goods.length,8);
  assert.ok(Object.hasOwn(s.pantry,'timber'));assert.equal(g.bake(s),false);
  until(s,p=>p.mode==='fight');assert.equal(s.pantry.timber,0);
  assert.ok(s.bag.every(n=>n>0));let owl=false;
  while(s.mode==='fight'){
    const hp=s.fight.hp,stock=g.total(s.bag),e=g.step(s,50);
    if(e?.type==='burst'){
      assert.equal(e.skill,'Owl strike');assert.equal(e.owl,12);
      assert.equal(g.total(s.bag),stock-1);
      assert.equal(s.fight.hp,Math.max(0,hp-12-(e.target==='hp'?e.damage:0)));owl=true;
    }
  }
  assert.ok(owl);assert.equal(s.mode,'won');assert.deepEqual(g.restore(JSON.stringify(s)),s);
  g.advance(s,1500000);assert.ok(s.stamps.every(n=>n>=1));
});