import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,first,wear,paint,encode,decode,shuffle,cards,checks,restore,serialize} from '../core/studio.js';
import * as dates from '../core/date.js';

test('one-piece fits over dyed separates and a single tap restores them, even from a link',()=>{
  const original='v1.peach.rose.knit.check.mary.ribbon.mochi.room';
  assert.equal(encode(first),original);
  const base=paint(paint(first,'bottoms','mint'),'tops','ink');
  const party=paint(wear(base,'dresses','midnight'),'dresses','sky');
  assert.equal(party.dresses,'midnight');
  assert.equal(party.dye.dresses,'sky');
  assert.equal(encode(party),encode(base).replace('v1.','v2.')+'.midnight~sky');
  assert.deepEqual(decode(encode(party)),party);
  assert.deepEqual(wear(party,'bottoms',base.bottoms),base);
  assert.deepEqual(wear(party,'dresses',null),base);
  assert.deepEqual(wear(party,'tops','tux'),wear(base,'tops','tux'));
  assert.equal(wear(party,'tops','madeup'),party);
  assert.equal(paint(party,'bottoms','honey'),party);
  assert.equal(decode(encode(party).replace('midnight','unknown')),null);
  assert.equal(decode(original+'.midnight'),null);
  assert.equal(decode(original.replace('v1','v2')+'.-'),null);
  assert.equal(decode(original.replace('v1','v2')+'.midnight~bad'),null);
  assert.deepEqual(decode(original),first);
});

test('shuffle stays in one-piece or separates mode and never changes hidden or locked items',()=>{
  const set=paint(wear(first,'tops','lop'),'tops','berry');
  const gown=paint(wear(set,'dresses','vow'),'dresses','ink');
  assert.equal(shuffle(set,[],()=>0).dresses,null);
  const rolled=shuffle(gown,['shoes'],()=>0);
  assert.equal(rolled.tops,'lop');assert.equal(rolled.dye.tops,'berry');
  assert.equal(rolled.shoes,gown.shoes);assert.equal(rolled.dresses,'midnight');
  assert.equal(shuffle(gown,['dresses'],()=>0).dye.dresses,'ink');
});

test('second-page clues point to real pieces and cannot be solved with hidden clothes',()=>{
  assert.equal(cards.length,12);
  assert.equal(new Set(cards.map(c=>c.id)).size,12);
  for (const k of ['tops','bottoms','shoes','scenes','dresses']) {
    const rack=catalog[k].items;
    assert.equal(rack.length,k==='scenes'?18:12);assert.equal(new Set(rack.map(item=>item.id)).size,rack.length);
    for (const {id} of rack) {
      const look=wear(first,k,id);
      assert.deepEqual(decode(encode(look)),look);
    }
  }
  const picnic=wear({...first,...cards[0].needs},'dresses','tea');
  assert.ok(!checks(cards[0],picnic).every(Boolean));
  assert.ok(checks(cards[0],wear(picnic,'dresses',null)).every(Boolean));
  for(const c of cards.slice(6)) assert.ok(Object.keys(c.needs).length===3);
});

function dateIn(look,who='ren') {
  let run=dates.beginDate(who,look);
  for(let n=0;n<32;n++) {
    const beat=dates.line(run);
    assert.ok(!beat.text.includes('undefined'));
    if(beat.end)return run;
    run=dates.advance(run,beat.options?Object.keys(beat.options)[0]:'next');
  }
  assert.fail('missing ending');
}
test('both dates notice the visible garment and its color, not the layers underneath',()=>{
  for(const who of ['ren','leo']) {
    const look=paint(wear({...first,bows:null},'dresses','midnight'),'dresses','mint');
    const run=dateIn(look,who);
    assert.match(dates.line({...run,path:[]}).text,/mint midnight dress/);
    const change=paint(look,'dresses','ink');
    const coast=dates.continueDate(run,change);
    const repeat=dates.line(dates.advance(coast,'next')).text;
    assert.match(repeat,/dyed.*ink-black midnight dress/);
    assert.doesNotMatch(repeat,/knit/);
    const other=dates.continueDate(run,wear(look,'dresses','vow'));
    assert.doesNotMatch(dates.line(dates.advance(other,'next')).text,/same|last time|from memory/i);
    for(const key of ['dresses','tops','bottoms']) for(const item of catalog[key].items){
      const log=dates.transcript(dateIn(wear({...first,bows:null},key,item.id),who));
      assert.ok(!/undefined|your  |That  /.test(log.map(b=>b.text).join(' ')));
    }
  }
});

test('labels and hearts survive reload without leaking into share links or following a dropped look',()=>{
  const look=wear(first,'dresses','sakura');const id=encode(look);
  const state=restore(null);
  assert.deepEqual(state.tags,{});
  state.book=[look];state.tags[id]={name:'Our walk',love:true};
  assert.deepEqual(restore(serialize(state)).tags,state.tags);
  assert.ok(!encode(look).includes('walk'));
  const dirty=JSON.parse(serialize(state));
  dirty.tags[encode(first)]={name:'Not saved',love:true};
  dirty.tags[id]={name:'wow'.repeat(300),love:'bad'};
  assert.deepEqual(restore(JSON.stringify(dirty)).tags,{});
  state.book=[];assert.deepEqual(restore(serialize(state)).tags,{});
});

test('album stores distinct re-stylings and captions without changing the first ending',()=>{
  const run=dateIn(first);const prior=JSON.stringify(run);
  const print={run,place:'market',message:'Day off',flip:true,outfit:encode(wear(first,'dresses','vow'))};
  assert.equal(typeof dates.readAlbum,'function');
  const album=dates.keepPrint([],print);
  assert.equal(dates.keepPrint(album,print),album);
  const other=dates.keepPrint(album,{...print,message:'Same time next week?'});
  assert.deepEqual(dates.readAlbum(JSON.stringify(other)),[other[0],print]);
  assert.equal(JSON.stringify(run),prior);
  for(const bad of [{place:'roof'},{message:'X'.repeat(35)},{flip:1},{outfit:'v2'},{run:dates.beginDate('leo',first)},
      {run:{...run,path:[...run.path,'extra']}}]) {
    assert.deepEqual(dates.readAlbum(JSON.stringify([{...print,...bad},print])),[print]);
  }
  assert.deepEqual(dates.readAlbum('{'),[]);
  let full=[];
  for(let i=0;i<dates.printLimit;i++) full=dates.keepPrint(full,{...print,message:String(i)});
  assert.equal(full.length,24);
  assert.equal(dates.keepPrint(full,print),full);
});

test('Match set assembles any of the six trios as a single edit, preserving dye and accessories',async()=>{
  const {matchSet}=await import('../core/studio.js');
  assert.equal(typeof matchSet,'function');
  const keys=['tops','bottoms','shoes'];
  for (const key of keys) for(const item of catalog[key].items.slice(6)) {
    const start=paint(wear({...first,tone:'walnut',bows:'saturn'},key,item.id),key,'sky');
    const matched=matchSet(start,key);
    for(const k of keys)assert.equal(matched[k],catalog[k].items[item.index].id);
    assert.deepEqual(matched.dye,{[key]:'sky'});
    assert.equal(matched.tone,'walnut');assert.equal(matched.bows,'saturn');
    assert.equal(matchSet(matched,key),matched);
    assert.equal(start[key],item.id);assert.notDeepEqual(start,matched);
  }
  assert.equal(matchSet(first,'bows'),first);
  const gown=wear(wear(first,'shoes','winged'),'dresses','bat');
  assert.equal(matchSet(gown,'shoes'),gown);
});
