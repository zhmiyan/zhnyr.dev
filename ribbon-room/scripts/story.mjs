import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const base = process.env.BASE || new URL('../dist/index.html',import.meta.url).href;
const out = resolve(process.env.QA_OUTPUT || 'dist/story-qa');
await mkdir(out,{ recursive:true });
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
const errors = [];
async function visit(width,height,touch=false,hash='') {
  const p = await browser.newPage({ viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:touch?'reduce':'no-preference' });
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  await p.goto(base+hash,{waitUntil:'domcontentloaded',timeout:30000});
  await p.waitForSelector('body[data-ready]',{ timeout:15000 });
  await p.evaluate(()=>document.fonts.ready);
  p.hit = sel => touch ? p.locator(sel).tap() : p.locator(sel).click();
  return p;
}
const check = async (p,name) => {
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const view = await p.evaluate(()=>{
    const root = document.querySelector('#story');
    const scope = root.hidden ? document.querySelector('.mast') : root;
    const offscreen = [...scope.querySelectorAll('button, h1, h2, p')].filter(n=> {
      const r=n.getBoundingClientRect();
      return r.width>0 && (r.left< -1 || r.right>innerWidth+1 || r.top< -1 || r.bottom>innerHeight+1);
    }).map(n=>n.id||n.textContent);
    const images = [...scope.querySelectorAll('img')];
    return {screen:document.body.dataset.screen,offscreen,unloaded:images.filter(n=>!n.naturalWidth).length};
  });
  if(name) await p.screenshot({path:resolve(out,name+'.jpg'),quality:92,animations:'disabled'});
  assert.deepEqual(view.offscreen,[],name||view.screen);
  assert.equal(view.unloaded,0);
};
try {
  // The helpers below are also used on touch devices.
  async function finish(page,replies,ending,prefix) {
    let stage = 0;
    for(let n=0;n<25;n++) {
      if(await page.locator('#ending').count()) break;
      const choices = await page.locator('[data-reply]').count();
      if(choices) {
        await check(page,prefix+'-choice'+stage);
        await page.hit(`[data-reply=${replies[stage++]}]`);
      } else {
        assert.equal(await page.locator('#next').count(),1,'the date should finish with a keepsake');
        await page.hit('#next');
      }
    }
    assert.equal(stage,replies.length);
    assert.equal(await page.locator('#ending').getAttribute('data-ending'),ending);
    await check(page,prefix+'-ending');
  }
  if (!process.env.TOUCH_ONLY) {
    const p = await visit(1366,768);
    const screen = () => p.getAttribute('body','data-screen');
    assert.equal(await screen(),'cover');
    const anim = await p.locator('#story').evaluate(n=>n.getAnimations({subtree:true}).map(a=>a.animationName));
    assert.ok(anim.includes('chapterIn'));
    await p.waitForTimeout(2150);
    await check(p,'chapter');
    await p.hit('#dress-now');
    assert.equal(await screen(),'dress');
    await p.hit('[data-id=kitty]');
    await p.hit('[data-color-id=mint]');
    await check(p,'fitting');
    await p.hit('#title-screen');
    await p.hit('#dress-now');
    assert.equal(await p.locator('[data-id=kitty]').getAttribute('aria-pressed'),'true');
    console.log('cinematic opening → dressing room, title replay: ok');
    await p.hit('#go-date');
    await check(p,'invites');
    assert.deepEqual(await p.locator('.letter strong').allTextContents(),['Rina','Lia']);
    await p.hit('[data-who=ren]');
    assert.equal(await screen(),'date');
    assert.match(await p.innerText('#speech'),/mint kitty hoodie/);
    await check(p,'rina');
    assert.equal(await p.locator('.hero').getAttribute('alt'),'Rina');
    await p.hit('#worn');
    assert.match(await p.locator('dialog canvas').getAttribute('aria-label'),/Kitty hoodie/);
    await p.hit('#close');
    await p.hit('#next'); await p.hit('#next');
    assert.equal(await p.locator('[data-reply]').count(),2);
    await p.hit('[data-reply=watch]');
    assert.match(await p.innerText('#speech'),/sunset/);
    await p.hit('#back-line');
    await p.hit('[data-reply=rescue]');
    const text = await p.innerText('#speech');
    assert.match(text,/tape/);
    await p.reload({waitUntil:'domcontentloaded',timeout:30000});
    await p.waitForSelector('body[data-ready]',{timeout:15000});
    assert.equal(await p.innerText('#speech'),text);
    console.log('chosen outfit, reactions, alternate reply and reload: ok');
    await finish(p,['wish','stay'],'lantern','ren');
    await p.hit('#memories');
    await check(p,'gallery');
    assert.equal(await p.locator('[data-memory]').count(),1);
    await p.hit('[data-memory=lantern]');
    assert.match(await p.innerText('dialog'),/handwriting/);
    await p.hit('#close');
    await p.hit('#leave');
    await p.hit('#replay');
    await p.hit('[data-id=moto]');
    await p.hit('#go-date');await p.hit('[data-who=leo]');
    assert.match(await p.innerText('#speech'),/moto jacket/);
    await check(p,'lia');
    assert.equal(await p.locator('.hero').getAttribute('alt'),'Lia');
    await finish(p,['portrait','joke','print'],'sugar','lia');
    await p.hit('#memories');
    await p.reload({waitUntil:'domcontentloaded',timeout:30000});
    await p.waitForSelector('body[data-ready]',{timeout:15000});
    assert.equal(await p.locator('[data-memory]').count(),2);
    await p.hit('[data-memory=lantern]');
    assert.match(await p.locator('dialog canvas').getAttribute('aria-label'),/Kitty hoodie/);
    await p.hit('#close');
    console.log('two routes, endings, replay and independent outfit keepsakes: ok');
    await p.close();
  }
  for(const [width,height,tag] of [[390,844,'phone'],[360,640,'small'],[820,1180,'tablet']]) {
    const t=await visit(width,height,true);
    assert.equal(await t.locator('#story').evaluate(n=>n.getAnimations({subtree:true}).length),0);
    await check(t,tag+'-intro');
    await t.hit('#dress-now');
    await t.hit('[data-id=milk]');
    await check(t,tag+'-dress');
    await t.hit('#go-date');
    await check(t,tag+'-invite');
    await t.hit('[data-who=leo]');
    assert.match(await t.innerText('#speech'),/lace-up vest/);
    await check(t,tag+'-hello');
    for(let i=0;i<3;i++) await t.hit('#next');
    await check(t,tag+'-reply');
    await t.hit('#leave');
    await t.hit('#resume');
    assert.equal(await t.locator('[data-reply]').count(),2);
    await t.setViewportSize({width:height,height:width});
    await check(t,tag+'-wide');
    await finish(t,['together','confess','keep'],'dance',tag);
    await t.hit('#memories');
    await check(t,tag+'-memories');
    await t.hit('#leave');
    await t.hit('#replay');
    await t.hit('#go-date');
    await check(t,tag+'-new');
    await t.hit('[data-who=ren]');
    await t.setViewportSize({width,height});
    await finish(t,['watch','map','slow'],'bookmark',tag+'-ren');
    await t.close();
    console.log(tag,'touch + rotation, resume and both dates: ok');
  }
  const shared = await visit(390,844,true,'#v1.peach.curls~sky.kitty.tulle.ballet.ears.hex.moon');
  await shared.hit('#try-shared');
  await shared.hit('#go-date'); await shared.hit('[data-who=ren]');
  assert.match(await shared.innerText('#speech'),/kitty hoodie/);
  await shared.setViewportSize({width:390,height:928});
  const joined = await shared.evaluate(()=> document.querySelector('.hero').getBoundingClientRect().bottom >=
    document.querySelector('.dialogue').getBoundingClientRect().top);
  assert.ok(joined,'on tall phones the portrait must extend behind the text box');
  await shared.close();
  console.log('direct outfit link → date: ok');
  assert.deepEqual(errors,[]);
} finally {
  if(errors.length) console.error(errors);
  await browser.close();
}
