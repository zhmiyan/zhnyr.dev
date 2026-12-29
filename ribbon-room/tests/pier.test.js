import test from 'node:test';
import assert from 'node:assert/strict';
import {first,wear,paint,encode,decode,catalog} from '../core/studio.js';
import {advance,beginDate,continueDate,readJournal,transcript,skipRead,line,lineKey,readAlbum,keepPrint} from '../core/date.js';
import {recipe,cafeEndings} from '../core/cafe.js';
import {plot} from '../core/stars.js';

test('pier stickers double as dyeable clips without changing the café toppings or old outfit codes',()=>{
  const stickers=catalog.bows.items.slice(24);
  assert.equal(stickers.length,6);
  for(const {id} of stickers){
    const look=paint(wear(first,'bows',id),'bows','lilac');
    assert.deepEqual(decode(encode(look)),look);
    assert.equal(recipe(['honey','ube',id],'Rain Check'),null);
  }
  const old='v2.peach.puffs.knit.check.pumps.macaron.bun.parlor.tea~berry';
  assert.equal(encode(decode(old)),old);
});

const frame={stage:'pier',style:4,paper:'rose',flip:false,caption:'Our stop ♡',marks:[['wheel',120,192],['nap',926,870]]};
test('editable booth: sticker edits are bounded, reversible and round-trip without the rest of the journal',async()=>{
  const {shot,parseShot,boothDraft,editMark,duoCode,readDuo}=await import('../core/booth.js');
  assert.equal(typeof shot,'function');
  assert.deepEqual(parseShot(shot(frame)),frame);
  const empty={...frame,marks:[]};assert.deepEqual(boothDraft(empty),empty);assert.equal(shot(empty),null);
  for(const change of [{marks:[['bad',121,199]]},{caption:'a'.repeat(25)},{caption:'x\n'},
    {marks:[['nap',-2,10]]},{marks:[['wheel',500,2.1]]},{style:-1},{style:5},{stage:'top'},
    {paper:'__proto__'},{flip:1},{marks:Array(9).fill(['nap',130,900])}])assert.equal(boothDraft({...frame,...change}),null);
  const moved=editMark(frame,0,1001,9);assert.deepEqual(moved.marks[0],['wheel',950,130]);
  assert.deepEqual(frame.marks[0],['wheel',120,192]);
  assert.equal(editMark(frame,3,0,0),frame);
  for(const bad of ['snap:{}','snap:null',null,'not','snap:[]'])assert.equal(parseShot(bad),null);
  for(const partner of ['ren','leo',encode({...first,dresses:'tea'})]){
    const card={partner,outfit:encode(first),frame};
    const code=duoCode({...card,run:'private'});assert.ok(code.startsWith('duo.'));
    assert.deepEqual(readDuo(code),card);assert.doesNotMatch(code,/private/);
    assert.equal(readDuo(code+'x'),null);
  }
  for(const str of ['duo.x','duo.%','duo.%5B','duo.'+'a'.repeat(5000)])assert.equal(readDuo(str),null);
});

function walkTo(run,replies,stop=b=>b.end){
  for(let i=0;i<32;i++){
    const beat=line(run);assert.ok(beat,'missing line '+run.path.length);
    if(stop(beat))return run;
    const id=beat.options || beat.craft || beat.trace || beat.mix || beat.booth ? replies.shift():'next';
    const next=advance(run,id);assert.notEqual(next,run,beat.text+': '+id);run=next;
  }
  assert.fail('too long');
}
function sunday(who,start,last){
  const one=walkTo(beginDate(who,first),who==='ren'?['watch','wish','stay']:['portrait','joke','keep']);
  const two=walkTo(continueDate(one,first),['window','show','pin:rose,poppy,blue','together']);
  const three=walkTo(continueDate(two,first),['secret','truth',plot([1,2,4],'Our Orbit',false),'kiss']);
  return walkTo(continueDate(three,wear(first,'bows','bonbon')),[start,'share',recipe(['honey','ube','bonbon'],'Blue Velvet'),last]);
}
test('every café memory carries its partner and sundae to the pier with a restorable ticket',()=>{
  const starts=new Set(),callbacks=new Set();
  for(const who of ['ren','leo'])for(const [a,b] of [['honest','yes'],['tease','yes'],['tease','wait'],['honest','usual']]){
    const four=sunday(who,a,b);starts.add(line(four).end);
    const visit=continueDate(four,first);assert.equal(visit?.from,line(four).end);
    const book=readJournal(JSON.stringify({screen:'departure',ticket:four,run:visit}));
    assert.deepEqual(book.run,visit);assert.deepEqual(book.ticket,four);
    assert.match(line(visit).text,/Blue Velvet/);callbacks.add(line(advance(visit,'next')).text);
  }
  assert.deepEqual(starts,new Set(Object.keys(cafeEndings)));assert.equal(callbacks.size,8);
});

test('every path works, an actual matched clip changes the wheel choice, and the original photo survives a replay',async()=>{
  const {shot,shotOf}=await import('../core/booth.js');
  const {pierEndings,pierNote}=await import('../core/pier.js');
  const got=new Set();
  for(const who of ['ren','leo']){
    const cafe=sunday(who,'honest','usual');
    const start=continueDate(cafe,paint(wear(first,'bows','nap'),'bows','berry'));
    const done=new Set();
    for(const tone of ['bold','gentle'])for(const game of ['claw','race']){
      const maker=walkTo(start,[tone,game],b=>b.booth);
      assert.equal(skipRead(maker,new Set(transcript(maker).map(lineKey))),maker);
      for(const bad of ['next','snap:null','snap:{}','dish:bad'])assert.equal(advance(maker,bad),maker);
      const restore=(run,draft)=>readJournal(JSON.stringify({run,draft,screen:'date'}));
      assert.deepEqual(restore(maker,frame).draft,frame);
      assert.equal(restore(start,frame).draft,null);
      assert.equal(restore({...maker,previous:cafe.previous}).run,null);
      for(const match of [true,false]){
        const picture=match?frame:{...frame,marks:frame.marks.slice(0,1)};
        const shown=advance(maker,shot(picture));assert.ok(line(shown).proof);
        assert.match(transcript(shown).at(-2).reply,/Our stop/);
        const choose=walkTo(shown,[],b=>b.options);
        assert.equal(Object.hasOwn(line(choose).options,'pair'),match);
        if(!match)assert.equal(advance(choose,'pair'),choose);
        for(const answer of Object.keys(line(choose).options)){
          const run=walkTo(choose,[answer]);const id=line(run).end;
          assert.equal(pierEndings[id][0],who);done.add(id);got.add(id);
          assert.equal(continueDate(run,first),null);assert.ok(run.path.length<=32);
          const words=transcript(run).map(l=>l.text).join(' ');
          assert.match(words,/Our Orbit/);assert.doesNotMatch(words,/undefined/);
          assert.ok(pierNote(run).every(l=>typeof l==='string'&&l.length<104));
          const saved=readJournal(JSON.stringify({endings:{[id]:run}}));assert.deepEqual(shotOf(saved.endings[id]),picture);
          const print={run,place:'pier',message:'Hi',flip:false,outfit:encode(first)};
          assert.deepEqual(readAlbum(JSON.stringify(keepPrint([],print))),[print]);
        }
      }
    }
    assert.equal(done.size,4);
  }
  assert.deepEqual(got,new Set(Object.keys(pierEndings)));
});
