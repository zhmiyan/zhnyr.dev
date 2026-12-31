import test from 'node:test';
import assert from 'node:assert/strict';
import {hatch,roam,recall,act} from '../core/wild.js';
import {byId,distance,steer,plants} from '../core/country.js';
import * as q from '../core/wanted.js';
const step=(s,n,keys={})=>{for(let i=0;i<n;i++)roam(s,keys,1/60)};
function walk(s,o){for(let i=0;i<1800&&distance(s.player,o)>1.34;i++)step(s,1,steer(s.player,o,s.land.den));assert(distance(s.player,o)<=1.34,o.id)}
const start=(id='quill')=>{const s=hatch();walk(s,byId[id]);const r=q.ring(s,id);assert(r.ok,r.msg);return s};
test('hunting parties must be invited locally; the previous valley stays peaceful',()=>{
 const s=hatch();assert.equal(plants.length,73);assert(!q.ring(s,'quill').ok);
 walk(s,byId.prism);assert(!q.ring(s,'prism').ok);walk(s,byId.quill);step(s,150);
 assert.equal(s.enemies.filter(e=>e.contract).length,0);assert.equal(s.land.wanted.active,null);
 assert(!q.ring(s,'quill',true).ok);assert(q.ring(s,'quill').ok);assert(!q.ring(s,'quill').ok);
 assert.equal(s.enemies.filter(e=>e.captain).length,1);
 assert(recall(s).ok);assert(!s.land.wanted.active);assert.equal(s.enemies.length,0);
 assert.equal(s.land.nest.home.length,0);assert.equal(s.land.shells,0);
});

test('one cast buys one stationary double; the archer locks onto it, not the escaping player',()=>{
 const s=start(),w=s.land.wanted,boss=s.enemies.find(e=>e.captain);
 step(s,1,{decoy:true});assert.equal(s.land.mp,80);assert(w.decoy);
 const d={...w.decoy};step(s,44,{x:1,decoy:true});step(s,35);
 assert(s.land.mp>80&&s.land.mp<85);assert(boss.wind>0);assert.equal(boss.tx,d.x);assert.equal(boss.tz,d.z);
 assert(Math.abs(s.player.x-boss.tx)>3);assert.equal(boss.hp,boss.maxHp);
 step(s,104);assert(!w.decoy);assert.equal(w.active.seals.length,0);assert(w.cool>0);
});
test('standing still never collects a sealed contract; retreat removes every hostile contract shot',()=>{
 const s=start();step(s,170);const boss=s.enemies.find(e=>e.captain);assert.equal(boss.hp,boss.maxHp);
 step(s,180,{x:1});assert(!s.land.wanted.active);assert(s.enemies.every(e=>!e.contract));assert(!s.shots.some(b=>b.contract));
 assert.equal(s.land.wanted.last.won,false);assert.deepEqual(s.land.wanted.clears,{});
});
test('Slam opens the ward, a cleared ambush pays once, and its trophy can be untied',()=>{
 const s=start();const w=s.land.wanted;assert(!q.wear(s,'crest').ok);
 step(s,1,{slam:true});assert.equal(w.active.seals.length,0);
 for(let i=0;i<2100&&w.active;i++)step(s,1,{decoy:i%180===0,slam:i%45===0});
 assert(w.last?.won);const cash=s.land.shells;assert.equal(cash,8);assert(w.clears.quill>0);assert.equal(w.worn,'quill');
 assert(q.wear(s,'quill').ok);assert.equal(w.worn,null);assert(q.wear(s,'quill').ok);assert.equal(w.worn,'quill');
 step(s,100);assert.equal(s.land.shells,cash);
});

