import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as stars from '../core/stars.js';
import {chapterOf} from '../core/date.js';
import {advance,beginDate,continueDate,line,skipRead,readJournal,transcript,lineKey} from '../core/date.js';
import {seaEndings,flowers} from '../core/coast.js';
import {first,decode,encode,wear,paint} from '../core/studio.js';

test('only a named pattern of 3–8 distinct stars is projectable, with optional closure',()=>{
  assert.equal(typeof stars.plot,'function');
  const points=[0,3,9,4];
  const token=stars.plot(points,'  星 · Lumen  ',true);
  assert.deepEqual(stars.chart(token),{points,name:'星 · Lumen',closed:true});
  assert.equal(stars.chart(stars.plot(points,'Lumen',false)).closed,false);
  for (const p of [[],[0,1],[2,2,3],[0,1,2,3,4,5,6,7,8],[0,1,99],[0,-2,4],[0,1,'2']]) {
    assert.equal(stars.plot(p,'Lumen',true),null);
  }
  for (const s of ['   ','a'.repeat(25),'hi\nthere']) assert.equal(stars.plot(points,s,false),null);
  for (const token of [null,'next','sky:[{','sky:[[],3,true]','sky:[null,null,null]']) assert.equal(stars.chart(token),null);
});

test('night clips are wearable, dyeable and separate from the flower cart',()=>{
  assert.equal(stars.jewels?.length,6);
  assert.equal(flowers.length,6);
  const colors=new Set();
  for (const gem of stars.jewels) {
    const look=wear(first,'bows',gem.id);
    assert.ok(!flowers.some(f=>f.id===gem.id));
    colors.add(stars.starlight(look));
    const red=paint(look,'bows','berry');
    assert.deepEqual(decode(encode(red)),red);
    assert.equal(stars.starlight(red),'#ff89a8');
  }
  assert.equal(colors.size,6);
});

function walk(run,choices,stop=b=>b.end) {
  for (let i=0;i<32;i++) {
    const b=line(run);
    if(stop(b)) return run;
    const a=b.options||b.craft||b.trace ? choices.shift() : 'next';
    const moved=advance(run,a);
    assert.notEqual(moved,run,`${b.text} → ${a}`);
    run=moved;
  }
  assert.fail('did not reach requested scene');
}
const routes={margin:['window','quiet'],window:['window','together'],kite:['face','together'],twice:['window','match'],
  pocket:['face','quiet'],horizon:['window','together'],hands:['face','together'],double:['face','match']};
function coast(id) {
  const who=seaEndings[id][0];
  const festival=walk(beginDate(who,first),who==='ren'?['watch','wish','stay']:['together','joke','keep']);
  const [seat,finish]=routes[id];
  const day=walk(continueDate(festival,wear(first,'bows','rose')),[seat,'show','pin:rose,poppy,pansy',finish]);
  assert.equal(line(day).end,id);
  return day;
}
test('all eight coast endings carry their relationship, pin and outfit to the hill',()=>{
  const openings=new Set();
  for(const id of Object.keys(routes)) {
    const trip=coast(id);
    const date=continueDate(trip,wear(first,'bows','saturn'));
    assert.equal(date?.from,id);
    assert.equal(date.who,trip.who);
    assert.equal(chapterOf(date),3);
    openings.add(line(date).text);
    assert.equal(/girlfriend/i.test(line(date).text),['twice','double'].includes(id));
    assert.match(line(advance(date,'next')).text,/tea rose/i);
    assert.match(line(advance(advance(date,'next'),'next')).text,/Saturn/i);
    const book=readJournal(JSON.stringify({ticket:trip,screen:'departure'}));
    assert.deepEqual(book.ticket,trip);
    assert.equal(book.screen,'departure');
  }
  assert.equal(openings.size,8);
});

test('a named sky is a real decision: no skip, incomplete map, lost label, or forged nested history',()=>{
  const run=continueDate(coast('twice'),first);
  const at=walk(run,['secret','truth'],b=>b.trace);
  assert.equal(skipRead(at,new Set(transcript(at).map(lineKey))),at);
  for(const action of ['next','sky:garbage','pin:blue,rose,poppy']) assert.equal(advance(at,action),at);
  const token=stars.plot([3,6,2,1],'Our cat',true);
  const drawn=advance(at,token);
  assert.equal(line(drawn).projection,true);
  assert.match(line(drawn).text,/Our cat/);
  assert.match(transcript(drawn).at(-2).reply,/Our cat/);
  for(const bad of [{...drawn,who:'leo'},{...drawn,from:'pocket'},{...drawn,previous:drawn},{...drawn,previous:run.previous.previous}]) {
    assert.equal(readJournal(JSON.stringify({run:bad,screen:'date'})).run,null);
  }
  assert.deepEqual(readJournal(JSON.stringify({run:drawn,screen:'date'})).run,drawn);
});

test('every coast origin reaches four different endings with a matching print and note, each unlocking the café',()=>{
  for (const key of Object.keys(routes)) {
    const origin=coast(key);
    const night=continueDate(origin,wear(first,'bows','comet'));
    const ends=new Set();
    for(const [privacy,answer,closed,last] of [['secret','truth',false,'kiss'],['public','dare',false,'close'],['secret','dare',false,'close'],['public','truth',true,'promise']]) {
      const run=walk(night,[privacy,answer,stars.plot([4,2,6,8],'Falling Tea',closed),last]);
      const beat=line(run);
      ends.add(beat.end);
      assert.equal(stars.nightEndings[beat.end][0],run.who);
      const sunday=continueDate(run,first);
      assert.equal(sunday?.from,beat.end);
      assert.equal(chapterOf(sunday),4);
      assert.match(line(sunday).text,/Falling Tea/);
      assert.deepEqual(readJournal(JSON.stringify({ticket:run,screen:'departure'})).ticket,run);
      const got=readJournal(JSON.stringify({run,endings:{[beat.end]:run},screen:'date'}));
      assert.deepEqual(got.endings[beat.end],run);
      assert.match(stars.nightNote(run).join(' '),/Falling Tea/);
      const log=transcript(run);
      assert.ok(log.length<=32);
      assert.doesNotMatch(log.map(b=>b.text).join(' '),/\b(?:him|his|he|undefined)\b/i);
      if(!closed) assert.equal(log.some(b=>b.reply?.includes('promise')),false);
    }
    assert.equal(ends.size,4);
  }
});

test('partial blueprints resume at the trace only and reject out-of-bounds coordinates',()=>{
  const draft={points:[1,0],name:'M & Z',closed:false};
  const start=continueDate(coast('double'),first);
  const run=walk(start,['public','dare'],b=>b.trace);
  const resume=(run,draft)=>readJournal(JSON.stringify({screen:'date',run,draft})).draft;
  assert.deepEqual(resume(run,draft),draft);
  assert.equal(resume(start,draft),null);
  for(const points of [[1,1],[99],[0,null],[2,'3']]) assert.equal(resume(run,{...draft,points}),null);
});
