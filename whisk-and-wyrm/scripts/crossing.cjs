// Start from real shifts, no stage or inventory fixtures. Test optional Atlas actions.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const game=require('../core/bakery');
const base=process.env.BASE||pathToFileURL(resolve(__dirname,'../dist/index.html')).href;
const key='whisk-and-wyrm:v3:';
const faults=[];
async function inspect(browser,role){
  const touch=role==='dresser';
  const ctx=await browser.newContext({isMobile:touch,hasTouch:touch,reducedMotion:'reduce',viewport:touch?{width:390,height:844}:{width:1280,height:720}});
  const p=await ctx.newPage();p.setDefaultTimeout(6500);
  p.on('pageerror',e=>faults.push(e.message));p.on('console',m=>{if(m.type()==='error')faults.push(m.text());});
  await p.clock.install({time:new Date('2026-02-01T15:00:00Z')});await p.clock.pauseAt(new Date('2026-02-01T15:00:01Z'));
  await p.goto(base,{waitUntil:'domcontentloaded'});
  const click=async sel=>{const el=p.locator(sel+':visible').first();if(touch)await el.tap();else await el.click();};
  const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key+role);
  const modal=()=>p.locator('dialog[open]').innerText();
  assert.equal(await p.locator('.version').innerText(),'v0.3.0');
  await click(`[data-cmd=choose][data-arg=${role}]`);await click('#play');await click('#mail');
  await click('dialog [data-cmd=mail][data-arg=stock]');await click('#close');
  const sim=game.fresh(role);assert.ok(game.chooseMail(sim,'stock'));
  async function advanceTo(check){
    let ms=0;
    while(!check(sim)&&ms<1600000){game.advance(sim,50);ms+=50;}
    assert.ok(check(sim));await p.clock.fastForward(ms);
  }
  await advanceTo(s=>s.mode==='gate');assert.equal((await saved()).parcels,1);
  await advanceTo(s=>s.wins===6&&s.mode==='work');
  assert.equal(await p.locator('#stage').getAttribute('data-port'),'quay');
  await click('#calendar');assert.match(await modal(),/Pearl Quay/);
  await click('dialog [data-cmd=pin][data-arg="3"]');assert.match(await modal(),/Frostspire/);
  assert.ok(await p.locator('dialog [data-cmd=book]').isDisabled());await click('#close');
  await advanceTo(s=>s.wins===7&&s.mode==='work');await click('#profile');await click('dialog [data-arg=allies]');
  await click('dialog [data-cmd=ally][data-arg="6"]');assert.ok(game.befriend(sim,6));await click('#close');
  assert.ok(await p.locator('#ally .overseas').isVisible());
  await advanceTo(s=>s.wins===11&&s.mode==='fight');assert.match(await p.locator('#foe-name').innerText(),/Asterwing/);
  await p.reload({waitUntil:'domcontentloaded'});await click('#play');assert.deepEqual(await saved(),sim);
  await advanceTo(s=>s.wins===12&&s.mode==='work');
  await click('#calendar');await click('dialog [data-cmd=pin][data-arg="2"]');
  if(touch)await p.setViewportSize({width:844,height:390});
  await click('dialog [data-cmd=book]');assert.ok(game.book(sim,2));await click('#close');
  assert.deepEqual(await saved(),sim);
  await advanceTo(s=>s.wins===13&&s.mode==='work');
  assert.equal(await p.locator('#stage').getAttribute('data-port'),'hollow');
  await click('#profile');assert.deepEqual(await saved(),sim);
  console.log(role,'completed voyage, selected ally, mid-raid reload, 1-use return ticket',sim.level,sim.stamps,sim.parcels);
  await ctx.close();
}
(async()=>{const browser=await chromium.launch({args:['--disable-gpu']});try{
  await inspect(browser,'baker');await inspect(browser,'dresser');assert.deepEqual(faults,[]);
}finally{await browser.close();}})().catch(e=>{console.error(e,faults);process.exitCode=1;});
