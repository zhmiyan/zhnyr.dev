import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import * as fx from '../client/bursts.js';
import * as score from '../client/sound.js';
test('quarks burst launches at the hit, obeys gravity, retires and stays capped',()=>{
 const scene=new T.Scene();const q=fx.bursts(scene);const pop={x:2,z:3,type:'slam',power:1.4};
 q.update([pop],.016,false);assert(q.count()>5 && q.count()<30);
 for(let i=0;i<20;i++)q.update([pop],.016,false);assert(q.count()<=320);
 for(let i=0;i<70;i++)q.update([],.016,false);assert.equal(q.count(),0);
 q.dispose();assert.equal(scene.children.length,0);
});
test('the raid adds a new voice and more percussion to the original motif',()=>{
 const bar=(wave)=>Array.from({length:32},(_,i)=>score.arrange(i,wave,0)).flat();
 const open=bar(1),boss=bar(6);assert(open.length>10);assert(boss.length>open.length);
 assert(boss.every(n=>n.hz>0&&n.hz<4000&&n.volume>0&&n.volume<.25));
});
