const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../core/bakery');
const reload=s=>g.decode(JSON.stringify(s));
function reach(s,when,max=210000){
  for(let t=0;t<max;t+=50){if(when(s))return;g.step(s,50);}
  assert.fail(`stuck at stage ${s.level} in ${s.mode}`);
}

test('only fulfilled rail orders stamp a passenger card; no rewards for selecting or failing to bake',()=>{
  const s=g.fresh();assert.ok(s.rail,'fresh shop needs a rail ledger');
  assert.equal(g.rail.rider(s),null);
  for(let n=0;n<3;n++){
    reach(s,p=>p.level===2+3*n);
    const visitor=g.rail.rider(s);assert.equal(visitor.line,n);
    assert.equal(g.bake(s),false);assert.equal(g.total(s.rail.rides),n);
    const before=s.level;reach(s,x=>x.level>before);
    assert.equal(s.rail.rides[visitor.id],1);assert.equal(s.rail.first[visitor.id],before);
    assert.equal(g.total(s.rail.rides),n+1);assert.equal(g.rail.rider(s),null);
  }
  reach(s,p=>p.mode==='won');assert.equal(g.total(s.rail.rides),3);
  assert.equal(g.total(s.friends),9);assert.equal(s.parcels,1);
});

test('one seat request survives other lines and cannot replace a passenger mid-order',()=>{
  const s=g.fresh('coder'),r=g.rail;
  assert.equal(typeof r.reserve,'function');
  assert.ok(!r.reserve(s,15)&&!r.reserve(s,2.5)&&!r.reserve(s,12));
  assert.ok(r.reserve(s,6));assert.equal(s.booking,-1);
  reach(s,x=>x.level===2);assert.equal(r.rider(s).id,0);assert.ok(!r.reserve(s,1));
  reach(s,x=>x.level===5);assert.equal(r.rider(s).id,6);
  assert.ok(!r.reserve(s,-1)&&!r.reserve(s,10));assert.equal(s.rail.seat,6);
  reach(s,x=>x.level===6);assert.equal(s.rail.seat,-1);assert.equal(s.rail.rides[6],1);
  assert.equal(r.next(s,1),4);assert.ok(r.reserve(s,10));assert.ok(r.reserve(s,-1));
  reach(s,x=>x.wins===4,500000);assert.deepEqual(s.rail.rides.slice(0,12),Array(12).fill(1));
  reach(s,x=>x.wins===12,1000000);assert.equal(s.rail.rides.slice(0,12).every(n=>n===3),true);
});

test('the first dawn after each festival carries the Aurora special, even with a booked ferry',()=>{
  for(const role of g.roles){
    const s=g.fresh(role);
    reach(s,x=>x.star.active&&x.mode==='work',3100000);
    const n=g.total(s.rail.rides);
    reach(s,x=>x.mode==='won');assert.equal(g.total(s.rail.rides),n);
    assert.equal(s.star.clears,1);assert.ok(g.book(s,2));
    reach(s,x=>x.mode==='work');assert.equal(s.rail.aurora,true);assert.equal(g.port(s),g.ports[2]);
    reach(s,x=>x.mode==='gate');assert.deepEqual(s.rail.rides.slice(12),[1,1,1]);
    assert.equal(g.total(s.rail.rides),n+3);
    reach(s,x=>x.mode==='work');assert.equal(s.rail.aurora,false);
    reach(s,x=>x.star.clears===3&&x.rail.aurora&&x.mode==='gate',1500000);
    assert.ok(s.rail.rides.every(t=>t>=3));
  }
});

test('fill a line to pick a conductor; the first surviving real hit calls them once per attempt',()=>{
  const base=g.fresh('wood'),r=g.rail;
  assert.equal(typeof r.conduct,'function');assert.ok(!r.conduct(base,0));
  reach(base,s=>s.wins===3&&s.mode==='gate',450000);
  assert.equal(base.rail.lead,0);assert.ok(!r.conduct(base,13));
  for(const id of [0,6,11]){
    const s=structuredClone(base);assert.ok(r.conduct(s,id));assert.ok(g.begin(s));
    assert.ok(!r.conduct(s,1));const f=s.fight;
    f.attack=1;f.shield=1;assert.equal(g.step(s,50).whistle,null);
    const hp=f.hearts;f.attack=1;const hit=g.step(s,50);
    assert.equal(hit.whistle.id,id);assert.equal(f.hearts,hp-hit.damage+(id===0?14:0));
    assert.equal(f.shield,Number(id===6));assert.equal(f.attack,g.boss(s).delay+(id===11?1750:0));
    const clone=reload(s);assert.deepEqual(clone,s);clone.fight.shield=0;clone.fight.attack=1;
    assert.equal(g.step(clone,50).whistle,null);
    const visits=[...s.rail.rides];f.hearts=1;f.shield=0;f.attack=1;g.step(s,50);assert.equal(s.mode,'lost');
    assert.ok(g.begin(s));assert.equal(s.fight.called,false);assert.deepEqual(s.rail.rides,visits);
  }
  reach(base,s=>s.star.clears===3&&s.mode==='gate'&&s.rail.aurora,3500000);
  assert.ok(r.conduct(base,13));assert.ok(g.begin(base));
  base.fight.hearts=88;base.fight.shield=0;base.fight.attack=1;const e=g.step(base,50);
  assert.equal(e.whistle.id,13);assert.equal(e.whistle.heal,22);assert.equal(base.fight.shield,1);
});

test('an earned v5 drone battle imports into an empty v6 slot, preserving the old bytes and granting no phantom cards',()=>{
  const old=require('./v5-raid.json'),slots=require('../client/slots.js');
  const raw=JSON.stringify(old),k='whisk-and-wyrm:',data=new Map([[k+'v5:coder',raw],[k+'v5:selected','coder']]);
  const disk={getItem:n=>data.get(n)??null,setItem:(n,v)=>data.set(n,v)};
  const store=slots(g,()=>disk),s=store.load(store.preference('selected'));
  assert.equal(s.revision,6);assert.equal(s.rail.start,s.baked);assert.equal(g.total(s.rail.rides),0);
  assert.deepEqual(s.fight,{...old.fight,called:false});
  for(const prop of ['role','bag','receipts','star','construction','marks','level','xp','route','stamps'])assert.deepEqual(s[prop],old[prop]);
  g.advance(s,120000);assert.ok(store.save(s));assert.ok(g.total(s.rail.rides)>0);
  assert.equal(data.get(k+'v5:coder'),raw);assert.deepEqual(g.decode(data.get(k+'v6:coder')),s);
  const foreign=JSON.stringify({...s,revision:7});data.set(k+'v6:coder',foreign);
  const bad=store.load('coder');assert.ok(store.warning(bad));store.save(bad);assert.equal(data.get(k+'v6:coder'),foreign);
});

test('reject counterfeit tickets, missing seats and impossible conductors without resetting another slot',()=>{
  const s=g.fresh();g.advance(s,15000);assert.equal(s.rail.rides[0],1);
  for(const bad of [{rides:[1]},{rides:s.rail.rides.map(()=>7)},{start:s.baked},{seat:1.1},{seat:12},{lead:2},
                    {first:s.rail.first.map(()=>5)},{aurora:true},{rides:[]},{lead:'1'}]){
    assert.equal(reload({...s,rail:{...s.rail,...bad}}),null,JSON.stringify(bad));
  }
  assert.deepEqual(reload(s),s);
});
