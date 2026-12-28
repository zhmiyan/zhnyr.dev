// Optional Playwright acceptance test. No synthetic unlocks, materials or saves.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const g=require('../core/bakery');
const url=process.env.BASE||pathToFileURL(resolve(__dirname,'../dist/index.html')).href;
const errors=[];
(async()=>{
 const b=await chromium.launch({args:['--disable-gpu']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.clock.install({time:new Date('2026-01-01T12:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const tap=sel=>p.locator(sel+':visible').first().tap();
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('whisk-and-wyrm:v4:wood')));
  const stage=()=>p.locator('#stage').getAttribute('data-scene');
  const modal=()=>p.locator('dialog').innerText();
  const s=g.fresh('wood');
  const go=async check=>{
    let t=0;while(!check(s)&&t<2000000){g.advance(s,50);t+=50;}
    assert.ok(check(s));await p.clock.fastForward(t);
  };
  assert.ok(await p.locator('[data-cmd=choose][data-arg=wood]').isVisible(),'missing Woodmaker');
  await tap('[data-arg=wood]');await tap('#commons');await tap('dialog [data-cmd=lot][data-arg="2"]');
  await tap('dialog [data-cmd=focus]');g.focus(s,2);await tap('#close');
  await tap('#play');assert.match(await p.locator('#recipe').innerText(),/Oak acorn/);
  await go(x=>x.mode==='fight'&&x.fight.shield);assert.equal(await stage(),'fight');
  assert.equal(await p.locator('#skill').innerText(),'Owl strike');
  await tap('#profile');assert.deepEqual(await saved(),s);await p.reload({waitUntil:'domcontentloaded'});await tap('#play');
  assert.equal(await stage(),'fight');await go(x=>x.mode==='work'&&x.wins===1);
  await tap('#profile');await tap('dialog [data-arg=town]');assert.match(await modal(),/Forge/);
  assert.deepEqual(await saved(),s);assert.ok(s.construction[2]>0);
  await tap('dialog [data-cmd=history]');assert.match(await modal(),/Jamjaw/);
  await p.setViewportSize({width:844,height:390});await tap('#close');
  await go(x=>x.wins>=12&&g.settled(x)===6&&x.mode==='work');
  await tap('#controls [data-cmd=menu]');await tap('dialog [data-cmd=home]');await tap('#commons');
  assert.equal(await p.locator('dialog .lot.finished').count(),6);await tap('#close');
  await tap('[data-cmd=choose][data-arg=baker]');await tap('#commons');assert.equal(await p.locator('dialog .lot.finished').count(),0);
  await tap('#close');await tap('[data-arg=wood]');assert.deepEqual(await saved(),s);
  assert.deepEqual(errors,[]);console.log('Woodmaker: complete',s.level,s.goods,s.construction,s.receipts.length);
 }finally{await b.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1;});
