import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const base = process.env.BASE || new URL('../dist/index.html', import.meta.url).href;
const out = resolve(process.env.QA_OUTPUT || 'dist/qa');
await mkdir(out,{recursive:true});
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_EXECUTABLE_PATH });
const errors = [];
const open = async (width,height,touch = false) => {
  const page = await browser.newPage({ viewport:{width,height},hasTouch:touch,isMobile:touch });
  page.on('pageerror',e => errors.push(String(e)));
  page.on('console',m => { if(m.type()==='error') errors.push(m.text()); });
  page.setDefaultTimeout(6500);
  await page.goto(base,{ waitUntil:'domcontentloaded',timeout:30000 });
  await page.locator('body[data-ready]').waitFor({timeout:15000});
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#dress-now').click();
  return page;
};
const photo = page => page.locator('#stage').evaluate(c => c.toDataURL('image/jpeg',.61));
const snap = (p,id) => p.screenshot({path:resolve(out,id+'.png'),animations:'disabled'});
try {
  if (!process.env.TOUCH_ONLY) {
    const page = await open(1340,832);
    const exposed = await page.locator('#items [data-id=sailor] canvas').evaluate(c=>{
      const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let count=0;
      for(let i=c.width*100*4;i<pixels.length;i+=4) {
        const [r,g,b,a] = pixels.subarray(i,i+4);
        if(a>150 && r>225 && r>g+15 && g>b+7) count++;
      }
      return count;
    });
    assert.ok(exposed<90,'the wardrobe icon should crop away the doll’s arms: '+exposed);
    await snap(page,'studio');
    const start = await photo(page);
    await page.locator('[data-id=kitty]').click();
    assert.notEqual(await photo(page) === start, true, 'a hoodie must change the visible scene');
    await page.locator('#undo').click();
    assert.ok(await photo(page) === start,'undo should restore the exact scene');
    console.log('try on and undo: pass');
    const hit = selector => page.locator(selector).click();
    await hit('#redo');
    const kitty = await photo(page);
    await hit('[data-color-id=mint]');
    assert.ok(kitty !== await photo(page));
    await hit('#lock');
    await hit('#shuffle');
    assert.equal(await page.locator('#items [aria-pressed=true]').getAttribute('data-id'),'kitty');
    assert.equal(await page.locator('[data-color-id=mint]').getAttribute('aria-pressed'),'true');
    await hit('[data-slot=hair]');
    await hit('[data-tone=walnut]');
    await hit('[data-color-id=sky]');
    await snap(page,'dyed');
    await hit('[data-slot=pals]');
    await hit('#remove');
    assert.equal(await page.locator('#items [aria-pressed=true]').count(),0);
    await hit('#reset');
    assert.ok(await photo(page) === start);
    console.log('dye, lock, shuffle, tone, remove and reset: pass');
    await hit('[data-slot=tops]');
    await hit('[data-id=moto]');
    const saved = await photo(page);
    await hit('#save'); await hit('#save');
    await hit('#shuffle');
    await page.reload({waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForSelector('body[data-ready]');
    await hit('#book');
    assert.equal(await page.locator('.saved').count(),1);
    await hit('.saved .try');
    assert.ok(saved === await photo(page));
    await hit('#photo');
    const link = await page.locator('#share').inputValue();
    assert.ok(link.includes('#v1.') && link.includes('moto'));
    const download = page.waitForEvent('download');
    await hit('#download');
    const image = await download;
    await image.saveAs(resolve(out,'outfit.png'));
    await hit('#close');
    await hit('#reset');
    await page.goto(base+'#'+link.split('#')[1]);
    await hit('#try-shared');
    assert.ok(saved === await photo(page));
    await hit('#book'); await hit('.forget'); await hit('#confirm');
    assert.equal(await page.locator('.saved').count(),0);
    await hit('#close');
    console.log('local book, PNG download, URL try-on and deletion: pass');
    await hit('#cards');
    await hit('[data-card=picnic]');
    assert.ok(!await page.locator('#claim').isEnabled());
    for (const [slot,id] of [['tops','daisy'],['pals','bun'],['scenes','picnic']]) {
      await hit('[data-clue='+slot+']');
      await hit('[data-id='+id+']');
    }
    await snap(page,'challenge');
    await hit('#claim');
    await hit('#close');
    await hit('#shuffle');
    await page.reload({waitUntil:'domcontentloaded',timeout:30000});
    await hit('#cards');
    assert.equal(await page.locator('#wins').textContent(),'1/12');
    await hit('[data-card=picnic]');
    assert.match(await page.locator('#stage').getAttribute('aria-label'),/Daisy day.*Biscuit.*Petal park/);
    console.log('earn, keep and wear a style stamp: pass');
  }
  async function fit(p,tag) {
    await p.evaluate(() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    await snap(p,tag);
    const info = await p.evaluate(() => {
      const doc=document.documentElement;
      const sizes = Array.from(document.querySelectorAll('.tile,.tab,.swatch,.tools button')).map(n=>[n.offsetWidth,n.offsetHeight]);
      const clipped = [...document.querySelectorAll('.tile,.tab,.swatch,.tools button')].filter(n=>n.scrollHeight>n.clientHeight+1 || n.scrollWidth>n.clientWidth+1).map(n=>n.textContent);
      const mirror = document.querySelector('#mirror');
      return { tag:[innerWidth,innerHeight], overflow:[doc.scrollWidth-innerWidth,doc.scrollHeight-innerHeight],
        clipped, smallest:[Math.min(...sizes.map(s=>s[0])),Math.min(...sizes.map(s=>s[1]))], stage:[mirror.clientWidth,mirror.clientHeight] };
    });
    console.log(tag,JSON.stringify(info));
    assert.ok(info.overflow.every(o => o<=1),tag+' overflow');
    assert.deepEqual(info.clipped,[]);
    assert.ok(info.smallest[0]>=40 && info.smallest[1]>=43,tag+' hit areas');
  }
  for (const [name,width,height] of [['phone',390,844],['tablet',820,1180],['small',360,640]]) {
    const p = await open(width,height,true);
    const tap = target => p.locator(target).tap();
    await fit(p,name);
    await tap('[data-slot=hair]');
    await tap('[data-id=puffs]');
    await tap('[data-tone=amber]');
    await fit(p,name+'-hair');
    await tap('#cards'); await tap('[data-card=kitten]');
    await tap('[data-clue=tops]'); await tap('[data-id=kitty]');
    await tap('[data-clue=bows]'); await tap('[data-id=ears]');
    await fit(p,name+'-task');
    await p.setViewportSize({width:height,height:width});
    await fit(p,name+'-wide');
    await tap('#claim'); await tap('#close');
    await tap('[data-slot=hair]');
    await fit(p,name+'-wide-hair');
    await tap('#shuffle'); await tap('#save'); await tap('#book');
    assert.equal(await p.locator('.saved').count(),1);
    await p.close();
  }
  assert.deepEqual(errors,[]);
} finally {
  if(errors.length) console.error(errors);
  await browser.close();
}
