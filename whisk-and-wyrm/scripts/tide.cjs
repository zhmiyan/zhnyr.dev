// A clean aquarium, not a seeded collection. Simulate elapsed time, never a reward.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs/promises');
const g=require('../core/bakery'),t=g.tide;
const url=process.env.BASE||pathToFileURL(resolve(__dirname,'../dist/index.html')).href;
const errors=[];
async function play(browser,touch){
  const role=touch?'baker':'coder',s=g.fresh(role),
    ctx=await browser.newContext({hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference',
      viewport:touch?{width:390,height:844}:{width:1280,height:720}});
  const p=await ctx.newPage();p.setDefaultTimeout(15000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.clock.install({time:new Date('2026-01-01T08:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T08:00:01Z'));
  const tap=sel=>p.locator(sel+':visible').first()[touch?'tap':'click']();
  const cmd=(name,arg)=>tap(`dialog[open] [data-cmd=${name}]`+(arg===undefined?'':`[data-arg="${arg}"]`));
  const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem('whisk-and-wyrm:v8:'+k)),role);
  const capture=async key=>{if(process.env.QA_OUTPUT)await p.screenshot({path:resolve(process.env.QA_OUTPUT,`${role}-${key}.png`)});};
  const text=()=>p.locator('dialog').innerText();
  async function advance(ok,extra=0){
    let dt=0;while(!ok(s)&&dt<4200000){g.step(s,50);dt+=50;}
    assert.ok(ok(s));g.advance(s,extra);if(dt+extra)await p.clock.fastForward(dt+extra);
    assert.equal(await p.locator('#stage').getAttribute('data-scene'),s.mode);
  }
  async function snap(label){
    await tap('#camera');const link=p.locator('#save-reef');
    const uri=await link.getAttribute('href');assert.match(uri,/^data:image\/png;base64,/);
    const shot=await p.locator('#aquarium').evaluate(el=>el.toDataURL('image/png'));
    assert.equal(shot===uri,true,'capture must be the displayed frame without controls');
    const [dl]=await Promise.all([p.waitForEvent('download'),tap('#save-reef')]);
    const bytes=await fs.readFile(await dl.path());assert.ok(bytes.length>20000);
    assert.ok(bytes.equals(Buffer.from(uri.split(',')[1],'base64')));
    assert.equal(bytes.readUInt32BE(16)>bytes.readUInt32BE(20),!touch);
    if(process.env.QA_OUTPUT)await dl.saveAs(resolve(process.env.QA_OUTPUT,`${role}-${label}.png`));
    await tap('#close');return bytes;
  }
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.evaluate(()=>document.fonts.ready);
  assert.ok(await p.locator('#cove').isVisible(),'Tideglass shortcut missing');
  assert.equal(await p.locator('.version').innerText(),'v1.3.0');
  await tap(`[data-cmd=choose][data-arg=${role}]`);await tap('#cove');
  assert.match(await text(),/0\/18/);await cmd('zone',2);assert.ok(await p.locator('[data-cmd=diver]').isDisabled());
  await cmd('dive');await p.waitForSelector('#aquarium[data-ready=yes]');
  await advance(x=>x.baked===1,600);assert.equal(await p.locator('#aquarium').getAttribute('data-fish'),'0');
  await capture('first');assert.match(await p.locator('#reef-shift').innerText(),/Shop|Order/);
  const progress=()=>p.locator('#reef-progress').evaluate(el=>Number(el.dataset.progress));
  const before=await progress();await advance(()=>true,1300);assert.ok((await progress())>before);
  await advance(x=>x.wins===1&&x.mode==='work',900);
  await tap('#sea-log');await cmd('zone',1);await cmd('diver');assert.ok(t.choose(s,'route',1));
  await p.clock.fastForward(25000);assert.deepEqual(await saved(),s,'dialog pauses work and flight');
  await tap('#close');await advance(x=>x.baked>=10);assert.equal(s.tide.seen[6],1);
  await tap('#sea-log');await cmd('zone',1);await cmd('species',6);await cmd('favourite');t.pin(s,6);
  await cmd('diver');t.choose(s,'route',-1);await cmd('coveTab','design');await cmd('water',1);t.choose(s,'water',1);
  await cmd('floor',1);await cmd('place',3);t.arrange(s,1,3);assert.deepEqual(await saved(),s);
  await capture('decorate');await tap('#close');
  await advance(x=>x.wins>=6&&x.mode==='work',800);await capture('ruins');
  const ruins=await snap('portrait');
  if(touch)await p.setViewportSize({width:844,height:390});
  await tap('#hide-tank');assert.ok(!(await p.locator('#sea-log').isVisible()));await tap('#aquarium');
  assert.ok(await p.locator('#sea-log').isVisible());await tap('#aquarium');
  await advance(()=>true,650);assert.equal(await p.locator('#aquarium').getAttribute('data-school'),'gather');
  await tap('#sea-log');await cmd('coveTab','guardian');await cmd('guardian',11);assert.ok(t.choose(s,'guard',11));
  await tap('#close');await p.keyboard.press('w');assert.ok(await p.locator('#sky-race').isVisible());
  await p.keyboard.press('t');assert.ok(await p.locator('#aquarium').isVisible());
  await advance(x=>x.mode==='won'&&x.star.active,800);assert.ok(await p.locator('#story').isVisible());
  assert.ok(!(await p.locator('#aquarium').isVisible()));await advance(x=>x.mode==='work'&&t.known(x)===18,1300);
  assert.ok(await p.locator('#aquarium').isVisible());if(touch)await p.setViewportSize({width:375,height:667});
  await tap('#sea-log');assert.match(await text(),/18\/18/);await cmd('zone',2);await cmd('species',17);
  await cmd('favourite');t.pin(s,17);await capture('catalogue');await cmd('coveTab','guardian');await cmd('guardian',17);t.choose(s,'guard',17);
  await capture('guard');await cmd('coveTab','design');await cmd('water',2);t.choose(s,'water',2);
  await cmd('floor',2);await cmd('place',11);t.arrange(s,2,11);assert.deepEqual(await saved(),s);await tap('#close');
  await advance(()=>true,2200);assert.equal(await p.locator('#aquarium').getAttribute('data-fish'),t.school(s).join(','));
  const night=await snap('deep');assert.ok(!night.equals(ruins));await capture('tank');
  await p.reload({waitUntil:'domcontentloaded'});await tap('#play');assert.deepEqual(await saved(),s);
  await p.keyboard.press('t');await p.waitForSelector('#aquarium[data-ready=yes]');
  assert.equal(await p.locator('#aquarium').getAttribute('data-water'),'2');await tap('#sea-back');
  assert.ok(await p.locator('#profile').isVisible());await p.keyboard.press('c');assert.deepEqual(await saved(),s);
  await tap('#close');await advance(x=>x.mode==='fight'&&x.fight.phase===3);await tap('#controls [data-cmd=menu]');await cmd('cove');
  await cmd('coveTab','guardian');assert.ok(await p.locator('[data-cmd=guardian][data-arg="5"]').isDisabled());
  assert.deepEqual(await saved(),s);console.log(role,s.level,'18 discoveries, guardians, rotation, nest, reload & PNG',ruins.length,night.length);
  await ctx.close();
}
(async()=>{const b=await chromium.launch({args:['--disable-gpu']});try{
  await play(b,false);await play(b,true);assert.deepEqual(errors,[]);
}finally{await b.close();}})().catch(e=>{console.error(e,errors);process.exitCode=1});
