import assert from 'node:assert/strict';
export async function nursery({page,visible,click,$,fit,manual,shot,touch,MODE}){
 const attr=k=>$('#field').getAttribute(`data-${k}`);
 const op=id=>click(`[data-brood="${id}"]`),advance=n=>page.evaluate(n=>window.advance(n),n);
 const wait=async()=>{
  if(manual)await page.evaluate(()=>{window.advance(2);for(let i=0;i<500&&document.querySelector('#field').dataset.walk==='on';i++)window.advance(1)});
  else await page.waitForFunction(()=>document.querySelector('#field').dataset.walk==='off',null,{polling:100,timeout:115000});
 };
 async function go(id){
  await click('#atlas');
  if(['Glowberry','Honeycap','Star moss'].includes(id)){
   const row=$('.atlas-grid button').filter({hasText:id});assert.equal(await row.count(),1);
   id=(await row.getAttribute('data-wild')).slice('walk:'.length);
  }
  await click(`.atlas-grid [data-wild="walk:${id}"]`);await wait();
  assert.equal(await $('#use').getAttribute('data-site'),id,`${id} at ${await attr('pos')}`);
 }
 const enter=async()=>{await click('#wilds');await visible('#field.wild[data-ready="yes"]');if(manual)await advance(1);if(MODE!=='auto')assert.equal(await attr('mode'),MODE)};
 const reload=async()=>{await click('#pause');await click('[data-do="home"]');await page.reload({waitUntil:'domcontentloaded'});await visible('#wilds:enabled');await enter()};
 await enter();if(process.env.PRIOR){await click('#pack');assert.match(await $('#dialog').innerText(),/Glowberry ×1/);await click('[data-do="resume"]');console.log('real v0.2 valley harvest + raid restored')}
 else {await go('b0');await click('#use')}
 await go('elder');await click('#use');assert.equal(await $('[data-brood="open"]').count(),1);
 await op('open');await visible('#nursery-list');await shot('trail');
 const back=()=>click('[data-do="resume"]');
 const use=async id=>{await go(id);await click('#use')};
 const ticks=async n=>manual?advance(n):page.waitForTimeout(n*80);
 const mask=()=>$('.glyphs button').evaluateAll(cells=>cells.map(x=>x.getAttribute('aria-pressed')).join(','));
 for(const [i,id] of ['pipkin','nori','briar'].entries()){
  if(i===0){await op('trail:pipkin');await wait();await click('#use[data-site="pipkin"]')}
  else await use(id);
  await visible('.glyphs');assert.equal(await $('.glyphs button').count(),9);
  if(!i){
   const initial=await mask();await op('tap:4');assert.notEqual(await mask(),initial);await op('undo');assert.equal(await mask(),initial);
   if(touch){await page.setViewportSize({width:844,height:390});await fit('.glyphs');await page.setViewportSize({width:390,height:844})}
   await shot('seal');await op('hint');await click('.glyphs .hint');const partial=await mask();
   if(manual){await back();await reload();await click('#use');assert.equal(await mask(),partial);console.log('partial seal saved')}
  }
  for(let k=0;k<9&&await $('.glyphs').count();k++){
   await op('hint');assert.equal(await $('.glyphs .hint').count(),1);await click('.glyphs .hint');
  }
  assert.match(await $('#heading').innerText(),/is free/);
  await op('trail:nursery');await wait();await ticks(6);
  assert.equal(await $('#use').getAttribute('data-site'),'nursery');await click('#use');await visible('#nursery-list');
  assert.match(await $('#heading').innerText(),/Little Lanterns/);console.log('brought home',id,await attr('mode'));
  if(i===0){
   await op('feed:pipkin');assert.equal(await $('#nursery-list .chosen').count(),1);
   await back();await ticks(17);await shot('nursery');
   if(!manual){
    await reload();await click('#pack');await op('open');assert.match(await $('#nursery-list .chosen').innerText(),/Pipkin/);
    console.log('3D rescue and talent survived reload',await attr('mode'));return;
   }
   await use('Glowberry');await use('nursery');await op('beds');await op('grow:0:berry');
   assert.match(await $('.beds').innerText(),/Visit spring/);await back();await use('spring');await use('nursery');
   await op('beds');await op('grow:0:harvest');assert.match(await $('#answer').innerText(),/harvested/);await back();
  }else{
   await back();await use(i===1?'Star moss':'Honeycap');await use('nursery');await op('feed:'+id);await back();
  }
  await ticks(480);await use('Glowberry');await use('Honeycap');await use('pot');await click('[data-wild="act:pot:soup"]');
  await use('nursery');await op('feed:'+id);assert.equal(await $('#nursery-list .lil strong').filter({hasText:'Lantern lit'}).count(),i+1);
  if(i<2)await back();
 }
 await op('pal:pipkin');await op('dance');await ticks(18);await shot('parade');await reload();await click('#pack');await op('open');
 assert.match(await $('#nursery-list .chosen').innerText(),/Pipkin/);assert.match(await $('#dialog .kicker').textContent(),/3\/3 lit/);
 await back();await click('#pause');await click('[data-do="home"]');
 if(process.env.PRIOR){await click('#continue');await visible('#field:not(.wild)[data-ready="yes"]');assert.notEqual(await attr('pos'),'0.00,0.00')}
 console.log('three rescues, farm, six meals, swap, parade, reload, previous raid if supplied');
}
