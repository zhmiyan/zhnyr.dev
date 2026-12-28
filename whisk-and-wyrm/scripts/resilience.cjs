// Run on a disposable browser context, using real slot writes and an injected preference fault.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
const g=require('../core/bakery');
const base=process.env.BASE||pathToFileURL(resolve(__dirname,'../dist/index.html')).href;
const key=`whisk-and-wyrm:v${g.fresh().revision}:baker`;
const errors=[];
(async()=>{
 const b=await chromium.launch({args:['--disable-gpu']});
 try{
  const ctx=await b.newContext({viewport:{width:360,height:640},reducedMotion:'reduce',hasTouch:true});
  const p=await ctx.newPage();p.setDefaultTimeout(5500);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.clock.install({time:new Date('2026-01-01T12:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  const raw=()=>p.evaluate(k=>localStorage.getItem(k),key);
  const put=s=>p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,JSON.stringify(s)]);
  const saved=async()=>JSON.parse(await raw());
  const tap=sel=>p.locator(sel+':visible').first().tap();
  const esc=()=>p.keyboard.press('Escape');
  const visibility=hidden=>p.evaluate(value=>{
    Object.defineProperty(document,'hidden',{configurable:true,value});
    document.dispatchEvent(new Event('visibilitychange'));
  },hidden);
  await p.goto(base,{waitUntil:'domcontentloaded'});
  await tap('#play');await p.clock.fastForward(6600);
  await p.clock.setSystemTime(new Date('2026-01-01T12:00:07.700Z'));
  await esc();assert.ok(await p.locator('dialog[open]').count(),'Escape must open the menu');
  const s=g.fresh();g.advance(s,6700);assert.deepEqual(await saved(),s,'pending time settled before pausing');
  await p.clock.fastForward(10000);await esc();assert.equal(await p.locator('dialog[open]').count(),0);assert.deepEqual(await saved(),s);
  await visibility(true);await p.clock.fastForward(57250);await visibility(false);
  await p.clock.fastForward(55);assert.ok(await p.locator('#notice').isVisible(),'return summary survived the next stage');
  await p.clock.fastForward(6200);await tap('#combat .speed');
  const raid=await saved();assert.equal(raid.mode,'fight');
  assert.match(await p.locator('#warning').innerText(),new RegExp(`${Math.ceil(raid.fight.attack/200)/10}s`));
  await p.clock.fastForward(42000);await tap('#controls [data-cmd=menu]');
  await p.evaluate(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(k.endsWith(':sound'))throw Error('blocked setting');return write.call(this,k,v);};
  });
  await tap('dialog [data-cmd=sound]');await esc();
  const other=g.fresh();g.advance(other,1700000);await put(other);
  await p.clock.fastForward(2300);assert.deepEqual(await saved(),other,'do not overwrite other tab after preference failure');
  assert.equal(await p.locator('#stage').getAttribute('data-scene'),'home');
  g.advance(other,35000);await put(other);await tap('[data-arg=dresser]');
  assert.equal(await p.locator('#stage').getAttribute('data-role'),'dresser');
  await tap('[data-arg=baker]');assert.deepEqual(await saved(),other);
  const protectedSave={...other,revision:99};await put(protectedSave);
  await p.reload({waitUntil:'domcontentloaded'});await tap('#lobby [data-cmd=menu]');
  assert.match(await p.locator('dialog').innerText(),/protect/i);await esc();
  await tap('#play');await p.clock.fastForward(25000);assert.deepEqual(await saved(),protectedSave);
  await p.reload({waitUntil:'domcontentloaded'});assert.deepEqual(await saved(),protectedSave);
  assert.deepEqual(errors,[]);console.log('PASS timing, Escape, catch-up, speed, stale tab, setting failure and protected data');
 }finally{await b.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1;});
