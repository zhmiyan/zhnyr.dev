const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../core/bakery');

test('a trio of charged bursts starts a real chorus; reloading the finale pays nothing twice',()=>{
  const s=g.fresh('coder');let started=false,chorus=false;
  for(let i=0;i<65000;i++){
    const last=s.fight?.glow, hp=s.fight?.hp;
    const e=g.step(s,50);
    if(!s.star.active)continue;
    if(e?.chorus){
      assert.equal(e.type,'burst');assert.equal(last,2);
      assert.equal(s.fight.glow,0);assert.equal(s.fight.hearts,g.bonuses(s).health);
      assert.ok(hp-s.fight.hp>=105||s.fight.hp===0);chorus=true;
    }
    if(s.mode==='won'){started=true;break;}
  }
  assert.ok(started&&chorus);
  g.advance(s,5000);const resumed=g.decode(JSON.stringify(s));
  assert.equal(resumed.wait,7000);assert.equal(resumed.star.clears,1);
  g.advance(resumed,7000);assert.equal(resumed.mode,'work');
  assert.equal(resumed.star.clears,1);assert.equal(resumed.receipts.filter(r=>r.boss===12).length,1);
});

test('booking takes precedence over a festival and is never spent twice',()=>{
  const s=g.fresh('wood');
  for(let i=0;i<65000 && !(s.mode==='won'&&s.wins>=12&&g.settled(s)===6&&!s.star.active);i++)g.step(s,50);
  assert.equal(s.mode,'won');assert.ok(g.book(s,1));
  g.advance(s,s.wait);assert.equal(g.port(s).key,'quay');assert.equal(s.booking,-1);
  for(let i=0;i<4500&&!s.star.active;i++)g.step(s,50);
  assert.ok(s.star.active);assert.ok(g.book(s,2));
  for(let i=0;i<4500&&s.star.active;i++)g.step(s,50);
  assert.equal(g.port(s).key,'hollow');assert.equal(s.booking,-1);
});
