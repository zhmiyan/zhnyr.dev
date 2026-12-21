const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../core/bakery.js');

test('three assists add one pastry, never mint an order before the ingredients',()=>{
  const s=g.fresh();const amount=g.order(1).count;
  assert.equal(typeof g.assist,'function');
  for(let i=0;i<3;i++){
    g.assist(s);assert.ok(s.boost>0);assert.equal(g.assist(s),false);
    for(let j=0;j<6;j++)g.step(s,100);
  }
  assert.equal(s.help,3);
  for(let j=0;j<90&&s.level===1;j++)g.step(s,100);
  assert.equal(s.level,2); assert.equal(g.total(s.bag),amount+1);
});
test('resume work, fight or victory from a validated local save; no timer gold while away',()=>{
  const s=g.fresh();
  function roundtrip(){const copy=g.restore(JSON.stringify(s));assert.deepEqual(copy,s);}
  assert.equal(typeof g.restore,'function');
  assert.deepEqual(g.restore('{invalid'),g.fresh());
  assert.deepEqual(g.restore('{"level":-4}'),g.fresh());
  g.step(s,640);roundtrip();
  for(let i=0;i<1500&&s.mode==='work';i++)g.step(s,100);
  roundtrip(); g.begin(s);g.step(s,540);roundtrip();
  for(let i=0;i<500&&s.mode==='fight';i++)g.step(s,100);
  assert.equal(s.mode,'won');roundtrip();
});
