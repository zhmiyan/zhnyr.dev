import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {orders,menu,unpackRecipe} from '../core/cafe.js';
const base=process.env.BASE||pathToFileURL(resolve('dist/index.html')).href;
const version=JSON.parse(await readFile('package.json','utf8')).version;
const root=resolve(process.env.QA_OUTPUT||'dist/qa');await mkdir(root,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--disable-gpu']});
const issues=[];
async function visit(width,height,who){
  const touch=width!==1366, rina=who==='ren';
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  p.setDefaultTimeout(30000);
  p.on('pageerror',e=>issues.push(e.message));p.on('console',m=>{if(m.type()==='error')issues.push(m.text());});
  const hit=s=>touch?p.locator(s).tap():p.locator(s).click();
  const fast=s=>p.locator(s).evaluate(n=>n.click());
  const ready=async()=>{await p.waitForSelector('body[data-ready]',{timeout:50000});await p.evaluate(()=>document.fonts.ready);};
  const reload=async()=>{await p.reload({waitUntil:'domcontentloaded',timeout:50000});await ready();};
  const data=()=>p.evaluate(()=>['ribbon-room:1','ribbon-room:lanterns:1','ribbon-room:postcards:1','ribbon-room:counter:1'].map(k=>JSON.parse(localStorage.getItem(k))));
  const pixels=s=>p.locator(s).evaluate(c=>c.toDataURL('image/jpeg',.72));
  async function download(s,tag){
    const d=p.waitForEvent('download');await hit(s);await (await d).saveAs(resolve(root,width+'-'+tag+'.png'));
  }
  async function snap(tag){
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await p.screenshot({path:resolve(root,width+'-'+tag+'.jpg'),quality:93,animations:'disabled'});
    const clips=await p.evaluate(()=>{
      const scope=document.querySelector('dialog[open]')||document.querySelector('#story:not([hidden])')||document.querySelector('#game');
      return [...scope.querySelectorAll('button, h1, #speech, input, .orderText')].flatMap(n=>{
        const r=n.getBoundingClientRect();if(!r.width || !r.height || n.closest('.scraps'))return [];
        const clipped=r.left< -1||r.right>innerWidth+1||r.bottom>innerHeight+1||r.top< -1;
        const overlap=n.matches('button,input')&&!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        return clipped||overlap?[[n.id||n.textContent,Math.round(r.top),Math.round(r.bottom),overlap]]:[];
      });
    });
    assert.deepEqual(clips,[],`${width} ${tag} ${JSON.stringify(clips)}`);
  }
  const prior=process.env.PRIOR;
  const here=prior?'http://127.0.0.1:45171/ribbon-room/':base;
  if(prior)await p.route(here,r=>r.fulfill({path:prior,contentType:'text/html'}));
  if(process.env.SHELF){
    await p.goto(process.env.SHELF,{waitUntil:'domcontentloaded',timeout:50000});
    await hit('.shelf-games a[href="/ribbon-room/"]');await p.waitForURL(base);
  }else await p.goto(here,{waitUntil:'domcontentloaded',timeout:50000});
  await ready();
  const part=id=>`[data-ingredient="${id}"]`;
  if(!prior){
    assert.equal(await p.locator('#cafe').count(),1,'Café shortcut on mirror');
    assert.ok((await p.innerText('.brand')).includes(version));await hit('#dress-now');
    const before=(await data())[0]?.look;
    await hit('#cafe');await snap('order');
    assert.ok(await p.isDisabled('#serve'));
    await hit(part('jam'));await hit(part('vanilla'));await hit(part('catcookie'));
    await hit('#serve');assert.match(await p.innerText('.orderText'),/base/i);
    await hit(part('coffee'));await hit('#serve');await snap('served');
    await hit('#wear-dish');assert.match((await data())[0].look,/catcookie.*apron/);
    await hit('#undo');assert.equal((await data())[0].look,before??'v1.peach.rose.knit.check.mary.ribbon.mochi.room');
    await reload();await hit('#cafe');assert.equal((await data())[3].served.length,1);
    if(!touch){
      for(const order of orders.slice(1)){
        await fast('#next-order');for(const id of order.parts)await fast(part(id));await fast('#serve');
      }
      assert.equal((await data())[3].served.length,orders.length);
    }
    await hit('#freestyle');
    await hit(part('blueberry'));await hit(part('ube'));await hit(part('mallow'));
    await p.fill('#dish-name','Moon Rabbit');await snap('counter');await hit('#serve');
    await download('#recipe-png','recipe');await hit('#wear-dish');await snap('style');
    assert.match((await data())[0].look,/mallow.*hill.*tutu~lilac/);
    await hit('[data-slot=bows]');assert.equal(await p.innerText('#heading'),'Sweets');
    for(const {id} of menu[2]){await fast(`[data-id=${id}]`);const a=await pixels('#stage');
      await fast('[data-color-id=mint]');assert.ok(a!==await pixels('#stage'),'dye '+id);}
    await hit('[data-slot=scenes]');assert.equal(await p.locator('#items .tile').count(),6);
    console.log(width,'order retry and reload, free recipe, matching dress, undo, six dyes');
    await fast('#reset');
  } else {
    assert.equal(await p.locator('#cafe').count(),0,'must start on v0.5.0');
    assert.ok((await p.innerText('.brand')).includes('0.5.0'));await hit('#dress-now');
  }
  // Earn all the history through the actual page, without inventing a save.
  await p.evaluate(who=>{
    const click=s=>{const n=document.querySelector(s);if(!n||n.disabled)throw Error('Missing '+s);n.click();};
    const until=s=>{for(let i=0;i<28&&!document.querySelector(s);i++)click('#next');click(s);};
    const reply=id=>until(`[data-reply=${id}]`);
    click('[data-slot=dresses]');click('[data-id=midnight]');click('#save');click('#go-date');click(`[data-who=${who}]`);
    (who==='ren'?['watch','wish','stay']:['portrait','joke','keep']).forEach(reply);
    until('#continue');click('#dress-now');click('#go-date');reply('window');reply('show');until('#make-pin');
    for(const id of ['blue','rose','poppy'])click(`[data-bloom=${id}]`);
    click('#give-pin');reply('together');until('#continue');click('#dress-now');click('#go-date');
    reply('secret');reply('truth');until('#trace');
    for(const id of [3,6,4])click(`[data-light="${id}"]`);
    const title=document.querySelector('#chart-name');title.value='The Umbrella';title.dispatchEvent(new Event('input'));
    click('#project');click('#next');reply('kiss');until('#postcard');click('#keep-print');click('#close');
  },who);
  const saved=await data();
  assert.equal(Object.keys(saved[1].endings).length,3);assert.equal(saved[2].length,1);
  if(prior){
    assert.equal(await p.locator('#continue').count(),0);
    await p.unroute(here);
    await p.route(here,r=>r.fulfill({path:resolve('dist/index.html'),contentType:'text/html'}));await reload();
    assert.deepEqual(await data(),saved);console.log('v0.5.0 lookbook, chart, album and 3 endings kept');
  }
  assert.equal(await p.locator('#continue').count(),1,'Chapter IV from a real star ending');
  await hit('#memories');await snap('archive');await hit('[data-memory]');await hit('#another');
  assert.match(await p.innerText('.chapter'),/Sunday/);await snap('opening');
  await reload();await hit('#dress-now');await hit('#ticket');await hit('#pick-clip');await hit('[data-id=bonbon]');
  await hit('[data-color-id=lilac]');await hit('[data-slot=dresses]');await hit('#rack-page');await hit('[data-id=apron]');
  await hit('#go-date');assert.match(await p.innerText('#speech'),/The Umbrella/);await snap('meeting');
  async function until(s){for(let i=0;i<25&&!await p.locator(s).count();i++)await fast('#next');assert.equal(await p.locator(s).count(),1,s);}
  await until('[data-reply=honest]');await hit('[data-reply=honest]');await snap('date');
  await until('[data-reply=share]');await hit('[data-reply=share]');await until('#mix');await hit('#mix');
  await hit(part('honey'));await hit(part(rina?'ube':'mango'));await p.fill('#dish-name','Rain Check');
  await reload();assert.equal(await p.inputValue('#dish-name'),'Rain Check');assert.ok(await p.isDisabled('#serve'));
  await hit(part('bonbon'));await snap('making');
  if(touch){await p.setViewportSize({width:height,height:width});await snap('rotated');}
  await hit('#serve');await snap('taste');await hit('#back-line');
  assert.equal(await p.inputValue('#dish-name'),'Rain Check');await hit('[data-layer="2"]');
  await hit(part('macaron'));await hit('#serve');await until('[data-reply=wait]');
  assert.equal(await p.locator('[data-reply=usual]').count(),0);
  await hit('#log');await p.locator('[data-jump]').filter({hasText:'three little boxes'}).click();await hit('#mix');
  for(const id of ['honey',rina?'ube':'mango','bonbon'])await hit(part(id));
  await p.fill('#dish-name','Rain Check');await hit('#serve');await hit('#next');
  assert.match(await p.innerText('#speech'),rina?/tongue/:/Mango/);
  await until('[data-reply=usual]');await snap('choice');
  if(touch)await p.setViewportSize({width,height});await hit('[data-reply=usual]');await until('#ending');
  await snap('final');assert.equal(await p.getAttribute('#ending','data-ending'),rina?'reserved':'regulars');
  const record=(await data())[1];assert.equal(Object.keys(record.endings).length,4);
  assert.deepEqual(record.run.previous,saved[1].run);
  assert.equal(unpackRecipe(record.run.path.find(a=>a.startsWith('dish:'))).name,'Rain Check');
  await hit('#postcard');await snap('print');const photo=await pixels('#souvenir');
  // The shared rose display stand must be visible under the date on any backdrop.
  const floor=()=>p.locator('#souvenir').evaluate(c=>Array.from(c.getContext('2d').getImageData(698,913,13,4).data));
  const gold=await floor();await hit('[data-print=afterglow]');
  assert.ok(JSON.stringify(gold)===JSON.stringify(await floor()),'our feet need a stand');
  await hit('[data-print=parlor]');
  await download('#save-pair','pair');await hit('#turn-print');
  assert.match(await p.getAttribute('#souvenir','aria-label'),/Rain Check.*Honeycomb/);
  await download('#save-pair','note');await hit('#keep-print');await hit('#close');await reload();
  assert.deepEqual((await data())[1].endings,record.endings);await hit('#replay');await hit('#book');await hit('#prints');
  await hit('.printPage:first-child .try');assert.ok(photo===await pixels('#souvenir'),'saved date print matches');
  await hit('#close');await hit('#go-date');await hit('#memories');await hit('#cafe-tab');await hit('[data-memory]');
  await hit('#revisit');assert.match(await p.innerText('.chapter'),/Sunday/);
  console.log(width,who,'four chapters, recipe, draft, rewind, match, card, album, replay ok');
  await p.close();
}
try{
  const profiles=[[1366,768,'ren'],[390,844,'leo'],[360,640,'ren'],[820,1180,'leo']];
  const run=process.env.WIDTH?profiles.filter(([width])=>width===Number(process.env.WIDTH)):
    process.env.QUICK?profiles.slice(0,1):profiles;
  assert.ok(run.length);for(const args of run)await visit(...args);
  assert.deepEqual(issues,[]);
}finally{await browser.close();}