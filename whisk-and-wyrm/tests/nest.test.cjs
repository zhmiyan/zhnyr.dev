const {test}=require('node:test');
const assert=require('node:assert/strict');
const g=require('../core/bakery');
const n=g.nest;
const reload=s=>g.decode(JSON.stringify(s));
function until(s,ok,limit=240000){
  for(let t=0;t<limit;t+=50){if(ok(s))return;g.step(s,50);}
  assert.fail(`${s.role} stuck at ${s.level} / ${s.mode}`);
}

test('paid tickets warm an egg, never a failed order; the first hatch takes three',()=>{
  const s=g.fresh();assert.ok(s.nest,'needs a nursery');
  assert.equal(n.focus(s),0);assert.equal(n.train(s,1),false);
  assert.equal(g.bake(s),false);assert.equal(g.total(s.nest.xp),0);
  until(s,x=>x.level===3);assert.equal(n.form(s,0),0);assert.equal(s.nest.xp[0],2);
  const bag=[...s.bag];until(s,x=>x.level===4);assert.equal(n.form(s,0),1);
  assert.equal(s.nest.xp[0],3);assert.ok(g.total(s.bag)>g.total(bag));
  until(s,x=>x.wins===1);assert.equal(n.focus(s),1);assert.ok(n.train(s,0));
  until(s,x=>n.form(x,0)===2);assert.equal(s.nest.xp[0],18);assert.equal(n.focus(s),1);
  assert.ok(!n.train(s,0));assert.equal(n.train(s,-1),true);
});

test('a hatchling races on the shift clock; the same finish pays exactly once after a reload',()=>{
  const s=g.fresh('coder');until(s,x=>x.baked===3);
  assert.ok(s.nest.race,'first launch');assert.equal(s.nest.race.ms,0);
  assert.equal(n.board(s).length,3);assert.ok(n.board(s).every(p=>p.metres===0));
  g.advance(s,17950);assert.equal(s.nest.runs,0);const copy=reload(s);
  assert.equal(n.board(copy)[0].metres,n.board(s)[0].metres);
  g.advance(copy,50);assert.equal(copy.nest.runs,1);
  const standings=n.board(copy);assert.equal(standings.filter(p=>p.place===1).length,1);
  assert.equal(copy.nest.medals[standings[0].place-1],1);
  const saved=reload(copy);g.advance(saved,3900);assert.equal(saved.nest.runs,1);
  g.advance(saved,100);assert.equal(saved.nest.race.ms,0);assert.equal(saved.nest.race.course,1);
  assert.equal(g.total(saved.nest.medals),1);
});

test('set a flier, course and late sprint for the next heat without warping the current one',()=>{
  const s=g.fresh('wood');assert.equal(typeof n.plan,'function');
  assert.ok(!n.plan(s,'pilot',1));assert.ok(!n.plan(s,'track',3));assert.ok(!n.plan(s,'move',-1));
  assert.ok(!n.plan(s,'__proto__',1));assert.ok(!n.plan(s,'pilot',0.5));
  until(s,x=>x.nest.xp[1]===3);const underway=structuredClone(s.nest.race);
  assert.ok(n.plan(s,'pilot',1));assert.ok(n.plan(s,'track',2));assert.ok(n.plan(s,'move',1));
  assert.deepEqual(s.nest.race,underway);assert.deepEqual(reload(s),s);
  until(s,x=>x.nest.race.seq>underway.seq);const race=s.nest.race;
  assert.equal(race.id,1);assert.equal(race.course,2);assert.equal(race.boost,2);assert.equal(race.move,1);
  until(s,x=>x.nest.race.ms>=12000);const rows=n.board(s);
  assert.equal(rows[0].place,3);assert.equal(rows[0].kick,68);
  until(s,x=>x.nest.race.ms>=18000);assert.equal(s.nest.best[1][2],n.board(s)[0].metres);
  assert.ok(n.plan(s,'pilot',-1));assert.ok(n.plan(s,'track',-1));
});

