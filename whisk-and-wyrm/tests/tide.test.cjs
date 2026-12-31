const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../core/bakery'),t=g.tide;
const copy=s=>g.decode(JSON.stringify(s));
function reach(s,check,cap=180000){
  for(let j=0;j<cap;j+=50){if(check(s))return;g.step(s,50);}
  assert.fail(`Stuck at ${s.role} ${s.level} ${s.mode}`);
}

test('one rescue on the first paid order and every third one after; not on retries',()=>{
  const s=g.fresh('coder');assert.ok(s.tide,'missing cove');
  assert.equal(g.bake(s),false);assert.equal(g.total(s.tide.seen),0);
  for(let i=1;i<=9;i++){
    reach(s,x=>x.baked===i);assert.equal(g.total(s.tide.seen),Math.ceil(i/3));
    assert.deepEqual(copy(s),s);
  }
  assert.deepEqual(s.tide.recent,[2,1,0]);assert.equal(s.parcels,1);
  assert.equal(g.total(s.rail.rides),3);assert.equal(g.total(s.friends),9);
  reach(s,x=>x.mode==='fight');const before=structuredClone(s.tide);
  s.fight.hearts=1;s.fight.attack=1;s.fight.shield=0;g.advance(s,50);
  assert.equal(s.mode,'lost');g.advance(s,3600);assert.equal(s.mode,'fight');assert.deepEqual(s.tide,before);
});

test('the boat follows a chosen open water and finds all three guardians without clicks',()=>{
  const v=g.fresh();assert.equal(typeof t.choose,'function');
  assert.ok(!t.choose(v,'route',1));assert.ok(!t.choose(v,'route',-2));
  reach(v,x=>x.wins===1&&x.mode==='work');assert.ok(t.choose(v,'route',1));
  assert.equal(t.next(v).zone,1);assert.equal(v.tide.water,0);
  reach(v,x=>x.wins===3);assert.equal(v.tide.seen.slice(6,12).reduce((a,b)=>a+b),6);
  assert.ok(!t.choose(v,'route',2));assert.ok(t.choose(v,'route',-1));
  for(const role of g.roles){
    const s=g.fresh(role);reach(s,x=>x.wins===6,750000);
    assert.ok(!s.tide.seen.slice(12).some(Boolean));
    reach(s,x=>x.star.clears===1,2000000);assert.equal(t.known(s),17);assert.equal(s.tide.seen[17],0);
    reach(s,x=>x.tide.seen[17]===3,1200000);
    assert.ok(s.tide.seen.every(n=>n>=3));assert.equal(s.tide.guard,5);
    assert.equal(g.total(s.tide.seen),Math.ceil(s.baked/3));assert.deepEqual(copy(s),s);
  }
});

test('survivors fill a live school; pins and swapped treasures survive a reload',()=>{
  const s=g.fresh('wood');assert.equal(typeof t.arrange,'function');
  assert.ok(!t.pin(s,0)&&!t.arrange(s,0,0));assert.ok(!t.choose(s,'water',2));
  reach(s,x=>x.baked===1);assert.deepEqual(t.school(s),[0]);assert.deepEqual(s.tide.bed,[0,-1,-1]);
  assert.ok(t.pin(s,0));assert.ok(t.arrange(s,0,-1));
  reach(s,x=>t.known(x)>=12,1500000);assert.equal(s.tide.bed[0],-1);
  assert.ok(t.arrange(s,1,0));assert.ok(t.arrange(s,2,7));assert.ok(t.arrange(s,1,7));
  assert.deepEqual(s.tide.bed,[-1,7,0]);assert.ok(!t.arrange(s,0,11));
  assert.ok(!t.arrange(s,1.5,5));assert.ok(!t.pin(s,'3'));assert.ok(!t.pin(s,17));
  assert.ok(t.choose(s,'water',1));for(let i=1;i<8;i++)assert.ok(t.pin(s,i));
  assert.equal(t.pin(s,8),false);assert.deepEqual(t.school(s),[0,1,2,3,4,5,6,7]);
  assert.ok(t.pin(s,1));assert.equal(t.school(s).length,8);assert.equal(t.school(s)[0],0);
  assert.deepEqual(copy(s),s);assert.ok(t.restoreBed(s));assert.deepEqual(s.tide.bed,[0,1,2]);
});

test('three guardian calls on real final rushes; no double call on reload or extra stock spent',()=>{
  const a=g.fresh('baker');assert.ok(!t.choose(a,'guard',5));
  reach(a,x=>t.known(x)===18&&x.mode==='work',2400000);
  assert.ok(!t.choose(a,'guard',1));assert.ok(!t.choose(a,'guard','17'));
  const ids=[5,11,17],saves=ids.map(id=>{
    const s=copy(a);assert.ok(t.choose(s,'guard',id),'can choose an earned guardian');return s;
  });
  for(let i=0;i<6000;i++){
    const events=saves.map(s=>g.step(s,50));
    if(events[0]?.guardian>=0){
      assert.deepEqual(events.map(e=>e.guardian),ids);
      const [shell,ray,whale]=saves;assert.equal(shell.fight.phase,3);
      assert.deepEqual(shell.bag,ray.bag);assert.deepEqual(ray.bag,whale.bag);
      assert.equal(shell.fight.hearts,Math.min(g.bonuses(shell).health,whale.fight.hearts+20));
      assert.equal(ray.fight.shield,1);assert.equal(whale.fight.attack,shell.fight.attack+1600);
      assert.equal(whale.fight.hp,Math.max(0,shell.fight.hp-32));
      assert.ok(!t.choose(ray,'guard',17));const after=copy(whale);assert.deepEqual(whale,after);
      for(let k=0;k<800&&after.mode==='fight';k++)assert.ok(!(g.step(after,50)?.guardian>=0));
      assert.equal(after.mode,'won');return;
    }
  }
  assert.fail('No guardian crossed the arena');
});

test('a real 1.2.0 in-flight save carries all prior systems into a fresh cove, not free catches',()=>{
  const old=require('./v7-hollow.json'),raw=JSON.stringify(old),keys=['v7:coder','v8:coder'].map(x=>'whisk-and-wyrm:'+x);
  const map=new Map([[keys[0],raw],['whisk-and-wyrm:v7:selected','coder']]);
  const slots=require('../client/slots')(g,()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}));
  const s=slots.load(slots.preference('selected'));assert.equal(s.revision,8);
  assert.deepEqual(s,{...old,revision:8,tide:t.init(old.baked)});
  reach(s,x=>x.baked>old.baked);assert.equal(g.total(s.tide.seen),1);
  assert.ok(slots.save(s));assert.equal(map.get(keys[0]),raw);assert.deepEqual(g.decode(map.get(keys[1])),s);
  const bad=JSON.stringify({...s,tide:{...s.tide,pins:[0,0]}});map.set(keys[1],bad);
  const session=slots.load('coder');assert.ok(slots.warning(session));slots.save(session);assert.equal(map.get(keys[1]),bad);
});

test('reject invented species, access, treasure and rescue totals',()=>{
  const s=g.fresh();g.advance(s,10000);assert.deepEqual(copy(s),s);
  for(const edit of [{seen:[1]},{seen:s.tide.seen.map(()=>2)},{start:1},{pins:[1]},{pins:[0,0]},
    {route:2},{water:'0'},{guard:5},{guard:0},{custom:1},{bed:[11,-1,-1]},{bed:[0,0,0]},
    {recent:[]},{recent:[1]},{recent:[-1]}]){
    assert.equal(copy({...s,tide:{...s.tide,...edit}}),null,JSON.stringify(edit));
  }
});
