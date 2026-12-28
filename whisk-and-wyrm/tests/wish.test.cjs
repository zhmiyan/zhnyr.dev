const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../core/bakery');
const reload=s=>g.decode(JSON.stringify(s));
function until(s,predicate,limit=200000){
  for(let t=0;t<limit;t+=50){if(predicate(s))return;g.step(s,50);}
  assert.fail(`Stuck at ${s.role} ${s.level} ${s.mode}`);
}

test('Lumi compiles real gadget orders; a burst deploys a drone for the next two throws',()=>{
  const s=g.fresh('coder');assert.equal(g.craft(s).job,'Coder');
  assert.equal(g.bake(s),false);assert.equal(g.craft(s).goods.length,8);
  assert.deepEqual(g.work(s).job.needs,{wire:2,cell:1});
  const phases=new Set();
  while(s.mode==='work'){phases.add(g.work(s).phase);g.step(s,50);}
  assert.deepEqual([...phases],['Gather','Code','Compile','Deploy']);
  assert.ok(s.bag.every(n=>n>0));assert.ok(Object.values(s.pantry).every(n=>!n));
  until(s,p=>p.mode==='fight');
  until(s,p=>p.fight.drone===2);
  assert.deepEqual(reload(s),s);
  for(const expected of [1,0,0]){
    const n=g.total(s.bag),hp=s.fight.hp,echo=s.fight.echo,charges=s.fight.drone;
    let e;for(let t=0;t<60&&e?.type!=='throw';t++)e=g.step(s,50);
    assert.equal(e.type,'throw');assert.equal(s.fight.drone,expected);
    assert.equal(g.total(s.bag),n-1);assert.equal(e.pulse,charges?9:0);
    assert.equal(s.fight.hp,Math.max(0,hp-e.pulse-(echo?0:e.damage)));
  }
});

test('the guest artisan intervenes once per raid, earns bonds on victory only and never lends stock',()=>{
  const s=g.fresh('coder');assert.equal(typeof g.partner,'function');
  assert.equal(g.partner(s),null);assert.equal(g.invite(s,'coder'),false);
  assert.equal(g.invite(s,'baker'),true);
  until(s,x=>x.wins===1&&x.mode==='work');assert.equal(g.partner(s),'baker');
  const quiet=g.fresh('baker');
  for(let i=0;i<3;i++){
    until(s,p=>p.mode==='fight');assert.equal(g.invite(s,'wood'),false);
    let calls=0;
    while(s.mode==='fight'){
      const e=g.step(s,50);
      if(e?.support){calls++;assert.equal(e.support,'baker');assert.deepEqual(s,reload(s));}
    }
    assert.equal(calls,1);assert.equal(s.mode,'won');assert.equal(s.star.bonds[0],i+1);
    until(s,p=>p.mode==='work');
  }
  assert.ok(g.trusted(s,'baker'));assert.ok(g.invite(s,'auto'));
  assert.deepEqual(quiet,g.fresh('baker'));
});

test('all four shops reach the festival without clicks and return to the same ferry queue',()=>{
  for(const role of g.roles){
    const s=g.fresh(role);
    assert.equal(s.star.active,false);assert.equal(g.decorate(s,'pup'),false);
    until(s,p=>p.star.active,3600000);
    assert.equal(g.settled(s),6);assert.ok(s.stamps.every(Boolean));
    assert.equal(g.port(s).key,'festival');assert.equal(g.boss(s).name,'Vesper');
    const count=s.wins,route=s.route,stamps=s.stamps.slice();
    assert.ok(g.work(s).job.visit.title.includes('Lantern'));
    until(s,p=>p.mode==='fight');const phases=new Set();
    while(s.mode!=='won'&&phases.size<4){
      if(s.mode==='fight'&&!phases.has(s.fight.phase)){
        phases.add(s.fight.phase);assert.deepEqual(reload(s),s);
      }
      g.step(s,50);
      if(s.retries>5)assert.fail('festival is stuck');
    }
    assert.deepEqual([...phases],[1,2,3]);assert.deepEqual(s.stamps,stamps);
    assert.equal(s.star.clears,1);assert.equal(s.wins,count+1);assert.equal(s.star.flair,'pup');
    assert.equal(s.wait,12000);assert.deepEqual(reload(s),s);
    assert.ok(g.decorate(s,'off'));assert.equal(g.decorate(s,'stars'),false);
    g.advance(s,12000);assert.equal(s.mode,'work');assert.equal(s.star.active,false);
    assert.equal(s.route,route);assert.equal(s.receipts[0].boss,12);
    assert.deepEqual(reload(s),s);
    until(s,p=>p.star.clears>=3,1600000);assert.ok(g.decorate(s,'stars'));
    assert.deepEqual(reload(s),s);
  }
});