test('all eighteen course crowns and all three placements occur without input, even after growth',()=>{
  for(const role of g.roles){
    const a=g.fresh(role),b=g.fresh(role);g.advance(a,2000000,2);
    for(let j=0;j<100;j++)g.advance(b,20000,2);
    assert.deepEqual(a,b);assert.ok(a.nest.xp.every(x=>x===18));
    assert.equal(a.nest.gold.flat().filter(Boolean).length,18);
    const before=[...a.nest.medals];g.advance(a,1100000);
    assert.ok(a.nest.medals.every((x,i)=>x>before[i]),'late flights need real competition');
    assert.deepEqual(reload(a),a);assert.equal(a.nest.runs,g.total(a.nest.medals));
  }
});

test('names, favoured wings and trail prizes belong to this shop only',()=>{
  const s=g.fresh(),other=g.fresh('wood');assert.equal(typeof n.rename,'function');
  assert.ok(!n.rename(s,0,'Mochi'));assert.ok(!n.plan(s,'trail',0));
  until(s,x=>x.nest.runs===1);assert.ok(n.rename(s,0,'  Fizz Bun  '));
  assert.equal(n.label(s,0),'Fizz Bun');assert.equal(n.label(other,0),'Brioche');
  for(const bad of ['long long long name','<b>x</b>',{},4,'a\tb'])assert.ok(!n.rename(s,0,bad));
  assert.equal(n.label(s,0),'Fizz Bun');assert.ok(n.rename(s,0,''));assert.equal(n.label(s,0),'Brioche');
  assert.ok(!n.plan(s,'trail',3));until(s,x=>x.nest.gold[0][0]>0,500000);
  assert.ok(n.plan(s,'trail',0));assert.ok(n.plan(s,'trail',-1));assert.ok(!n.plan(s,'trail',4));
  g.advance(s,4300000);assert.equal(n.crowns(s),18);assert.ok(n.plan(s,'trail',3));
  assert.deepEqual(reload(s),s);assert.equal(other.nest.trail,-1);
});

test('v6 battle, seat, medals and conductor migrate without imaginary XP; v8 saves always win',()=>{
  const old=require('./v6-cloudrail.json'),slots=require('../client/slots');
  const raw=JSON.stringify(old),prefix='whisk-and-wyrm:',data=new Map([[prefix+'v6:coder',raw],[prefix+'v6:selected','coder']]);
  const store=slots(g,()=>({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}));
  const s=store.load(store.preference('selected'));assert.equal(s.revision,8);
  assert.deepEqual(s,{...old,revision:8,nest:n.init(old.baked),tide:g.tide.init(old.baked)});
  g.advance(s,145000);assert.ok(s.nest.runs>0);assert.ok(store.save(s));
  assert.equal(data.get(prefix+'v6:coder'),raw);assert.deepEqual(g.decode(data.get(prefix+'v8:coder')),s);
  const broken=JSON.stringify({...s,revision:9});data.set(prefix+'v8:coder',broken);
  const protectedShop=store.load('coder');assert.ok(store.warning(protectedShop));store.save(protectedShop);
  assert.equal(data.get(prefix+'v8:coder'),broken);
});

test('illegal race clocks, injected nicknames and unearned ribbons never become writable',()=>{
  const s=g.fresh();g.advance(s,42200);assert.deepEqual(reload(s),s);
  for(const edit of [{runs:8},{pilot:5},{track:-2},{priority:9},{xp:[1]},
    {names:['<i>oops','','','','','']},{best:[]},{trail:3},{race:null},
    ...[{id:4},{ms:-1},{ms:22000},{seq:15},{boost:9},{xp:99},{course:'2'}].map(d=>({race:{...s.nest.race,...d}}))]){
    assert.equal(reload({...s,nest:{...s.nest,...edit}}),null,JSON.stringify(edit));
  }
});