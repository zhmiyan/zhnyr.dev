import {test} from 'node:test';
import assert from 'node:assert/strict';
import {first,decode,encode,wear,paint,catalog} from '../core/studio.js';
import {beginDate,continueDate,advance,line,readJournal,transcript,skipRead,lineKey,keepPrint,readAlbum} from '../core/date.js';
import {chapterOf,plot,nightEndings} from '../core/stars.js';

test('a wearable sweets tray and the café backgrounds travel on the original outfit links',()=>{
  const toppings=catalog.bows.items.slice(18), scenery=catalog.scenes.items.slice(12);
  assert.equal(toppings.length,6);assert.equal(scenery.length,6);
  for(const item of toppings){
    const look=paint(wear(first,'bows',item.id),'bows','lilac');
    for(const {id} of scenery){
      const pair=wear(look,'scenes',id);
      assert.deepEqual(decode(encode(pair)),pair);
      const dressed=wear(pair,'dresses','apron');
      assert.deepEqual(decode(encode(dressed)),dressed);
    }
  }
});

test('only typed, canonical recipes go on the menu; partially filled sundaes resume as drafts',async()=>{
  const cafe=await import('../core/cafe.js');
  const {menu,recipe,unpackRecipe,counterDraft}=cafe;
  assert.equal(typeof recipe,'function');
  const tokens=new Set();
  assert.deepEqual(menu.map(r=>r.length),[6,6,6]);
  for(const cup of menu[0]) for(const scoop of menu[1]) for(const top of menu[2]){
    const parts=[cup.id,scoop.id,top.id];
    const token=recipe(parts,'  Last tram  ');tokens.add(token);
    assert.deepEqual(unpackRecipe(token),{parts,name:'Last tram'});
    assert.equal(recipe(parts,''),null);
  }
  assert.equal(tokens.size,216);
  const half={parts:['honey',null,'bonbon'],name:'Our '};
  assert.deepEqual(counterDraft(half),half);
  assert.equal(recipe(half.parts,half.name),null);
  for(const parts of [[],['honey','berry','bad'],['honey','ube','ube'],['honey','ube','mallow',null],['honey','ube',{}],Array(3)])assert.equal(counterDraft({...half,parts}),null);
  for(const name of ['a'.repeat(23),'ab\ncd','hello\u202e',3])assert.equal(counterDraft({...half,name}),null);
  for(const token of [null,'next','dish:null','dish:[]','dish:[null,"name"]','dish:[["honey","ube","bonbon"]," name"]','sky:test'])assert.equal(unpackRecipe(token),null);
});

test('counter orders score from their recipe, preserve earned stars and create one matching look',async()=>{
  const {orders,scoreOrder,readCounter,styleDish,menu}=await import('../core/cafe.js');
  assert.equal(orders?.length,6);
  assert.deepEqual(readCounter('oops'),{served:[],draft:null});
  const look=paint({...first,hair:'plum',tone:'cocoa',pals:'duck'},'tops','lilac');
  for(const [i,order] of orders.entries()){
    assert.deepEqual(scoreOrder(order,order.parts),[true,true,true]);
    assert.deepEqual(scoreOrder(order,[null,...order.parts.slice(1)]),[false,true,true]);
    const dressed=styleDish(look,order.parts);
    assert.equal(dressed.bows,order.parts[2]);assert.equal(dressed.hair,'plum');
    assert.equal(dressed.tone,'cocoa');assert.equal(dressed.pals,'duck');assert.ok(dressed.dresses);
    assert.equal(wear(dressed,'dresses',null).dye.tops,'lilac');assert.deepEqual(decode(encode(dressed)),dressed);
    const draft={parts:order.parts,name:order.title,order:order.id};
    const raw=JSON.stringify({served:[order.id,'__proto__',order.id,'fake'],draft});
    assert.deepEqual(readCounter(raw),{served:[order.id],draft});
    for(const [index,rack] of menu.entries())assert.ok(rack.some(v=>v.id===order.parts[index]));
    assert.ok(order.hints.every(Boolean));
  }
  for(const i of [0,1,2])assert.equal(new Set(orders.map(o=>o.parts[i])).size,6);
});

