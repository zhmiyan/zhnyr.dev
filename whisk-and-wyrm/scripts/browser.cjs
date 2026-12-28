// Optional end-to-end check. Install Playwright in a scratch directory and set NODE_PATH.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const g=require('../core/bakery.js');
const base=process.env.BASE||pathToFileURL(resolve(__dirname,'../dist/index.html')).href;
const errors=[];
const key='whisk-and-wyrm:v2:';
async function launch(browser,touch){
  const ctx=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:720},
    isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  const page=await ctx.newPage();page.setDefaultTimeout(9000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  await page.clock.install({time:new Date('2026-01-01T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  const click=async (cmd,arg)=>{
    const scope=await page.locator('dialog[open]').count()?'dialog[open] ':'';
    const el=page.locator(`${scope}[data-cmd="${cmd}"]${arg===undefined?'':`[data-arg="${arg}"]`}:visible`).first();
    if(touch)await el.tap();else await el.click();
  };
  const save=role=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key+role);
  const scene=()=>page.locator('#stage').getAttribute('data-scene');
  const view=()=>page.locator('body').innerText();
  const move=async ms=>{await page.clock.fastForward(ms);};
  if(process.env.SHELF){
    await page.goto(process.env.SHELF,{waitUntil:'domcontentloaded'});
    const link=page.locator('a[href="/whisk-and-wyrm/"]');assert.equal(await link.count(),1);
    await link.click();await page.waitForURL(base);
  }else await page.goto(base,{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('.version').innerText(),'v0.2.0');
  await page.evaluate(()=>document.fonts.ready);
  return {ctx,page,click,save,scene,move,view};
}
async function play(browser){
  const {ctx,page,click,save,scene,move,view}=await launch(browser,false);
  await page.keyboard.press('Space');assert.equal(await scene(),'work');
  await move(24900);assert.match(await view(),/Crumb/);
  await move(13800);assert.match(await view(),/market rush/i);
  await move(21500);assert.match(await view(),/Jamjaw is at the gate/);
  await move(5000);assert.equal(await scene(),'gate');
  await move(5000);assert.equal(await scene(),'fight');
  await move(4800);assert.ok(await page.locator('#echo').isVisible());
  await move(14000);assert.equal(await scene(),'won');
  assert.match(await view(),/Jelly bean/);
  await move(6000);assert.equal(await scene(),'work');assert.match(await view(),/Day 2/);
  await move(1705000);await page.keyboard.press('j');
  const actual=await save('baker'), expected=g.fresh();g.advance(expected,1800000);
  assert.deepEqual(actual,expected);
  console.log('30m from a single start:',actual.level,actual.wins,actual.mode);
  assert.ok(actual.wins>6);
  await move(120000);await click('close');assert.deepEqual(await save('baker'),actual);
  await click('journal');await click('perk','power');await click('journal','allies');
  if(actual.mode!=='fight')await click('ally','1');
  await click('close');await click('inventory');await click('equip','4');await click('inventory','pantry');
  assert.match(await page.locator('dialog').innerText(),/restocks/);await page.keyboard.press('Escape');
  const customized=await save('baker');assert.equal(customized.perk,'power');assert.equal(customized.preferred,4);
  if(actual.mode!=='fight')assert.equal(customized.ally,1);
  await page.reload({waitUntil:'domcontentloaded'});await click('play');
  assert.deepEqual(await save('baker'),customized);
  // Headless shells can keep both tabs visible. Drive visibility deterministically,
  // but require the real client event handler, saved simulation and report.
  async function visibility(hidden){
    await page.evaluate(value=>{
      Object.defineProperty(document,'hidden',{configurable:true,value});
      document.dispatchEvent(new Event('visibilitychange'));
    },hidden);
  }
  await visibility(true);await move(600000);await visibility(false);
  const returned=await save('baker');g.advance(customized,600000);assert.deepEqual(returned,customized);
  assert.match(await view(),/While away/);
  await click('menu');await visibility(true);await move(60000);await visibility(false);
  await click('close');assert.deepEqual(await save('baker'),returned);
  await click('menu');await click('home');await move(60000);assert.deepEqual(await save('baker'),returned);
  await ctx.close();
}
async function touchPlay(browser){
  const {ctx,page,click,save,scene,move,view}=await launch(browser,true);
  await click('choose','dresser');await click('play');await move(3200);
  assert.match(await view(),/Sun bow/);await click('speed');
  await move(32600);assert.equal(await scene(),'fight');
  const mid=await save('dresser');assert.equal(mid.mode,'fight');
  await page.setViewportSize({width:844,height:390});await page.reload({waitUntil:'domcontentloaded'});
  await click('play');assert.deepEqual(await save('dresser'),mid);
  await move(14600);assert.match(await view(),/Day 2/);
  await click('menu');await click('sound');await click('sound');await click('guide');
  assert.match(await page.locator('dialog').innerText(),/8 hours/);
  await click('menu');await click('reset');await click('menu');await click('home');
  await click('choose','baker');await click('play');assert.match(await view(),/Butter roll/);
  await move(4500);const kept=await save('baker');assert.ok(kept.baked);
  await click('menu');await click('home');await click('choose','dresser');await click('menu');
  await click('reset');await click('erase');assert.equal(await scene(),'home');
  assert.deepEqual(await save('dresser'),g.fresh('dresser'));assert.deepEqual(await save('baker'),kept);
  console.log('touch: 2x, fight reload, rotation, independent reset OK');await ctx.close();
}
(async()=>{
  const browser=await chromium.launch({args:['--disable-gpu']});
  try{await play(browser);await touchPlay(browser);assert.deepEqual(errors,[]);console.log('browser checks passed',base);}
  finally{await browser.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1;});
