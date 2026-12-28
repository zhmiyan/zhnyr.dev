const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../core/bakery.js');

function reach(s,predicate,limit=200000){
  for(let t=0;t<limit;t+=50){
    if(predicate(s))return;
    g.step(s,50);
  }
  assert.fail(`Shift stuck: ${s.role} stage ${s.level} ${s.mode}`);
}
function win(s){reach(s,p=>p.mode==='won');}
function morning(s){reach(s,p=>p.mode==='work');}

test('both crafts sail all four regions without input, earning each ally and a return ticket',()=>{
  for(const role of ['baker','dresser']){
    const s=g.fresh(role),seen=new Set();
    assert.equal(g.allies.length,12);
    assert.equal(g.book(s,1),false);
    for(let i=0;i<12;i++){
      assert.equal(g.boss(s).id,i);
      assert.equal(g.befriend(s,i),false);
      seen.add(g.port(s).key);
      win(s);
      assert.equal(s.stamps[i],1);
      assert.equal(g.boss(s).id,i,'victory still belongs to the cleared enemy');
      assert.ok(g.befriend(s,i));
      assert.deepEqual(g.restore(JSON.stringify(s)),s);
      morning(s);
    }
    assert.equal(seen.size,4);
    assert.equal(g.boss(s).id,0);
    assert.ok(g.book(s,3));
    assert.equal(g.boss(s).id,0,'a ticket cannot change the current boss');
    win(s);morning(s);
    assert.equal(g.port(s).key,'spire');assert.equal(s.booking,-1);
    assert.ok(g.boss(s).id>=10);
    assert.deepEqual(g.restore(JSON.stringify(s)),s);
  }
});

test('mail rewards land on the ninth paid order only; a retry cannot pay twice',()=>{
  for(const contract of ['notes','stock','guard']){
    const s=g.fresh();assert.ok(g.chooseMail(s,contract));
    reach(s,p=>p.level===9);const earnings=s.toolXp;
    assert.equal(g.seals(s),2);assert.equal(s.parcels,0);
    reach(s,p=>p.mode==='gate');
    assert.equal(g.seals(s),3);assert.equal(s.parcels,1);
    assert.equal(g.chooseMail(s,'stock'),false);
    assert.equal(s.toolXp-earnings,10+(contract==='notes'?36:0));
    const n=s.bag[g.boss(s).weak];assert.equal(n,2+(contract==='stock'?3:0));
    reach(s,p=>p.mode==='fight');assert.equal(s.fight.shield,Number(contract==='guard'));
    s.fight.attack=1;s.fight.shield=0;s.fight.hearts=1;
    g.advance(s,3650);assert.equal(s.fight.rally,1);assert.equal(s.parcels,1);
    assert.equal(s.bag[g.boss(s).weak],n);
    win(s);morning(s);assert.equal(g.seals(s),0);
    assert.deepEqual(g.restore(JSON.stringify(s)),s);
  }
});