function beat(s,id,red=false){
 walk(s,byId[id]);assert(q.ring(s,id,red).ok,id);
 for(let i=0;i<3600&&s.land.wanted.active;i++){
  const w=s.land.wanted,goal=w.active.seals[0],p=s.player;
  const shift=goal&&distance(p,goal)>1.9?steer(p,goal,s.land.den):{};
  step(s,1,{...shift,slam:!shift.x&&i%15===0,decoy:i%40===0});
 }
 assert(s.land.wanted.last?.won,JSON.stringify({id,last:s.land.wanted.last,hp:s.player.hp}));
}
test('a fresh Sprout can finish all writs, rest between bells, replay Red Ink and resume a checkpoint',async()=>{
 const {openBook}=await import('../client/journal.js');const db=new Map(),store={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
 let s=hatch();const home=()=>{walk(s,byId.den);assert(act(s,'den','sleep').ok)};
 for(const {id} of q.warrants){beat(s,id);home()}
 const w=s.land.wanted;assert(q.famous(w));assert.equal(w.worn,'crest');assert.equal(q.bounty(w),1050);
 beat(s,'quill',true);assert(w.red.quill>0);assert.equal(w.last.pay,16);home();
 walk(s,byId.quill);assert(q.ring(s,'quill').ok);step(s,1,{decoy:true});openBook(store).keep(s);s=openBook(store).wild();
 assert(s.land.wanted.decoy);assert.equal(s.land.wanted.active.seals.length,1);step(s,180);assert.equal(s.land.wanted.active.seals.length,0);
 step(s,1200);assert(s.land.wanted.last.won);assert.equal(s.land.wanted.last.pay,3);
});
test('no cast or ambush can drag a little one into a fight',()=>{
 const s=hatch();step(s,1,{decoy:true});assert.equal(s.land.mp,100);assert(!s.land.wanted.decoy);
 walk(s,byId.quill);s.land.nest.lead={x:1,z:1,id:'pipkin'};assert(!q.ring(s,'quill').ok);
});

test('the physical decoy input is an edge and cannot stick after cancellation',async()=>{
 const {controller}=await import('../client/pad.js');const pad=controller();pad.drag(5,42,0);pad.press('decoy');
 const key=pad.sample();assert(key.decoy&&key.x===1);assert(!pad.sample().decoy);pad.press('decoy');pad.reset();assert(!pad.sample().decoy);
});
test('the field shows a bell, disappearing seals, the decoy and the equipped prize on the same terrain',async()=>{
 const {Scene}=await import('three'),{valley}=await import('../client/wild/valley.js');
 const root=new Scene(),v=valley(root),s=hatch(),obj=id=>root.getObjectByName(id);walk(s,byId.quill);v.update(s);
 assert(obj('Bell quill')?.visible);assert(q.ring(s,'quill').ok);v.update(s);
 assert(!obj('Bell quill').visible);assert(obj('Gold seal 0')?.visible);
 step(s,1,{decoy:true});v.update(s);assert(obj('Jelly double').visible);
 step(s,160);v.update(s);assert(!obj('Jelly double').visible&&!obj('Gold seal 0').visible);
 step(s,1200);v.update(s);assert.equal(s.land.wanted.worn,'quill');assert(obj('Badge quill').visible);
});

test('a ringing bell clears the sightline and restores its grove after retreat',async()=>{
 const {Scene}=await import('three'),{valley}=await import('../client/wild/valley.js');
 const s=start(),scene=new Scene(),v=valley(scene),p=byId.quill,cam={x:p.x,z:p.z-7};
 const nearTrees=()=>{const visible=[];scene.traverse(obj=>{if(obj.name.startsWith('Grove ')&&distance(p,obj.userData)<10&&obj.visible)visible.push(obj.name)});return visible};
 v.update(s,cam);assert.deepEqual(nearTrees(),[]);q.quitHunt(s,'Retired');v.update(s,cam);assert(nearTrees().length>0);
});
test('Red Ink times out without granting gear, money or a clear after the deadline',()=>{
 const s=hatch();for(const o of q.warrants){beat(s,o.id);walk(s,byId.den);act(s,'den','sleep')}
 walk(s,byId.quill);const before=s.land.shells;assert(q.ring(s,'quill',true).ok);
 s.land.wanted.active.elapsed=45-1/60;step(s,1);assert(!s.land.wanted.active);assert(!s.land.wanted.red.quill);
 assert.equal(s.land.wanted.last.reason,'The writ expired');assert.equal(s.land.shells,before);
});
