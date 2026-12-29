// A browser journey, driven by real controls and the same clock as the pure rules.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const g=require('../core/bakery');
const base=process.env.BASE||pathToFileURL(resolve(__dirname,'../dist/index.html')).href;
const errors=[];
async function play(b,touch){
  const c=await b.newContext({hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference',
    viewport:touch?{width:390,height:844}:{width:1280,height:720}});
  const p=await c.newPage();p.setDefaultTimeout(10000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.clock.install({time:new Date('2026-01-01T12:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  const tap=async sel=>{const el=p.locator(sel+':visible').first();if(touch)await el.tap();else await el.click();};
  const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('whisk-and-wyrm:v6:coder')));
  const s=g.fresh('coder');
  async function go(check,extra=0){
    let ms=0;while(!check(s)&&ms<4200000){g.advance(s,50);ms+=50;}
    assert.ok(check(s));g.advance(s,extra);if(ms+extra)await p.clock.fastForward(ms+extra);
    assert.equal(await p.locator('#stage').getAttribute('data-scene'),s.mode);
  }
  await p.goto(base,{waitUntil:'domcontentloaded'});
  assert.equal(await p.locator('.version').innerText(),'v1.1.0');
  await tap('[data-cmd=choose][data-arg=coder]');await tap('#festival');
  assert.match(await p.locator('dialog').innerText(),/0\/12/);
  await tap('dialog [data-cmd=crew]');await tap('[data-cmd=invite][data-arg=wood]');g.invite(s,'wood');
  await tap('#close');await tap('#play');await go(x=>x.mode==='work',3100);
  assert.match(await p.locator('#recipe').innerText(),/Spark bit/);
  await tap('#controls [data-cmd=menu]');await tap('[data-cmd=quiet]');
  assert.ok(await p.locator('#wake').isVisible());assert.equal(await p.locator('#task').isVisible(),false);
  await go(x=>x.mode==='fight'&&x.fight.drone===2);await tap('#wake');assert.equal(await p.locator('#skill').innerText(),'Star loop');
  assert.ok(await p.locator('#drone').isVisible());
  await go(x=>x.wins===1&&x.mode==='fight'&&x.fight.helper==='wood');
  assert.ok(await p.locator('#helper').isVisible());await tap('#team');assert.deepEqual(await save(),s);
  await tap('#close');await go(x=>x.star.active&&x.mode==='work',4000);
  assert.equal(await p.locator('#stage').getAttribute('data-port'),'festival');
  await tap('#calendar');assert.ok(await p.locator('.sea').isVisible());await tap('#close');
  await go(x=>x.mode==='fight'&&x.fight.phase===2);assert.match(await p.locator('#foe-name').innerText(),/Vesper/);
  await tap('#profile');assert.deepEqual(await save(),s);await p.reload({waitUntil:'domcontentloaded'});await tap('#play');
  assert.deepEqual(await save(),s);await go(x=>x.mode==='won',4500);
  assert.ok(await p.locator('#story').isVisible());assert.equal(s.star.clears,1);
  await go(x=>x.mode==='work',1600);assert.equal(await p.locator('#story').isVisible(),false);
  await tap('#team');assert.deepEqual(await save(),s);await tap('dialog [data-cmd=festival]');
  await tap('[data-cmd=decorate][data-arg=off]');g.decorate(s,'off');
  await tap('dialog [data-cmd=replay]');assert.ok(await p.locator('#story').isVisible());
  if(touch)await p.setViewportSize({width:844,height:390});
  await p.clock.fastForward(16500);await tap('#return');assert.deepEqual(await save(),s,'replay cannot grant another victory');
  await tap('#close');await go(x=>x.star.clears>=3&&x.mode==='work');
  await tap('#controls [data-cmd=menu]');await tap('dialog [data-cmd=festival]');
  await tap('[data-cmd=decorate][data-arg=stars]');g.decorate(s,'stars');await tap('#close');
  await p.reload({waitUntil:'domcontentloaded'});await tap('#play');assert.deepEqual(await save(),s);
  assert.equal(await p.locator('#stage').getAttribute('data-flair'),'stars');
  console.log(touch?'touch':'desktop',s.level,s.star.clears,s.star.bonds,'replay, rotation, save and decorations OK');
  await c.close();
}
(async()=>{const b=await chromium.launch({args:['--disable-gpu']});try{
  await play(b,false);await play(b,true);assert.deepEqual(errors,[]);
}finally{await b.close();}})().catch(e=>{console.error(e,errors);process.exitCode=1;});
