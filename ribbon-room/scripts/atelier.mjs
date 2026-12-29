import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { cards, decode } from '../core/studio.js';

const out=resolve(process.env.QA_OUTPUT||'dist/qa');
const file=pathToFileURL(resolve('dist/index.html')).href;
const base=process.env.BASE||file;
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--disable-gpu']});
const errors=[];
async function visit(w,h,touch=false) {
  const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,
    reducedMotion:touch?'reduce':'no-preference'});
  p.setDefaultTimeout(16000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const ready=async()=>{await p.waitForSelector('body[data-ready]',{timeout:30000});await p.evaluate(()=>document.fonts.ready);};
  const refresh=async()=>{await p.reload({waitUntil:'domcontentloaded',timeout:40000});await ready();};
  const hit=s=>touch?p.locator(s).tap():p.locator(s).click();
  const data=()=>p.evaluate(()=>['ribbon-room:1','ribbon-room:lanterns:1'].map(k=>JSON.parse(localStorage.getItem(k))));
  const pixels=(s='#stage')=>p.locator(s).evaluate(c=>c.toDataURL('image/jpeg',.64));
  const snap=async tag=>{
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await p.screenshot({path:resolve(out,w+'-'+tag+'.jpg'),animations:'disabled',quality:94});
  };
  const fit=async()=>{
    const bad=await p.evaluate(()=>[...document.querySelectorAll('#game button,#heading,.name')].filter(n=>{
      const r=n.getBoundingClientRect();if(!r.width)return false;
      return r.left< -1 || r.top< -1 || r.bottom>innerHeight+1 || r.right>innerWidth+1 ||
        n.scrollWidth>n.clientWidth+1 || (n.id!=='title-screen' && n.scrollHeight>n.clientHeight+1); // tilted logo bleeds vertically
    }).map(n=>[n.id||n.textContent,n.clientWidth,n.scrollWidth]));
    assert.deepEqual(bad,[],w+' clip: '+JSON.stringify(bad));
  };
  const download=async (selector,kind)=>{
    const pending=p.waitForEvent('download');await hit(selector);
    await (await pending).saveAs(resolve(out,w+'-'+kind+'.png'));
  };
  if(process.env.SHELF){
    await p.goto(process.env.SHELF,{waitUntil:'domcontentloaded',timeout:40000});
    await hit('.shelf-games a[href="/ribbon-room/"]');await p.waitForURL(base);
  } else await p.goto(base,{waitUntil:'domcontentloaded',timeout:40000});
  await ready();
  assert.match(await p.innerText('.brand'),/0[.]6[.]0/);
  await hit('#dress-now');
  assert.equal(await p.locator('.tab').count(),8);
  for (const [k,id] of [['tops','tux'],['bottoms','tailored'],['shoes','oxford'],['scenes','roof']]) {
    await hit(`[data-slot=${k}]`);await hit('#rack-page');await fit();await hit(`[data-id=${id}]`);
    if (k==='tops') {
      await hit('[data-color-id=ink]');await fit();
      assert.equal(await p.locator('#match-set').count(),1);
      await hit('#match-set');
      assert.match(await p.getAttribute('#stage','aria-label'),/Star tux, Suit shorts, Oxfords/);
      assert.equal(decode((await data())[0].look).dye.tops,'ink');await hit('#undo');
      assert.match(await p.getAttribute('#stage','aria-label'),/Star tux, Cherry plaid/);
    }
  }
  // The low oval stand sits beneath the feet in every repurposed story scene.
  const stand=()=>p.locator('#stage').evaluate(c=>Array.from(c.getContext('2d').getImageData(c.width/2,905,40,4).data));
  const floor=await stand();await hit('[data-id=dome]');
  assert.ok(JSON.stringify(floor)===JSON.stringify(await stand()),'missing figure stand');
  await hit('[data-id=roof]');
  await snap('suit');const suit=await pixels();await hit('#save');
  await hit('[data-slot=dresses]');await hit('[data-id=midnight]');await fit();
  assert.doesNotMatch(await p.getAttribute('#stage','aria-label'),/Star tux|Suit shorts/);
  await snap('gala');const party=await pixels();assert.ok(party!==suit);
  await hit('[data-color-id=lilac]');assert.ok(await pixels()!==party);
  await hit('#remove');assert.ok(await pixels()===suit,'return to exact separates');
  await hit('#undo');await hit('#rack-page');await hit('[data-id=sakura]');
  await hit('[data-slot=hair]');await hit('[data-tone=walnut]');await hit('[data-slot=dresses]');
  await snap('day');await hit('#save');await hit('#photo');
  const link=await p.inputValue('#share');const code=link.split('#')[1];
  assert.equal(decode(code).dresses,'sakura');await download('#download','sakura');
  await hit('#close');await hit('#reset');const plain=await pixels();await p.goto(base+'#'+code);
  await p.waitForSelector('#try-shared');assert.ok(await pixels()===plain);
  await hit('#try-shared');assert.match(await p.getAttribute('#stage','aria-label'),/Sakura/);
  await hit('#undo');assert.ok(plain===await pixels());await hit('#redo');
  await hit('#cards');await hit('[data-card=orbit]');
  for(const [key,id] of Object.entries(cards.find(c=>c.id==='orbit').needs)) {
    await hit(`[data-clue=${key}]`);await hit(`[data-id=${id}]`);
  }
  await snap('challenge');await fit();
  if(touch) {
    await p.setViewportSize({width:h,height:w});await fit();await snap('wide');
    await p.setViewportSize({width:w,height:h});
  }
  await hit('#claim');await hit('#close');await hit('#save');await refresh();
  assert.equal((await data())[0].book.length,3);assert.equal((await data())[0].stamps.orbit,(await data())[0].look);
  console.log(w,'wardrobe, dye, matching stamp, sharing, undo and reload ok');
  await hit('#book');
  assert.equal(await p.locator('.love').count(),3);
  await hit('.saved:first-child .love');await hit('.saved:first-child .rename');
  await p.fill('#look-name','Written in the stars');await p.press('#look-name','Enter');
  await hit('#favorites');assert.equal(await p.locator('.saved').count(),1);
  await hit('#close');await refresh();await hit('#book');await hit('#favorites');
  assert.equal(await p.innerText('.rename'),'Written in the stars');
  await hit('#looks');await snap('book');await hit('#strip');
  assert.ok(await p.isDisabled('#make-strip'));
  for(const i of [3,2,1])await hit(`.pickLook:nth-child(${i})`);
  await hit('#make-strip');await snap('strip');await download('#save-strip','strip');
  await hit('#close');
  console.log(w,'renamed favorite, reload and photo strip ok');
  if(!touch || w===390) {
    const who=touch?'leo':'ren';
    await hit('#go-date');await hit(`[data-who=${who}]`);
    assert.match(await p.innerText('#speech'),/midnight dress/i);
    for(let i=0;i<26 && !(await p.locator('#ending').count());i++) {
      const move=await p.locator('[data-reply]').count()?'[data-reply]':'#next';
      await p.locator(move).first().evaluate(n=>n.click());
    }
    await hit('#postcard');
    assert.equal(await p.locator('#keep-print').count(),1);
    await hit('[data-print=market]');await hit('#switch-sides');await p.fill('#dedication','Glow with me');
    await hit('#keep-print');const paired=await pixels('#souvenir');
    assert.ok(await p.isDisabled('#keep-print'));await hit('#close');await hit('#replay');
    const journal=(await data())[1].endings;
    await hit('#reset');await refresh();await hit('#book');await hit('#prints');
    await hit('.printPage .try');assert.equal(await p.inputValue('#dedication'),'Glow with me');
    assert.ok(paired===await pixels('#souvenir'),'photo after reload');
    await hit('#restyle');assert.ok(paired!==await pixels('#souvenir'));
    await hit('#keep-print');await snap('couple');await hit('#close');
    await hit('#book');await hit('#prints');assert.equal(await p.locator('.printPage').count(),2);
    await hit('.printPage:first-child .forget');await hit('#confirm');
    assert.equal(await p.locator('.printPage').count(),1);assert.deepEqual((await data())[1].endings,journal);
    console.log(w,'date greeting, keepsake, photo re-style and first memory protection ok');
  }
  await p.close();
}
try {
  await visit(1366,768);
  if(!process.env.QUICK) for(const [w,h] of [[390,844],[360,640],[820,1180]]) await visit(w,h,true);
  assert.deepEqual(errors,[]);
} finally { if(errors.length)console.error(errors);await browser.close(); }