function play(run,actions,stop=b=>b.end){
  for(let i=0;i<32;i++){
    const b=line(run);assert.ok(b,'no dead end after '+run.path.join('/'));
    if(stop(b))return run;
    const action=b.options||b.craft||b.trace||b.mix ? actions.shift() : 'next';
    const next=advance(run,action);assert.notEqual(next,run,`${b.text}: ${action}`);run=next;
  }
  assert.fail('missing ending');
}
function afterStars(who,privacy,final){
  const night1=play(beginDate(who,first),who==='ren'?['watch','wish','stay']:['portrait','joke','keep']);
  const sea=play(continueDate(night1,first),['window','show','pin:rose,poppy,blue','together']);
  return play(continueDate(sea,first),[privacy,'truth',plot([1,2,4],'The Umbrella',final==='promise'),final]);
}
const cafeLook=paint({...first,dresses:'apron',bows:'bonbon'},'dresses','sky');
const journal=(run,draft)=>readJournal(JSON.stringify({run,screen:'date',draft}));
test('the order cannot be skipped; a draft is valid only at the counter in a real four-chapter history',()=>{
  const source=afterStars('ren','secret','kiss');
  const start=continueDate(source,cafeLook);
  const at=play(start,['honest','share'],b=>b.mix);
  const draft={parts:['coffee',null,'cherries'],name:'Two'};
  assert.deepEqual(journal(at,draft).draft,draft);
  assert.equal(journal(start,draft).draft,null);
  assert.deepEqual(journal(at,draft).run,at);
  for(const bad of [{...at,who:'leo'},{...at,previous:source.previous},{...at,previous:at},{...at,from:'orbit'}])assert.equal(journal(bad,draft).run,null);
  for(const action of ['next','pin:blue,poppy,rose','dish:bad',plot([0,1,2],'Hi',false)])assert.equal(advance(at,action),at);
  assert.equal(skipRead(at,new Set(transcript(at).map(lineKey))),at);
  assert.match(transcript(at).map(b=>b.text).join(' '),/sky-blue café apron/);
});

test('both women remember their night, taste the order and unlock a fourth route only with a matching accessory',async()=>{
  const {recipe,dessertOf,cafeNote,cafeEndings}=await import('../core/cafe.js');
  const starts=new Set(),seen=new Set();
  for(const who of ['ren','leo'])for(const [privacy,final] of [['secret','kiss'],['secret','close'],['public','close'],['public','promise']]){
    const source=afterStars(who,privacy,final);
    starts.add(line(source).end);
    const base=continueDate(source,cafeLook);
    const ends=new Set();
    for(const firstReply of ['honest','tease'])for(const pace of ['share','hush']){
      const at=play(base,[firstReply,pace],b=>b.mix);
      for(const matched of [true,false]){
        const parts=['honey',matched?(who==='ren'?'ube':'mango'):'vanilla',matched?'bonbon':'mallow'];
        const order=recipe(parts,'My tiny star');const served=advance(at,order);
        assert.ok(line(served)?.served);
        assert.deepEqual(dessertOf(served),{parts,name:'My tiny star'});
        assert.match(transcript(served).at(-2).reply,/My tiny star.*Honeycomb/);
        const last=play(served,[],b=>b.options);
        assert.equal(Object.hasOwn(line(last).options,'usual'),matched);
        if(!matched)assert.equal(advance(last,'usual'),last);
        for(const answer of Object.keys(line(last).options)){
          const run=play(last,[answer]);const id=line(run).end;
          seen.add(id);ends.add(id);assert.equal(cafeEndings[id][0],who);
          assert.equal(continueDate(run,first),null);
          const log=transcript(run).map(b=>b.text).join(' ');
          assert.doesNotMatch(log,/undefined|\b(?:him|his|he)\b/i);
          assert.match(log,/The Umbrella/);assert.match(log,/My tiny star/);
          assert.equal(journal(run,null).run.from,base.from);
          assert.equal(cafeNote(run).length,2);
          assert.ok(cafeNote(run).every(l=>l.length<112));
          if(firstReply==='honest' && pace==='share'){
            const page={run,place:'parlor',message:'Two spoons',flip:true,outfit:encode(first)};
            const album=keepPrint([],page);assert.deepEqual(readAlbum(JSON.stringify(album)),[page]);
            const old=readJournal(JSON.stringify({endings:{[id]:run},screen:'date',run}));
            assert.deepEqual(old.endings[id],run);
            const bad={...run,path:run.path.map(s=>s===order?'dish:[]':s)};
            assert.equal(keepPrint(album,{...page,run:bad}),album);
          }
        }
      }
    }
    assert.equal(ends.size,4);
  }
  assert.deepEqual(starts,new Set(Object.keys(nightEndings)));
  assert.equal(seen.size,8);assert.deepEqual(seen,new Set(Object.keys(cafeEndings)));
});
