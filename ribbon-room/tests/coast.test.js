import test from 'node:test';
import assert from 'node:assert/strict';
import { first, encode, decode, wear, paint, catalog } from '../core/studio.js';
import * as dates from '../core/date.js';
import * as sea from '../core/coast.js';

test('six flower clips survive dye and outfit sharing without renumbering the original extras',()=>{
  assert.deepEqual(catalog.bows.items.slice(6,12).map(f=>f.id), ['blue','poppy','daisy','rose','sunflower','pansy']);
  for(const bloom of sea.flowers) {
    const look = paint(wear(first,'bows',bloom.id),'bows','mint');
    assert.equal(look.bows,bloom.id);
    assert.deepEqual(decode(encode(look)),look);
  }
  assert.equal(encode(first),'v1.peach.rose.knit.check.mary.ribbon.mochi.room');
});

function travel(start,answers=[],until=beat=>beat.end) {
  let run=start;
  for(let i=0;i<36;i++) {
    const beat=dates.line(run);
    if (until(beat)) return run;
    const choice=beat.options||beat.craft ? answers.shift() : 'next';
    const next=dates.advance(run,choice);
    assert.notEqual(run,next,`Stuck at ${beat.text} with ${choice}`);
    run=next;
  }
  assert.fail('missing ending');
}
const starts = {
  lantern:['ren','rescue','wish','stay'], atlas:['ren','watch','map','stay'], bookmark:['ren','rescue','map','slow'],
  frame:['leo','portrait','confess','print'], sugar:['leo','together','joke','print'], dance:['leo','portrait','joke','keep']
};
function festival(key,look=first){
  const [who,...answers]=starts[key];
  return travel(dates.beginDate(who,look),answers);
}
test('the new invitation follows the actual ending and notices a repeated or redyed top',()=>{
  assert.equal(typeof dates.continueDate,'function');
  const invites = new Set();
  for(const key of Object.keys(starts)) {
    const previous=festival(key);
    const run=dates.continueDate(previous,first);
    assert.equal(run.who,previous.who);
    assert.equal(run.from,key);
    invites.add(dates.line(run).text);
    const redyed=dates.continueDate(previous,paint(first,'tops','ink'));
    const second=r=>dates.line(dates.advance(r,'next')).text;
    assert.notEqual(second(redyed),second(run));
    assert.match(second(redyed),/ink-black/);
  }
  assert.equal(invites.size,6);
  assert.equal(dates.continueDate(dates.beginDate('leo',first),first),null);
});

test('a wearable flower makes a matching corsage, her favorite unlocks a reply, and other flowers still work',()=>{
  for(const [key,fave] of [['lantern','blue'],['dance','poppy']]) {
    const start=dates.continueDate(festival(key),wear(first,'bows','rose'));
    const bench=travel(start,['window','write'],beat=>beat.craft);
    for (const invalid of ['next','pin:blue','pin:blue,evil,rose','pin:rose,blue,poppy,blue'])
      assert.equal(dates.advance(bench,invalid),bench);
    for(const [center,kind] of [['rose','pair'],[fave,'favorite'],['daisy','free']]) {
      const gift=dates.advance(bench,'pin:'+center+',pansy,sunflower');
      assert.equal(sea.pinKind(gift),kind);
      assert.deepEqual(sea.pinOf(gift),[center,'pansy','sunflower']);
      assert.match(dates.line(gift).text, new RegExp(sea.flowers.find(f=>f.id===center).label,'i'));
    }
  }
});

test('each first date can reach a private ending or a shared one; matching pins open a special ending',()=>{
  for(const [key,[who]] of Object.entries(starts)) {
    const date=dates.continueDate(festival(key),wear(first,'bows','pansy'));
    const results=new Set();
    for(const [choice,pin,response] of [['face','blue','quiet'],['window','daisy','together'],['face','rose','together'],['window','pansy','match']]) {
      const finish=travel(date,[choice,'show',`pin:${pin},rose,poppy`,response]);
      const end=dates.line(finish).end;
      assert.equal(sea.seaEndings[end][0],who);
      results.add(end);
      const data={screen:'date',run:finish,endings:{[key]:date.previous,[end]:finish}};
      const got=dates.readJournal(JSON.stringify(data));
      assert.deepEqual(got.run,finish);
      assert.deepEqual(got.endings,data.endings);
    }
    assert.equal(results.size,4);
  }
});

test('a travel ticket can only follow a real festival ending. Invalid or nested routes are dropped',()=>{
  const ticket=festival('frame');
  const valid=dates.continueDate(ticket,first);
  assert.deepEqual(dates.readJournal(JSON.stringify({ticket,screen:'departure'})).ticket,ticket);
  const got=dates.readJournal(JSON.stringify({ticket,screen:'departure'}));
  assert.equal(got.screen,'departure');
  for(const bad of [{...valid,from:'atlas'},{...valid,who:'ren'},{...valid,previous:valid},{...valid,previous:null}]) {
    const parsed=dates.readJournal(JSON.stringify({run:bad,ticket:bad,screen:'date'}));
    assert.equal(parsed.run,null);assert.equal(parsed.ticket,null);
  }
});

test('a log shows only actual replies, and fast-forward stops before a changed line, a choice or the gift',()=>{
  const run=festival('lantern');
  const log=dates.transcript(run);
  assert.ok(log.some(row=>row.reply?.includes('loose corner')));
  assert.ok(!JSON.stringify(log).includes('view from here'));
  assert.equal(log.length,run.path.length+1);
  const seen=new Set(log.map(dates.lineKey));
  const back={...run,path:[]};
  const skipped=dates.skipRead(back,seen);
  assert.ok(dates.line(skipped).options);
  const other=dates.advance(skipped,'watch');
  assert.equal(dates.skipRead(other,seen),other);
  const changed=dates.beginDate('ren',wear(first,'tops','kitty'));
  assert.equal(dates.skipRead(changed,seen),changed);
  const craft=travel(dates.continueDate(run,first),['face','write'],b=>b.craft);
  assert.equal(dates.skipRead(craft,new Set(dates.transcript(craft).map(dates.lineKey))),craft);
});

test('every festival ending gets a different playable encounter on the train, remembered on the print',()=>{
  const moments=new Set();
  for (const key of Object.keys(starts)) {
    const origin=festival(key);
    const day=dates.continueDate(origin,first);
    const scene=travel(day,['window'],b=>b.moment || b.craft);
    const beat=dates.line(scene);
    assert.ok(beat.moment);
    moments.add(beat.text);
    const a=dates.advance(scene,'write'), b=dates.advance(scene,'show');
    assert.notEqual(dates.line(a).text,dates.line(b).text);
    const note=run=>sea.letter(travel(run,['pin:blue,rose,blue','quiet']));
    assert.notEqual(note(a),note(b));
  }
  assert.equal(moments.size,6);
});

test('the same corsage gets a personal postscript from each woman',()=>{
  const pair=['lantern','dance'].map(key=>{
    const date=dates.continueDate(festival(key),wear(first,'bows','rose'));
    const run=travel(date,['window','show','pin:rose,blue,sunflower','match']);
    return sea.letter(run)[1];
  });
  pair.forEach(note=>assert.match(note,/tea rose/));
  assert.notEqual(...pair);
});
