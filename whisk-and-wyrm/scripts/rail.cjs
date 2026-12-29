// Play from an empty shop; no test hooks, inventory injections or direct in-page mutations.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
const fs=require('node:fs/promises'),g=require('../core/bakery');
const url=process.env.BASE||pathToFileURL(resolve(__dirname,'../dist/index.html')).href;
const errors=[];
async function ride(browser,mobile){
  const c=await browser.newContext({hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference',
    viewport:mobile?{width:390,height:844}:{width:1320,height:748}});
  const p=await c.newPage();p.setDefaultTimeout(11500);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.clock.install({time:new Date('2026-01-01T12:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  const tap=selector=>p.locator(selector+':visible').first()[mobile?'tap':'click']();
  const cmd=(name,id)=>tap(`dialog[open] [data-cmd=${name}]`+(id===undefined?'':`[data-arg="${id}"]`));
  const data=key=>p.locator('#stage').getAttribute('data-'+key);
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('whisk-and-wyrm:v6:coder')));
  const s=g.fresh('coder');
  async function go(check,extra=0){
    let ms=0;while(!check(s)&&ms<4000000){g.advance(s,50);ms+=50;}
    assert.ok(check(s));g.advance(s,extra);if(ms+extra)await p.clock.fastForward(ms+extra);
    assert.equal(await data('scene'),s.mode);
  }
  async function download(id){
    await p.waitForFunction(()=>document.querySelector('#postcard')?.naturalWidth===1200,null,{polling:80});
    const before=await saved(),a=p.locator('#print-card');
    const img=await p.locator('#postcard').getAttribute('src');assert.match(img,/^data:image\/png;base64,/);
    assert.equal(await a.getAttribute('href'),img);
    const [file]=await Promise.all([p.waitForEvent('download'),tap('#print-card')]);
    assert.ok(file.suggestedFilename().includes(g.rail.riders[id].name));
    const bytes=await fs.readFile(await file.path());assert.ok(bytes.length>10000);
    assert.ok(bytes.equals(Buffer.from(img.split(',')[1],'base64')));
    if(process.env.QA_OUTPUT)await file.saveAs(resolve(process.env.QA_OUTPUT,`${mobile?'phone':'pc'}-${file.suggestedFilename()}`));
    assert.deepEqual(await saved(),before);return bytes;
  }
  await p.goto(url,{waitUntil:'domcontentloaded'});
  assert.ok(await p.locator('#rail').isVisible(),'Missing Cloudrail on the title screen');
  assert.equal(await p.locator('.version').innerText(),'v1.1.0');
  await tap('[data-cmd=choose][data-arg=coder]');await tap('#rail');
  assert.match(await p.locator('dialog').innerText(),/0\/15/);
  await cmd('route',3);assert.ok(await p.locator('[data-cmd=seat]').isDisabled());
  await cmd('route',1);await cmd('pass',6);await cmd('seat');assert.ok(g.rail.reserve(s,6));
  await tap('#close');await tap('#play');await go(x=>x.level===2,1950);
  assert.equal(await data('line'),'peach');assert.ok(await p.locator('#passenger').isVisible());
  await tap('#speech');assert.ok(await p.locator('[data-cmd=seat]').isDisabled());
  await p.clock.fastForward(10000);assert.deepEqual(await saved(),s);await tap('#close');
  await go(x=>x.level===5,1800);assert.equal(await data('line'),'sea');
  assert.match(await p.locator('#guest-name').innerText(),/Pebble/);
  await tap('#speech');await p.reload({waitUntil:'domcontentloaded'});await tap('#play');
  assert.deepEqual(await saved(),s);assert.equal(await data('line'),'sea');
  await go(x=>x.level===8,2200);assert.equal(await data('line'),'pine');
  if(mobile){await tap('#controls [data-cmd=menu]');await cmd('rail');}else await p.keyboard.press('r');
  await cmd('route',1);await cmd('pass',6);assert.equal(s.rail.seat,-1);
  const first=await download(6);
  if(mobile){await p.setViewportSize({width:844,height:390});assert.ok(first.equals(await download(6)));}
  await tap('#close');await go(x=>x.wins===4&&x.mode==='work');assert.equal(s.rail.lead,0);
  await p.keyboard.press('r');await cmd('route',1);await cmd('pass',6);await cmd('conduct');assert.ok(g.rail.conduct(s,6));
  assert.deepEqual(await saved(),s);await tap('#close');
  await go(x=>x.mode==='fight'&&x.fight.called);await p.keyboard.press('r');assert.deepEqual(await saved(),s);
  await cmd('route',0);assert.ok(await p.locator('[data-cmd=conduct]').isDisabled());
  await p.reload({waitUntil:'domcontentloaded'});await tap('#play');assert.deepEqual(await saved(),s);
  await go(x=>x.star.active&&x.mode==='work'&&x.level%10===2);assert.equal(await data('line'),'');
  await go(x=>x.rail.aurora&&x.level%10===5,1200);assert.equal(await data('line'),'aurora');
  assert.match(await p.locator('#guest-name').innerText(),/Sapphire/);
  if(mobile)await p.setViewportSize({width:360,height:640});
  await go(x=>x.star.clears>=3&&x.rail.aurora&&x.mode==='gate');
  await p.keyboard.press('r');assert.deepEqual(await saved(),s);assert.ok(s.rail.rides.every(n=>n>=3));
  await cmd('route',3);await cmd('pass',13);await cmd('conduct');assert.ok(g.rail.conduct(s,13));
  const gold=await download(13);assert.ok(!gold.equals(first));
  await p.reload({waitUntil:'domcontentloaded'});await tap('#play');assert.deepEqual(await saved(),s);
  await p.keyboard.press('r');await cmd('route',3);await cmd('pass',13);assert.ok(gold.equals(await download(13)));
  console.log(mobile?'Touch':'Desktop',s.level,s.star.clears,'festivals, 15 gold cards, reservation, conductor, reload, PNG:',first.length,gold.length);
  await c.close();
}
(async()=>{const b=await chromium.launch({args:['--disable-gpu']});try{
  await ride(b,false);await ride(b,true);assert.deepEqual(errors,[]);
}finally{await b.close();}})().catch(e=>{console.error(e,errors);process.exitCode=1;});
