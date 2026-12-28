const {test}=require('node:test');
const assert=require('node:assert/strict');
const game=require('../core/bakery');

test('a depleted late-stage bag cannot wedge the shift; raid materials must already be spent',()=>{
  const s=game.fresh();game.advance(s,60000);
  assert.equal(s.level,9);
  const depleted=structuredClone(s);depleted.bag.fill(0);
  assert.deepEqual(game.restore(JSON.stringify(depleted)),game.fresh());
  game.advance(s,10000);assert.equal(s.mode,'fight');
  assert.deepEqual(game.restore(JSON.stringify(s)),s);
  s.pantry.flour++;
  assert.deepEqual(game.restore(JSON.stringify(s)),game.fresh());
});
