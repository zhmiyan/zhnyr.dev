import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const out=resolve(process.env.QA_OUTPUT||'dist/qa');
const url=process.env.BASE||pathToFileURL(resolve('dist/index.html')).href;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--disable-gpu'],executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
const errors=[];
async function night(w,h,who,touch=false) {
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,
    reducedMotion:touch?'reduce':'no-preference'});
  p.setDefaultTimeout(30000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{ if (m.type()==='error') errors.push(m.text()); });
  let warmup=true;
  const hit=s=>warmup ? p.locator(s).evaluate(n=>n.click()) : touch ? p.locator(s).tap() : p.locator(s).click();
  const ready=async()=>{await p.waitForSelector('body[data-ready]',{timeout:30000});await p.evaluate(()=>document.fonts.ready);};
  const refresh=async()=>{await p.reload({waitUntil:'domcontentloaded',timeout:40000});await ready();};
  const snap=async tag=>{
    await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    await p.screenshot({path:resolve(out,who+'-'+w+'-'+tag+'.jpg'),quality:95,animations:'disabled'});
    const bad=await p.evaluate(()=>[...document.querySelectorAll('button,#speech,h1,#chart-name')].filter(n=>{
      const r=n.getBoundingClientRect();
      if(!r.width || n.closest('[inert]') || document.querySelector('dialog[open]') && !n.closest('dialog'))return false;
      return r.left< -1 || r.right>innerWidth+1 || r.top< -1 || r.bottom>innerHeight+1;
    }).map(n=>n.id||n.textContent));
    assert.deepEqual(bad,[],tag+': '+bad.join(','));
  };
  async function until(sel) {
    for(let i=0;i<32 && !await p.locator(sel).count();i++) {
      assert.equal(await p.locator('#next').count(),1,sel+' at '+await p.innerText('#speech'));
      await hit('#next');
    }
    assert.equal(await p.locator(sel).count(),1,sel);
  }
  async function answer(...ids){
    for (const id of ids){ const s=`[data-reply=${id}]`;await until(s);await hit(s); }
  }
  // Optional upgrade harness: same URL and browser profile, previous HTML first.
  const prior=process.env.PRIOR;
  if (prior) await p.route(url,r=>r.fulfill({path:prior,contentType:'text/html'}));
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:40000});await ready();
  await hit('#dress-now');await hit('[data-id=kitty]');await hit('#save');await hit('#go-date');await hit(`[data-who=${who}]`);
  const rina=who==='ren';
  if(rina) await answer('watch','wish','stay');else await answer('portrait','joke','keep');
  await until('#ending');await hit('#continue');await hit('#dress-now');await hit('#go-date');
  await answer(rina?'window':'face','show');await until('#make-pin');await hit('#make-pin');
  for(const bloom of ['blue','rose','poppy'])await hit(`[data-bloom=${bloom}]`);
  await hit('#give-pin');await answer('together');await until('#ending');
  const data=()=>p.evaluate(()=>['ribbon-room:1','ribbon-room:lanterns:1'].map(k=>JSON.parse(localStorage.getItem(k))));
  warmup=false;
  const before=await data();
  if(prior){
    assert.equal(await p.locator('#continue').count(),0,'expected an actual pre-III release');
    await p.unroute(url);
    if(process.env.CANDIDATE) await p.route(url,r=>r.fulfill({path:process.env.CANDIDATE,contentType:'text/html'}));
    await refresh();
    const migrated=await data();
    assert.deepEqual(migrated[0],before[0]);assert.deepEqual(migrated[1].endings,before[1].endings);
    console.log('previous release: lookbook and both earlier chapters preserved');
  }
  assert.equal(await p.locator('#continue').count(),1,'Coast unlocks Chapter III');
  await hit('#continue');await snap('title');await hit('#dress-now');
  await hit('#ticket');await hit('#pick-clip');await hit('[data-id=saturn]');await hit('[data-color-id=mint]');
  await snap('dress');await hit('#go-date');
  assert.match(await p.innerText('#speech'),rina?/library window/:/frame the sun/);
  await hit('#next');assert.match(await p.innerText('#speech'),/forget-me-not/);await hit('#next');
  assert.match(await p.innerText('#speech'),/saturn/i);await snap('arrival');
  await answer(rina?'secret':'public',rina?'truth':'dare');await until('#trace');
  console.log(w,who,'first two dates, wardrobe, planetarium and callbacks: ok');
  await hit('#trace');
  assert.equal(await p.locator('[data-light]').count(),12);
  assert.ok(await p.isDisabled('#project'));
  const light=n=>hit(`[data-light="${n}"]`);
  await light(2);await light(1);await hit('#clear-chart');
  if(!touch){
    await p.focus('[data-light="0"]');await p.keyboard.press('Enter');
    await p.focus('[data-light="1"]');await p.keyboard.press('Space');
  } else {await light(0);await light(1);}
  await light(2);await hit('#erase-star');
  await p.fill('#chart-name','Wishbone');
  assert.ok(await p.isDisabled('#project'));
  if(!touch){
    await refresh();
    assert.equal(await p.locator('.starDesk').count(),1,'restore the unfinished chart');
    assert.equal(await p.inputValue('#chart-name'),'Wishbone');
    assert.equal(await p.locator('[data-light][aria-pressed=true]').count(),2);
  }
  await light(5);await light(2);await light(3);await light(6);await light(10);await light(4);
  assert.equal(await p.locator('[data-light][aria-pressed=true]').count(),8);
  await light(0);
  assert.equal(await p.getAttribute('#loop','aria-pressed'),'true');
  await snap('maker');
  if(touch) {await p.setViewportSize({width:h,height:w});await snap('maker-wide');}
  await hit('#project');
  await p.waitForSelector('#projection');
  await p.waitForTimeout(touch?100:1950);await snap('dome');
  const checkChart=async()=>{
    const chart=p.locator('#projection canvas');
    assert.equal(await chart.getAttribute('data-points'),'0,1,5,2,3,6,10,4');
    assert.equal(await chart.getAttribute('data-tint'),'#94ffd6');
    assert.ok(await chart.evaluate(n=>n.getContext('2d').getImageData(0,0,n.width,n.height).data.some((x,i)=>i%4===3&&x>128)));
    assert.match(await p.innerText('#projection'),/Wishbone/);
  };
  await checkChart();await refresh();await p.waitForTimeout(touch?100:1950);await checkChart();
  if(!touch){
    await hit('#back-line');
    assert.equal(await p.inputValue('#chart-name'),'Wishbone');
    await hit('#loop');await hit('#project');await hit('#next');await until('[data-reply=close]');
    assert.equal(await p.locator('[data-reply=promise]').count(),0);
    await hit('#log');await p.locator('[data-jump]').filter({hasText:'spool of light'}).click();
    await hit('#trace');await p.fill('#chart-name','Wishbone');
    for(const id of [0,1,5,2,3,6,10,4]) await light(id);
    await hit('#loop');await hit('#project');
  }
  await hit('#next');await until('[data-reply=promise]');await snap('roof');
  if(touch)await p.setViewportSize({width:w,height:h});
  await hit('[data-reply=promise]');await until('#ending');await snap('ending');
  assert.equal(await p.getAttribute('#ending','data-ending'),rina?'orbit':'negatives');
  console.log('closure, projection, shape, dye, reload and promise ending: ok');
  await hit('#postcard');
  const photo=p.locator('#souvenir');
  assert.match(await photo.getAttribute('aria-label'),/Wishbone/);
  const pixels=()=>photo.evaluate(n=>n.toDataURL('image/jpeg',0.6));
  const front=await pixels();
  const download=async side=>{
    const file=p.waitForEvent('download');await hit('#save-pair');
    await (await file).saveAs(resolve(out,who+'-'+w+'-'+side+'.png'));
  };
  await download('pair');await hit('#turn-print');
  assert.ok(front!==await pixels());
  assert.match(await photo.getAttribute('aria-label'),/Wishbone/);
  await download('map');await hit('#turn-print');await hit('[data-print=hill]');assert.ok(front!==await pixels());
  const edited=await pixels();await hit('#keep-print');
  await hit('#close');await refresh();
  assert.equal((await data())[0].book.length,1);
  await hit('#memories');await snap('memories');
  assert.equal(await p.locator('#stars-tab').getAttribute('aria-pressed'),'true');
  await hit('[data-memory='+ (rina?'orbit':'negatives')+']');await hit('#from-memory');
  assert.ok(front===await pixels(),'reopened chart on the original outfit');await hit('#close');
  // From a finished date, Memories selects this chapter. The invitations
  // menu starts on Festival instead; the saved print is a separate edition.
  await hit('#leave');await hit('#replay');await hit('#book');await hit('#prints');
  await hit('.printPage .try');assert.ok(edited===await pixels(),'reloaded edited sky print');
  await hit('#turn-print');assert.match(await photo.getAttribute('aria-label'),/Wishbone/);
  await hit('#close');await hit('#go-date');await hit('#memories');
  await hit('#coast-tab');await hit('[data-memory]');await hit('#another');
  assert.match(await p.innerText('.chapter h1'),/A Sky of Our Own/);
  console.log('paired postcard, chart, archive and older memory replay: ok');
  await p.close();
}
try {
  await night(1366,768,'ren');
  if(!process.env.QUICK){
    await night(390,844,'leo',true);
    await night(360,640,'ren',true);
    await night(820,1180,'leo',true);
  }
  assert.deepEqual(errors,[]);
} finally {if(errors.length)console.error(errors);await browser.close();}
