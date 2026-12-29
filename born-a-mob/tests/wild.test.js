import test from 'node:test';
import assert from 'node:assert/strict';
import * as w from '../core/wild.js';
import * as land from '../core/country.js';
function walk(s,x,z,n){for(let i=0;i<n;i++)w.roam(s,{x,z},1/60)}
test('born in friendly territory, free to cross the old arena without starting a wave',()=>{
 const s=w.hatch();assert.equal(s.player.form,'bud');assert.equal(land.region(s.player),'Mirekin Hollow');
 assert.equal(w.near(s).id,'elder');walk(s,0,1,260);assert(s.player.z>25);assert.equal(s.player.hp,100);
 assert.equal(s.phase,'fight');assert.equal(s.land.visited.includes('Sundrop Fen'),true);
});

function reach(s,id){
 const b=land.byId[id];for(let i=0;i<1800;i++){
  if(land.distance(b,s.player)<.85)return;
  const x=b.x-s.player.x,z=b.z-s.player.z;
  w.roam(s,{x,z,slam:i%45===0},1/60);
 }assert.fail('unreachable: '+id);
}
test('cooking, a local market and the burrow are independent of a dungeon',()=>{
 const s=w.hatch(),act=(id,verb)=>w.act(s,id,verb);
 assert(!act('pot','soup').ok);assert(act('elder').ok);
 for(const id of ['b0','b1','pot','trade','den']){
  reach(s,id);const result=act(id,({pot:'soup',trade:'sell',den:'build'})[id]);assert(result.ok,JSON.stringify([id,result]));
  if(id.startsWith('b'))assert(!act(id).ok);
 }
 assert.equal(s.land.den,1);assert.equal(s.land.bag.soup,0);assert(s.land.xp.Cooking>0);assert.equal(w.mastery(1e8),100);
 const save=JSON.parse(JSON.stringify(s));walk(save,0,0,3000);assert(w.ready(save,land.byId.b0));assert(save.land.water<100);
});

test('patrol hunts in the field, rescue cancels the respawn and changes the player',()=>{
 const s=w.hatch();reach(s,'bell');
 for(let i=0;i<900&&s.enemies.some(a=>a.post==='bell');i++)w.roam(s,{slam:i%20===0},1/60);
 assert(s.kills>=2);assert.equal(w.act(s,'bell').ok,true);assert.equal(s.allies[0].kind,'bat');assert.equal(s.player.form,'ember');
 assert.equal(w.act(s,'bell').ok,false);assert(w.recall(s).ok);assert.equal(land.region(s.player),'Mirekin Hollow');
 walk(s,0,0,3700);assert(!s.enemies.some(a=>a.post==='bell'));assert(s.land.shells>0);
});

test('a real raid checkpoint and world survive each other, including a v0.1 journal',async()=>{
 const {openBook}=await import('../client/journal.js'),{createRun}=await import('../core/run.js');
 const db=new Map(),store={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
 const old=createRun({seed:39});store.setItem('born-a-mob:v1',JSON.stringify({active:old,wins:1}));
 const b=openBook(store);const s=w.hatch();reach(s,'b0');w.act(s,'b0');b.keep(s);
 assert.equal(b.resume().seed,39);assert.equal(b.data.wins,1);b.checkpoint(createRun({seed:21}));
 const other=openBook(store);assert.equal(other.wild().land.bag.berry,1);assert.equal(other.resume().seed,21);
 assert.equal(other.wild().player.x,s.player.x);assert.equal(other.wild().events.length,0);
});
test('travel, free the whole brood and wipe the bounty without any dungeon run',()=>{
 const s=w.hatch();for (const id of ['bell','cap','lumen','rook']){
  reach(s,id);for(let i=0;i<1300&&w.guards(s,id);i++)w.roam(s,{slam:i%20===0},1/60);
  assert(w.act(s,id).ok,id);assert(!w.act(s,id).ok,id);
 }
 assert(s.land.board);assert.equal(s.player.form,'crown');assert.equal(s.allies.length,3);
});

test('a dash cannot enter a mushroom house; marked trails can pass around it',()=>{
 const s=w.hatch();walk(s,-.58,-.81,35);
 for(let i=0;i<200;i++){
  const p=s.player;w.roam(s,{x:-3.2-p.x,z:-2.3-p.z,dash:i===4},1/60);
  assert(Math.hypot(p.x+3.2,p.z+2.3)>=2);
 }
 for(const id of ['den','lumen','b1','gate','trade','pot','bell','elder']){
  const o=land.byId[id];for(let i=0;i<1700&&land.distance(s.player,o)>1.37;i++)w.roam(s,{...land.steer(s.player,o,s.land.den),slam:i%35===0},1/60);
  assert(land.distance(s.player,o)<=1.37,id);
 }
});

test('a previously open v0.1 raid saving its checkpoint cannot erase the valley',async()=>{
 const {openBook}=await import('../client/journal.js');const db=new Map();
 const store={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
 const book=openBook(store),s=w.hatch();w.act(s,'elder');book.keep(s);
 store.setItem('born-a-mob:v1',JSON.stringify({wins:1,record:18031}));
 assert.equal(openBook(store).wild()?.land.met,true);assert.equal(openBook(store).data.record,18031);
});
