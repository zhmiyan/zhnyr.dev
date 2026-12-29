import assert from 'node:assert/strict';
export async function visit({page,visible,click,$,fit,manual,shot,touch,MODE}){
 const attr=k=>$('#field').getAttribute(`data-${k}`);
 const op=k=>click(`[data-wild="${k}"]`),advance=n=>page.evaluate(n=>window.advance(n),n);
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:40000,polling:80});
 const go=async id=>{
  await click('#atlas');await visible('.atlas-grid');if(id==='b0'){await visible('#valley-chart');await shot('atlas')}await click(`.atlas-grid [data-wild="walk:${id}"]`);
  if(manual)await page.evaluate(()=>{window.advance(1);for(let i=0;i<600&&document.querySelector('#field').dataset.walk==='on';i++)window.advance(1)});
  else await wait(()=>document.querySelector('#field').dataset.walk==='off');
  const target=await $('#use').getAttribute('data-site');assert.equal(target,id,`expected ${id}, saw ${target} at ${await attr('pos')}`);
 };
 await fit('#wilds');await click('#wilds');await visible('#field.wild[data-ready="yes"]');
 if(manual)await advance(36);else await wait(()=>+document.querySelector('#field').dataset.frames>3);
 assert.equal(await attr('area'),'Mirekin Hollow');if(MODE!=='auto')assert.equal(await attr('mode'),MODE);
 for(const b of ['#use','#atlas','#pack','#dash','#slam','#pause'])await fit(b);
 await shot('village');await click('#use');assert.match(await $('#heading').innerText(),/Tilla/);await click('[data-do="resume"]');
 if(!manual){
  if(!touch&&MODE!=='paper'){
   await page.mouse.click(516,335);await wait(()=>document.pointerLockElement?.id==='field');
   const start=await attr('bearing');await page.mouse.move(638,340,{steps:3});
   await wait(b=>document.querySelector('#field').dataset.bearing!==b,start);
   await page.keyboard.press('b');await visible('[data-wild="eat:berry"]');await wait(()=>!document.pointerLockElement);
   await click('[data-do="resume"]');await page.keyboard.press('v');await wait(()=>document.querySelector('#field').dataset.pov==='first');
   await page.keyboard.press('v');await wait(()=>document.querySelector('#field').dataset.pov==='third');
   console.log('native lock, turn, release, 1st and 3rd person');
  }
  if(touch){for(const [width,height] of [[844,390],[768,1024],[1024,768],[360,640]]){
   await page.setViewportSize({width,height});for(const el of ['#atlas','#pack','#track','#use','#pause','#dash','#slam','#stick'])await fit(el);
  }}
  await go('b0');await click('#use');await click('#pack');assert.match(await $('#dialog').innerText(),/Glowberry ×1/);await click('[data-do="resume"]');
  await go('gate');await shot('gate');
 }else{
  for(const key of ['b0','b1','pot','trade','den']){
   await go(key);await click('#use');const name={pot:'soup',trade:'sell',den:'build'}[key];if(name)await op(`act:${key}:${name}`);
   await advance(2);
  }
  await click('#pack');assert.match(await $('#dialog').innerText(),/Den 1/);await click('[data-do="resume"]');
  for(const id of ['bell','cap','lumen','rook']){
   await go(id);
   await page.evaluate(()=>{for(let i=0;i<70&&document.querySelector('#use').textContent.includes('Patrol');i++){
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyJ'}));window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyJ'}));window.advance(5);
   }});
   console.log(id,await attr('area'),await $('#use').innerText(),await $('#health').innerText());
   assert.equal(await $('#use').getAttribute('data-site'),id);await click('#use');await advance(2);
  }
  await click('#pack');assert.match(await $('#dialog').innerText(),/Bounty torn down/);await op('form:bell');await advance(3);
  await click('#atlas');await op('recall');await advance(2);await go('gate');
 }
 const pos=await attr('pos');await click('#use');await op('act:gate:raid');await visible('#field:not(.wild)[data-ready="yes"]');
 if(manual)await advance(3);await click('#pause');await click('[data-do="valley"]');await visible('#field.wild[data-ready="yes"]');
 assert.equal(await attr('pos'),pos);await click('#pause');await click('[data-do="home"]');await page.reload({waitUntil:'domcontentloaded'});
 await visible('#continue');await click('#wilds');await visible('#field.wild[data-ready="yes"]');assert.equal(await attr('pos'),pos);
 await click('#pack');assert.match(await $('#dialog').innerText(),manual?/Bounty torn down/:/Glowberry ×1/);
 console.log('Valley, raid, return and reload:',{touch,mode:await attr('mode'),pos});
}
