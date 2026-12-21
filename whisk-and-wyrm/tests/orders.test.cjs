const {test}=require('node:test');
const assert=require('node:assert/strict');
const game=require('../core/bakery.js');

test('an order has a real ingredient cost; only a finished bake earns pastries and a level',()=>{
  assert.equal(typeof game.fresh,'function','Need a bakery');
  const s=game.fresh(), job=game.order(s.level);
  assert.equal(s.level,1);
  assert.ok(job.needs.flour>0);
  assert.equal(game.bake(s),false,'no ingredients yet');
  assert.equal(s.level,1);
  for(const [id,n] of Object.entries(job.needs)) s.pantry[id]=n;
  assert.equal(game.bake(s),true);
  assert.equal(s.pantry.flour,0);
  assert.equal(s.bag[job.id],job.count);
  assert.equal(s.level,2);
});

test('the baker gathers, mixes, bakes and stocks nine orders without a movement key',()=>{
  assert.equal(typeof game.step,'function');
  const s=game.fresh();
  const phases=new Set();
  for(let i=0;i<1500 && s.level<10;i++){
    phases.add(game.work(s).phase);
    game.step(s,100);
  }
  assert.equal(s.level,10);
  assert.deepEqual([...phases],['Gather','Mix','Bake','Pack']);
  assert.ok(s.bag.every(n=>n>0));
  assert.ok(s.bag.reduce((a,b)=>a+b)>18);
  assert.equal(s.mode,'gate');
  assert.equal(game.bake(s),false);
  assert.equal(game.order(10),null);
  assert.equal(s.baked,9);
});
