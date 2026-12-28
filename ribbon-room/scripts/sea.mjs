import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const out=resolve(process.env.QA_OUTPUT || 'dist/qa');
const url=process.env.BASE || new URL('../dist/index.html',import.meta.url).href;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
const errors=[];
async function journey(w,h,touch,who) {
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,
    reducedMotion:touch?'reduce':'no-preference'});
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const hit=s=>touch?p.locator(s).tap():p.locator(s).click();
  const ready=async()=>{await p.waitForSelector('body[data-ready]',{timeout:20000});await p.evaluate(()=>document.fonts.ready);};
  const snap=async name=>{
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const bad=await p.evaluate(()=>[...document.querySelectorAll('button,h2,#speech')].filter(n=>{
      const r=n.getBoundingClientRect();
      if(!r.width||n.closest('[inert]')||n.closest('dialog')) return false;
      return r.right>innerWidth+1||r.left< -1||r.top< -1||r.bottom>innerHeight+1;
    }).map(n=>n.id||n.textContent));
    await p.screenshot({path:resolve(out,who+'-'+w+'-'+name+'.jpg'),quality:95,animations:'disabled'});
    assert.deepEqual(bad,[],name+': '+bad.join());
  };
  const until=async sel=>{
    for(let i=0;i<30 && !(await p.locator(sel).count());i++) {
      assert.equal(await p.locator('#next').count(),1,'missing '+sel+' at '+await p.innerText('#speech'));
      await hit('#next');
    }
    assert.equal(await p.locator(sel).count(),1,sel);
  };
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:35000});await ready();
  await hit('#dress-now');await hit('[data-id=kitty]');await hit('#go-date');await hit(`[data-who=${who}]`);
  for(const id of who==='ren'?['watch','wish','stay']:['together','joke','keep']) {
    await until(`[data-reply=${id}]`);await hit(`[data-reply=${id}]`);
  }
  await until('#ending');await snap('festival');
  assert.equal(await p.locator('#continue').count(),1,'a festival ending unlocks its next date');
  await hit('#postcard');
  assert.equal(await p.locator('#turn-print').count(),0);
  await snap('festival-photo');await hit('#close');
  await hit('#continue');await snap('title');
  await hit('#dress-now');await hit('[data-slot=bows]');
  await hit('#rack-page');await snap('flowers');
  assert.ok(await p.locator('#ticket').evaluate(n=>n.scrollHeight<=n.clientHeight && n.scrollWidth<=n.clientWidth));
  await hit('[data-id=rose]');
  await hit('[data-color-id=lilac]');await hit('#go-date');
  assert.match(await p.innerText('#speech'),who==='ren'?/palm/:/song/);
  await hit('#next');assert.match(await p.innerText('#speech'),/kitty hoodie/);
  await snap('trip');
  console.log(w,who,'specific festival callback, wearable flowers and remembered top passed');
  await until('[data-reply=window]');await hit('[data-reply=window]');
  await hit('#log');
  assert.match(await p.innerText('.transcript'),/Share the view/);
  assert.doesNotMatch(await p.innerText('.transcript'),/ten minutes/);
  await hit('[data-jump="0"]');
  await hit('#fast');
  assert.equal(await p.locator('[data-reply=window]').count(),1,'never skip a choice');
  await hit('[data-reply=face]');
  assert.equal(await p.locator('#fast').count(),0,'new response is unread');
  await hit('#back-line');await hit('[data-reply=window]');
  await until('[data-reply=show]');
  assert.match(await p.innerText('#speech'),who==='ren'?/palm/:/rhythm/);
  await hit('[data-reply=show]');
  await until('#make-pin');await hit('#make-pin');
  assert.ok(await p.isDisabled('#give-pin'));
  for (const id of ['rose','pansy','sunflower']) await hit(`[data-bloom=${id}]`);
  assert.ok(await p.isEnabled('#give-pin'));
  await hit('[data-stem="1"]');await hit('[data-bloom=blue]');
  await snap('workshop');
  if (touch) await p.setViewportSize({width:h,height:w});
  await hit('#give-pin');
  await snap('corsage');
  assert.match(await p.innerText('#speech'),/tea rose/i);
  assert.equal(await p.locator('#lapel').getAttribute('data-flowers'),'rose,blue,sunflower');
  await p.reload({waitUntil:'domcontentloaded',timeout:30000});await ready();
  assert.equal(await p.locator('#lapel').getAttribute('data-flowers'),'rose,blue,sunflower');
  await until('[data-reply=match]');await snap('shore');await hit('[data-reply=match]');
  await until('#ending');await snap('end');
  assert.equal(await p.getAttribute('#ending','data-ending'),who==='ren'?'twice':'double');
  console.log('gift editing, pin, reload, matched ending passed');
  await hit('#postcard');
  const capture=()=>p.locator('#souvenir').evaluate(c=>c.toDataURL('image/jpeg',.65));
  const firstPic=await capture();
  assert.equal(await p.locator('#turn-print').count(),1,'read her note');
  await hit('#turn-print');
  assert.notEqual(firstPic===await capture(),true);
  await snap('letter');
  assert.match(await p.locator('#souvenir').getAttribute('aria-label'),who==='ren'?/ink all over/:/tapping your part/);
  const noteFile=p.waitForEvent('download');await hit('#save-pair');
  await (await noteFile).saveAs(resolve(out,who+'-'+w+'-letter.png'));
  await hit('#turn-print');
  assert.ok(firstPic===await capture());
  await hit('[data-print=platform]');
  assert.ok(await capture()!==firstPic,'different backdrop');
  assert.match(await p.locator('[data-print=platform]').evaluate(n=>getComputedStyle(n,'::after').content),/✓/);
  const nextPic=await capture();
  await hit('#switch-sides');
  assert.ok(await capture()!==nextPic,'swap pose');
  await hit('#dedication');await p.fill('#dedication','our little getaway');
  await snap('photo');
  const dl=p.waitForEvent('download');await hit('#save-pair');
  await (await dl).saveAs(resolve(out,who+'-'+w+'-pair.png'));
  await hit('#close');await hit('#memories');await snap('memories');
  const mem=who==='ren'?'twice':'double';
  await hit('[data-memory='+mem+']');await hit('#from-memory');
  assert.equal(await capture(),firstPic,'photo from the stored outfit');
  await hit('#close');await hit('#festival-tab');
  await hit('[data-memory]');await hit('#another');
  assert.equal(await p.getAttribute('body','data-screen'),'departure');
  console.log('postcard studio, gift, archive and another trip: ok');
  await p.close();
}
try {
  await journey(1366,768,false,'ren');
  if(!process.env.QUICK) {
    await journey(390,844,true,'leo');
    await journey(360,640,true,'ren');
    await journey(820,1180,true,'leo');
  }
  assert.deepEqual(errors,[]);
} finally { if(errors.length) console.error(errors); await browser.close(); }
