import test from 'node:test';
import assert from 'node:assert/strict';
import * as feel from '../client/feel.js';
test('a harder impact yields more kick, but camera, hit-stop and bursts stay bounded',()=>{
 const light=feel.impact({type:'hit',power:.44}),heavy=feel.impact({type:'kill',power:1.8}), huge=feel.impact({type:'kill',power:40});
 assert(heavy.shake>light.shake && heavy.freeze>light.freeze && heavy.sparks>light.sparks);
 assert(huge.freeze<.095 && huge.shake<=.32 && huge.sparks<=28);
 assert.equal(feel.impact({type:'hurt',power:2},true).shake,0);
});
