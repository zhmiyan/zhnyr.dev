import test from 'node:test';
import assert from 'node:assert/strict';
import * as journal from '../client/journal.js';
const memory=()=>{ const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)} };
const stub=()=>({phase:'fight',wave:2,time:1,seed:23,score:45,kills:3,bestCombo:3,player:{x:0,z:0,form:'bud',hp:67,maxHp:90},shots:[],enemies:[],allies:[],events:[{type:'shot'}],drops:[],choices:[]});
test('a saved mob returns with the same HP, without replaying impacts',()=>{
 const store=memory();const book=journal.openBook(store); const s=stub();book.checkpoint(s);s.player.hp=2;
 const loaded=journal.openBook(store).resume();assert.equal(loaded.player.hp,67);assert.deepEqual(loaded.events,[]);
 loaded.player.hp=1;assert.equal(book.resume().player.hp,67);
});
test('crown and discoveries survive later losses; no phantom checkpoint',()=>{
 const store=memory(),b=journal.openBook(store), s=stub();b.checkpoint(s);s.player.form='thorn';b.checkpoint(s);
 s.player.form='crown';s.wave=6;s.phase='won';b.finish(s);assert.equal(b.resume(),null);
 b.finish({...stub(),phase:'lost',score:2}); const next=journal.openBook(store);
 assert.equal(next.data.wins,1);assert.equal(next.data.record,45);assert(next.data.seen.includes('thorn'));assert.equal(next.data.runs,2);
});
test('blocked storage stays playable and corrupt fields do not become a run',()=>{
 const b=journal.openBook(null);b.checkpoint(stub());assert.equal(b.resume().player.hp,67);assert.equal(b.local,false);
 const broken=journal.openBook({getItem:()=>'{"active":{"phase":"fight"},"seen":42}'});assert.equal(broken.resume(),null);
});
