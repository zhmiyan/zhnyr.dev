import test from 'node:test';
import assert from 'node:assert/strict';
import * as fx from '../client/ink.js';
import * as post from '../client/lens.js';
test('an approaching off-screen hunter is marked without clamping on-screen enemies',()=>{
 const p=fx.edge({x:500,y:-150},360,560);assert(p.x<350&&p.x>180&&p.y>63);
 assert.equal(fx.edge({x:202,y:412},360,560),null);
});
test('only moving cameras add speed-dependent blur, never in steady mode',()=>{
 const l=post.lens();l.setSpeed(.8,false);assert(l.amount()>0);const f=l.amount();l.setSpeed(1,false);assert(l.amount()>f);
 l.setSpeed(1,true);assert.equal(l.amount(),0);l.dispose();
});
