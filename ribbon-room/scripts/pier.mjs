import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readDuo,shotOf} from '../core/booth.js';
const prior=process.env.PRIOR;
const base=prior?'http://127.0.0.1:45179/ribbon-room/':process.env.BASE||pathToFileURL(resolve('dist/index.html')).href;
const version=JSON.parse(await readFile('package.json','utf8')).version;
const out=resolve(process.env.QA_OUTPUT||'dist/pier');await mkdir(out,{recursive:true});
assert.match(await readFile('client/index.html','utf8'),/id="booth"/,'Pocket Booth on the mirror');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--disable-gpu']});
const errors=[];
async function visit(w,h,who){
  const touch=w!==1366,rina=who==='ren';
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  p.setDefaultTimeout(35000);p.setDefaultNavigationTimeout(75000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
  const ready=async()=>{await p.waitForSelector('body[data-ready]',{timeout:60000});await p.evaluate(()=>document.fonts.ready);};
  const reload=async()=>{await p.reload({waitUntil:'domcontentloaded'});await ready();};
  const hit=s=>touch?p.locator(s).tap():p.locator(s).click();
  const state=()=>p.evaluate(()=>['ribbon-room:1','ribbon-room:lanterns:1','ribbon-room:postcards:1','ribbon-room:counter:1'].map(k=>JSON.parse(localStorage.getItem(k))));
  const pixels=s=>p.locator(s).evaluate(c=>c.toDataURL('image/jpeg',.56));
  const save=async(s,id)=>{const file=p.waitForEvent('download');await hit(s);await (await file).saveAs(resolve(out,w+'-'+id+'.png'));};
  const snap=async id=>{
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await p.screenshot({path:resolve(out,w+'-'+id+'.jpg'),quality:93,animations:'disabled'});
    const bad=await p.evaluate(()=>{
      const scope=document.querySelector('dialog[open]')||document.querySelector('#story:not([hidden])')||document.querySelector('#game');
      return [...scope.querySelectorAll('button,select,input,#speech,#duet,h1')].flatMap(n=>{
        const r=n.getBoundingClientRect();if(!r.width||!r.height)return [];
        const covered=n.matches('button,select,input')&&!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        return covered||r.x< -1||r.y< -1||r.right>innerWidth+1||r.bottom>innerHeight+1?[[n.id||n.textContent,r.y,r.bottom,covered]]:[];
      });
    });assert.deepEqual(bad,[],id+' '+JSON.stringify(bad));
  };
  if(prior)await p.route(base,r=>r.fulfill({path:prior,contentType:'text/html'}));
  if(!prior&&process.env.SHELF){await p.goto(process.env.SHELF);await hit('.shelf-games a[href="/ribbon-room/"]');await p.waitForURL(base);}
  else await p.goto(base,{waitUntil:'domcontentloaded'});
  await ready();assert.ok((await p.innerText('.brand')).includes(prior?'0.6.0':version));
  await hit('#dress-now');
  const sticker=id=>hit(`[data-sticker=${id}]`);
  if(!prior){
    await hit('#save');await hit('[data-slot=dresses]');await hit('[data-id=midnight]');await snap('mirror');
    const old=(await state())[0];await hit('#booth');assert.ok(await p.isDisabled('#snap-save'));
    await p.selectOption('#companion',{index:2});assert.ok(await p.isDisabled('#costume'));
    await sticker('locket');await p.fill('#inscription','Just us');await snap('twins');
    await p.selectOption('#companion','leo');assert.ok(!await p.isDisabled('#costume'));
    const original=await pixels('#duet');await p.selectOption('#costume','1');assert.ok(original!==await pixels('#duet'));
    await p.selectOption('#costume','4');await p.selectOption('#booth-scene','fireworks');await p.selectOption('#paper','night');
    await sticker('nap');const box=await p.locator('#duet').boundingBox();
    assert.equal(await p.locator('#enlarge').count(),1,'large editor for small previews');
    await hit('#enlarge');await snap('zoom');
    if(w===360)assert.ok((await p.locator('#duet').boundingBox()).width>box.width*1.35);
    await p.focus('#duet');const keys=await pixels('#duet');await p.keyboard.press('ArrowLeft');
    assert.ok(keys!==await pixels('#duet'));await hit('#snap-undo');assert.ok(keys===await pixels('#duet'));
    await hit('#enlarge');
    const before=await pixels('#duet');
    if(touch){
      await p.touchscreen.tap(box.x+.5*box.width,box.y+.14*box.height);
    }else{
      await p.mouse.move(box.x+.83*box.width,box.y+.15*box.height);await p.mouse.down();
      await p.mouse.move(box.x+.5*box.width,box.y+.14*box.height,{steps:4});await p.mouse.up();
    }
    assert.ok(before!==await pixels('#duet'),'relocated sticker');
    await hit('#snap-undo');assert.ok(before===await pixels('#duet'),'one undo');
    await hit('#snap-remove');await sticker('pearlfan');await hit('#snap-flip');await snap('studio');
    if(touch){await p.setViewportSize({width:h,height:w});await snap('wide');await p.setViewportSize({width:w,height:h});}
    await save('#snap-save','freestyle');const preview=await pixels('#duet');
    await hit('#duo-link');const link=await p.inputValue('#remix');const code=link.split('#')[1];
    assert.equal(readDuo(code).partner,'leo');assert.equal(readDuo(code).frame.marks.length,2);
    await hit('#close');await p.goto(base+'#'+code);await p.waitForSelector('#duet');
    assert.ok(preview===await pixels('#duet'),'remix matches');await hit('#close');assert.deepEqual((await state())[0],old);
    console.log(w,'two looks, five costumes menu, sticker movement, undo, print and private fitting ok');
    if(process.env.BOOTH_ONLY){await p.close();return;}
  }
  // Reach the pier through real choices; with PRIOR the four memories are created entirely in v0.6.0.
  await p.evaluate(who=>{
    const click=s=>{const n=document.querySelector(s);if(!n||n.disabled)throw Error('missing '+s);n.click();};
    const until=s=>{for(let i=0;i<30&&!document.querySelector(s);i++)click('#next');click(s);};
    const reply=id=>until(`[data-reply=${id}]`);
    const cross=()=>{until('#continue');click('#dress-now');click('#go-date');};
    const fill=(s,value)=>{const n=document.querySelector(s);n.value=value;n.dispatchEvent(new Event('input'));};
    click('#reset');click('[data-slot=dresses]');click('[data-id=midnight]');click('#save');click('#go-date');click(`[data-who=${who}]`);
    (who==='ren'?['watch','wish','stay']:['portrait','joke','keep']).forEach(reply);
    cross();reply('window');reply('show');until('#make-pin');
    for(const id of ['blue','rose','poppy'])click(`[data-bloom=${id}]`);
    click('#give-pin');reply('together');cross();reply('secret');reply('truth');until('#trace');
    for(const id of [3,6,4])click(`[data-light="${id}"]`);
    fill('#chart-name','Our Orbit');click('#project');click('#next');reply('kiss');cross();
    reply('honest');reply('share');until('#mix');
    for(const id of ['honey','ube','bonbon'])click(`[data-ingredient=${id}]`);
    fill('#dish-name','Blue Velvet');click('#serve');click('#next');reply('yes');until('#postcard');click('#keep-print');click('#close');
  },who);
  const old=await state();assert.equal(Object.keys(old[1].endings).length,4);assert.equal(old[2].length,1);
  if(prior){
    assert.equal(await p.locator('#continue').count(),0);await p.unroute(base);
    await p.route(base,r=>r.fulfill({path:resolve('dist/index.html'),contentType:'text/html'}));await reload();
    assert.deepEqual(await state(),old);console.log('v0.6.0 lookbook, four dates, sundae and album intact');
  }
  assert.match(await p.innerText('#continue'),/Chapter V/);await hit('#memories');await snap('archive');
  await hit('[data-memory]');await hit('#another');await snap('title');await hit('#dress-now');
  await hit('#ticket');await hit('#pick-clip');await hit('[data-id=nap]');await hit('[data-color-id=sky]');await hit('#go-date');
  assert.match(await p.innerText('#speech'),/Blue Velvet/);await snap('hello');
  const seek=s=>p.evaluate(sel=>{for(let n=0;n<32&&!document.querySelector(sel);n++)document.querySelector('#next').click();},s);
  await seek('[data-reply=gentle]');await hit('[data-reply=gentle]');await snap('date');
  await seek('[data-reply=claw]');await hit('[data-reply=claw]');await seek('#decorate');await hit('#decorate');
  await sticker('instant');await p.fill('#inscription','The last picture');await reload();
  assert.equal(await p.inputValue('#inscription'),'The last picture');await hit('#snap-confirm');await hit('#next');
  await seek('[data-reply=stay]');assert.equal(await p.locator('[data-reply=pair]').count(),0);
  await hit('#log');await p.locator('[data-jump]').filter({hasText:'pink pen'}).click();await hit('#decorate');
  await sticker('locket');await sticker('nap');await p.fill('#inscription','Summer for two');
  await p.selectOption('#paper','blue');await snap('making');await hit('#snap-confirm');await snap('proof');
  await hit('#back-line');assert.equal(await p.inputValue('#inscription'),'Summer for two');await hit('#snap-confirm');
  const print=await pixels('#proof');await hit('#next');await seek('[data-reply=pair]');await snap('choice');
  await hit('[data-reply=pair]');await seek('#ending');assert.equal(await p.getAttribute('#ending','data-ending'),rina?'summer':'retake');
  const book=(await state())[1];assert.equal(Object.keys(book.endings).length,5);assert.deepEqual(book.run.previous,old[1].run);
  assert.equal(shotOf(book.run).marks.length,2);await hit('#postcard');assert.ok(print===await pixels('#souvenir'),'booth print kept');
  await save('#save-pair','pair');await hit('#turn-print');await save('#save-pair','note');await hit('#keep-print');await hit('#close');
  await reload();await hit('#replay');await hit('#book');await hit('#prints');await hit('.printPage:first-child .try');
  assert.ok(print===await pixels('#souvenir'));await hit('#close');await hit('#go-date');await hit('#memories');await hit('#pier-tab');
  await hit('[data-memory]');await hit('#revisit');assert.match(await p.innerText('.chapter'),/Picture/);
  console.log(w,who,'five dates, draft, no match, log, matched option, photo, album and replay OK');await p.close();
}
try{
  const profiles=[[1366,768,'ren'],[390,844,'leo'],[360,640,'ren'],[820,1180,'leo']];
  const chosen=process.env.WIDTH?profiles.filter(([w])=>w===Number(process.env.WIDTH)):profiles;
  assert.ok(chosen.length);for(const item of chosen)await visit(...item);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
