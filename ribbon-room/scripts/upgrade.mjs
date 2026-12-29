// Exercise real controls, switching only the HTML supplied at one private origin.
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:45172/ribbon-room/';
assert.ok(process.env.PRIOR,'Set PRIOR to the prior release HTML path');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--disable-gpu']});
try {
  const p=await browser.newPage({reducedMotion:'reduce'});
  p.setDefaultTimeout(30000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  let candidate=false;
  await p.route(base,r=>r.fulfill({path:candidate?resolve('dist/index.html'):process.env.PRIOR,contentType:'text/html'}));
  const ready=async()=>{await p.waitForSelector('body[data-ready]');await p.evaluate(()=>document.fonts.ready);};
  await p.goto(base);await ready();
  const data=()=>p.evaluate(()=>['ribbon-room:1','ribbon-room:lanterns:1'].map(k=>JSON.parse(localStorage.getItem(k))));
  assert.equal(await p.locator('#cafe').count(),0);
  assert.ok((await p.innerText('.brand')).includes('0.5.0'));
  await p.evaluate(()=>{
    const hit=s=>document.querySelector(s).click();
    hit('#dress-now');hit('[data-id=kitty]');hit('[data-color-id=mint]');hit('#save');
    hit('#cards');hit('[data-card=kitten]');hit('[data-clue=bows]');hit('[data-id=ears]');hit('#claim');hit('#close');
    hit('#go-date');hit('[data-who=ren]');
    for(let i=0;i<26 && !document.querySelector('#ending');i++)hit('#next,[data-reply]');
    hit('#replay');hit('#go-date');hit('[data-who=leo]');hit('#next');hit('#next');
  });
  const before=await data();
  assert.equal(before[0].book.length,1);assert.ok(before[0].stamps.kitten);
  assert.equal(Object.keys(before[1].endings).length,1);assert.equal(before[1].run.who,'leo');
  const speech=await p.innerText('#speech');
  candidate=true;await p.reload();await ready();
  const after=await data();
  assert.equal(await p.locator('#cafe').count(),1);
  assert.deepEqual(after[1].endings,before[1].endings);assert.deepEqual(after[1].run,before[1].run);
  assert.equal(await p.innerText('#speech'),speech);
  const hit=s=>p.locator(s).click();
  await hit('#leave');await hit('#leave');await hit('[data-slot=dresses]');await hit('[data-id=vow]');
  await hit('#go-date');await hit('#resume');await hit('#worn');
  assert.match(await p.getAttribute('dialog canvas','aria-label'),/Kitty hoodie/);
  const [studio,book]=await data();
  assert.deepEqual(studio.book,before[0].book);assert.deepEqual(studio.stamps,before[0].stamps);
  assert.deepEqual(book.run,before[1].run);assert.deepEqual(book.endings,before[1].endings);
  assert.match(studio.look,/vow$/);assert.deepEqual(errors,[]);
  console.log('atelier → café: real lookbook, stamp, earned ending and suspended date survived and kept the original clothes');
} finally {await browser.close();}
