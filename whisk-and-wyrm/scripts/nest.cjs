// Two clean contexts: follow a hatch, an entire Sky Race, and the next generation.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
const g=require('../core/bakery'),n=g.nest;
const url=process.env.BASE||pathToFileURL(resolve(__dirname,'../dist/index.html')).href;
const errors=[];
async function check(b,touch){
  const c=await b.newContext({isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference',
    viewport:touch?{width:390,height:844}:{width:1280,height:720}});
  const p=await c.newPage();p.setDefaultTimeout(15000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.clock.install({time:new Date('2026-01-01T12:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  const role=touch?'baker':'coder',s=g.fresh(role);
  const tap=selector=>p.locator(selector+':visible').first()[touch?'tap':'click']();
  const cmd=(name,id)=>tap(`dialog[open] [data-cmd=${name}]`+(id===undefined?'':`[data-arg="${id}"]`));
  const save=()=>p.evaluate(k=>JSON.parse(localStorage.getItem('whisk-and-wyrm:v7:'+k)),role);
  const sheet=()=>p.locator('dialog').innerText();
  const shot=async label=>{if(process.env.QA_OUTPUT)await p.screenshot({path:resolve(process.env.QA_OUTPUT,`${role}-${label}.png`)});};
  async function go(predicate,extra=0){
    let dt=0;while(!predicate(s)&&dt<5000000){g.step(s,50);dt+=50;}
    assert.ok(predicate(s));g.advance(s,extra);if(dt+extra)await p.clock.fastForward(dt+extra);
    assert.equal(await p.locator('#stage').getAttribute('data-scene'),s.mode);
  }
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.evaluate(()=>document.fonts.ready);
  assert.ok(await p.locator('#nest').isVisible(),'Hollow missing from title');
  assert.equal(await p.locator('.version').innerText(),'v1.2.0');
  await tap(`[data-cmd=choose][data-arg=${role}]`);await tap('#nest');
  assert.match(await sheet(),/0\s*\/\s*3 XP/i);await shot('egg');
  await cmd('watch');await go(x=>x.baked===2,1000);assert.ok(await p.locator('#incubator').isVisible());
  await shot('incubating');await go(x=>x.baked===3,7400);assert.ok(await p.locator('#track').isVisible());
  assert.match(await p.locator('#race-title').innerText(),/Millwind/);await shot('flight');
  const meters=await p.locator('.sky-runner .distance').allTextContents();
  assert.deepEqual(meters.map(x=>parseInt(x)),n.board(s).map(v=>v.metres));
  if(touch)await p.setViewportSize({width:844,height:390});
  await tap('#sky-nest');await cmd('egg',0);assert.deepEqual(await save(),s);
  await p.clock.fastForward(20000);assert.deepEqual(await save(),s);
  await cmd('nickname');await p.fill('#pet-name','Luna Bun');await p.press('#pet-name','Enter');
  n.rename(s,0,'Luna Bun');assert.match(await sheet(),/Luna Bun/);assert.deepEqual(await save(),s);
  await cmd('hollow','race');await cmd('track',2);n.plan(s,'track',2);await cmd('move',1);n.plan(s,'move',1);
  await tap('#close');await go(x=>x.nest.runs===1,950);assert.ok(await p.locator('#sky-result').isVisible());
  await shot('podium');await tap('#sky-nest');assert.deepEqual(await save(),s);
  await p.reload({waitUntil:'domcontentloaded'});await tap('#play');assert.deepEqual(await save(),s);
  await tap('#perch');await cmd('watch');await go(x=>x.nest.race.seq===1,9200);
  assert.equal(s.nest.race.course,2);assert.equal(s.nest.race.move,1);
  assert.match(await p.locator('#race-title').innerText(),/Moonkeep/);await shot('moon');
  await tap('#sky-back');assert.ok(await p.locator('#task').isVisible());
  await go(x=>x.wins===1&&x.mode==='work');await p.keyboard.press('n');await cmd('egg',1);
  await cmd('warm',1);n.train(s,1);await cmd('hollow','race');await cmd('track',-1);n.plan(s,'track',-1);
  await cmd('move',0);n.plan(s,'move',0);await tap('#close');
  await go(x=>n.form(x,1)===1);await tap('#perch');await cmd('egg',1);await cmd('pilot',1);n.plan(s,'pilot',1);
  await cmd('watch');await go(x=>x.nest.race.id===1,1800);assert.equal(await p.locator('#race-pilot').innerText(),'Petal');
  await tap('#sky-nest');await cmd('hollow','race');await cmd('pilot',-1);n.plan(s,'pilot',-1);await tap('#close');
  await go(x=>x.star.active&&x.mode==='won',1200);assert.ok(await p.locator('#story').isVisible());
  assert.ok(!(await p.locator('#sky-race').isVisible()));
  await go(x=>x.mode==='work',850);assert.ok(await p.locator('#sky-race').isVisible());
  if(touch)await p.setViewportSize({width:360,height:640});
  await go(x=>!x.star.active&&x.nest.gold.every(row=>row.every(Boolean))&&x.nest.xp.every(v=>v===18));
  await tap('#sky-nest');await cmd('egg',5);await shot('grown');await cmd('hollow','prizes');
  assert.match(await sheet(),/18\s*\/\s*18/);await cmd('trail',3);n.plan(s,'trail',3);await shot('prizes');
  assert.deepEqual(await save(),s);await tap('#close');await tap('#sky-back');
  await p.reload({waitUntil:'domcontentloaded'});await tap('#play');assert.deepEqual(await save(),s);
  await p.keyboard.press('w');assert.equal(await p.locator('#sky-race').getAttribute('data-trail'),'3');
  await p.keyboard.press('Escape');assert.ok(!(await p.locator('#sky-race').isVisible()));
  console.log(role,s.level,s.nest.runs,'races, 18 crowns, named, trained, rotated, podium reload and festival return OK');
  await c.close();
}
(async()=>{const b=await chromium.launch({args:['--disable-gpu']});try{
  await check(b,false);await check(b,true);assert.deepEqual(errors,[]);
}finally{await b.close();}})().catch(e=>{console.error(e,errors);process.exitCode=1;});
