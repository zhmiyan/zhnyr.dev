import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile,mkdir} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
const {BASE,SHELF,QA_OUTPUT='shots',QA_DPR,TOUCH,CHECK='smoke',MODE='paper'}=process.env;
const touch=!!TOUCH,manual=['run','journey','brood','wanted'].includes(CHECK);
let baseDir=process.env.PRIOR||'dist';
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost').pathname;
 if(!url.startsWith('/born-a-mob/'))return res.writeHead(404).end();
 const file=url.slice('/born-a-mob/'.length)||'index.html';
 if(!/^(assets\/)?[A-Za-z0-9-]+\.[A-Za-z0-9]+$/.test(file))return res.writeHead(404).end();
 try {const data=await readFile(resolve(baseDir,file));res.writeHead(200,{'Content-Type':types[extname(file)]}).end(data)}catch{res.writeHead(404).end()}
});
if(!BASE){await readFile('dist/index.html');server.listen(0,'127.0.0.1');await once(server,'listening')}
const url=BASE||`http://127.0.0.1:${server.address().port}/born-a-mob/`;
const err=[],got=new Set();let browser;
try{
 await mkdir(QA_OUTPUT,{recursive:true});
 browser=await chromium.launch({headless:true,args:MODE==='paper'?['--disable-webgl','--disable-gpu']:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1120,height:680},deviceScaleFactor:Number(QA_DPR||1),hasTouch:touch,isMobile:touch});
 page.setDefaultTimeout(32000);page.on('pageerror',e=>err.push(e.stack||e.message));
 page.on('console',m=>{if(m.type()==='error')err.push(m.text())});
 page.on('response',r=>{if(r.url().includes('/born-a-mob/')){if(!r.ok()&&r.status()!==304)err.push([r.url(),r.status()]);got.add(new URL(r.url()).pathname.split('/').pop())}});
 const $=s=>page.locator(s),click=s=>touch?$(s).tap():$(s).click();
 const shot=name=>page.screenshot({path:`${QA_OUTPUT}/${name}.png`,animations:'disabled',timeout:40000});
 const visible=s=>$(s).waitFor({state:'visible'});
 const fit=async s=>{const b=await $(s).boundingBox(),v=page.viewportSize();assert(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,JSON.stringify({s,b,v}))};
 if(manual)await page.addInitScript(()=>{
  // Control only animation time. All game actions go through actual UI events.
  let stamp=500,queue=[];
  window.requestAnimationFrame=fn=>queue.push(fn);
  window.advance=count=>{for(let j=0;j<count;j++){const jobs=queue;queue=[];stamp+=80;for(const f of jobs)f(stamp)}};
 });
 if(SHELF){await page.goto(SHELF,{waitUntil:'domcontentloaded'});const link=$('nav[aria-labelledby=play-label] a[href="/born-a-mob/"]');assert.equal(await link.count(),1);assert.equal(await link.innerText(),'Born a Mob');await link.click();await page.waitForURL(url)}else await page.goto(url,{waitUntil:'domcontentloaded'});
 if(process.env.PRIOR&&CHECK==='wanted'){
  assert(!BASE);await visible('#wilds:enabled');assert.match(await $('#by').innerText(),/v0.3.0/);
  await click('#wilds');await visible('#field.wild[data-ready="yes"]');await click('#atlas');await click('.atlas-grid [data-wild="walk:b0"]');
  await page.evaluate(()=>window.advance(20));await click('#use[data-site="b0"]');await click('#atlas');await click('.atlas-grid [data-wild="walk:pipkin"]');
  await page.evaluate(()=>window.advance(150));await click('#use[data-site="pipkin"]');await click('[data-brood="tap:0"]');
  assert.match(await $('#bolt').innerText(),/1 moves/);await click('[data-do="resume"]');await click('#pause');await click('[data-do="home"]');
  await click('#start');await visible('#field[data-ready="yes"]');await page.keyboard.press('Space');await page.evaluate(()=>window.advance(5));
  await click('#pause');await click('[data-do="home"]');await visible('#continue');baseDir='dist';await page.reload({waitUntil:'domcontentloaded'});await visible('#continue');
 }else if(process.env.PRIOR&&CHECK==='brood'){
  assert(!BASE);await visible('#wilds:enabled');assert.match(await $('#by').innerText(),/v0.2.0/);
  await click('#wilds');await visible('#field.wild[data-ready="yes"]');await click('#atlas');await click('.atlas-grid [data-wild="walk:b0"]');
  await page.evaluate(()=>window.advance(20));await click('#use[data-site="b0"]');await click('#pause');await click('[data-do="home"]');
  await click('#start');await visible('#field[data-ready="yes"]');await page.keyboard.press('Space');await page.evaluate(()=>window.advance(5));
  await click('#pause');await click('[data-do="home"]');await visible('#continue');baseDir='dist';await page.reload({waitUntil:'domcontentloaded'});await visible('#continue');
 }else if(process.env.PRIOR){
  assert(!BASE);await visible('#start:enabled');assert.match(await $('#by').innerText(),/v0.1.0/);
  await click('#start');await visible('#field[data-ready="yes"]');await page.keyboard.press('Space');
  await page.evaluate(()=>window.advance(5));await click('#pause');await click('[data-do="home"]');await visible('#continue');
  baseDir='dist';await page.reload({waitUntil:'domcontentloaded'});await visible('#continue');console.log('v0.1.0 dungeon preserved');
 }
 await visible('#start:enabled');await page.evaluate(()=>document.fonts.ready);assert.match(await $('#by').innerText(),/v0.4.0/);await fit('#start');
 if(!manual){await shot('title');await click('#guide');await visible('#heading');await click('[data-do="back"]')}
 if(MODE!=='auto'){
  await click('#settings');for(let n=0;n<4&&await $('[data-do="view"]').getAttribute('data-view')!==MODE;n++)await click('[data-do="view"]');
  assert.equal(await $('[data-do="view"]').getAttribute('data-view'),MODE);await click('[data-do="back"]');
 }
 if(CHECK==='wanted'||CHECK==='bell'){
  const {hunt}=await import('./wanted.mjs');await hunt({page,visible,click,$,fit,manual,shot,touch,MODE,QA_OUTPUT});
 }else if(CHECK==='brood'||CHECK==='little'){
  const {nursery}=await import('./nursery.mjs');await nursery({page,visible,click,$,fit,manual,shot,touch,MODE});
 }else if(CHECK==='wild'||CHECK==='journey'){
  const {visit}=await import('./valley.mjs');await visit({page,visible,click,$,fit,manual,shot,touch,MODE});
 }else{
 await click('#start');await visible('#field[data-ready="yes"]');
 if(!manual){
  await page.waitForFunction(()=>+document.querySelector('#field').dataset.frames>=3,undefined,{timeout:65000});
  const view=await $('#field').getAttribute('data-mode');if(MODE!=='auto')assert.equal(view,MODE);
  for(const id of ['#dash','#slam','#pause','#vitals','#wave'])await fit(id);
  const before=await $('#field').getAttribute('data-pos');
  if(touch){
   const cdp=await page.context().newCDPSession(page);const centre=async s=>{const b=await $(s).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}};
   const a={...await centre('#stick'),id:1},b={...await centre('#dash'),id:2};
   const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
   await send('touchStart',[a]);a.x+=30;await send('touchMove',[a]);await send('touchStart',[a,b]);await visible('#dash.cool');await send('touchEnd',[b]);await send('touchCancel',[]);
   await click('#slam');await visible('#slam.cool');
  }else{
   await page.keyboard.down('d');await page.keyboard.press('Space');await visible('#dash.cool');await page.keyboard.up('d');await page.keyboard.press('e');await visible('#slam.cool');
  }
  const moved=await $('#field').getAttribute('data-pos');assert.notEqual(before,moved);
  await shot('battle');await click('#pause');await visible('[data-do="resume"]');await fit('[data-do="resume"]');
  const pos=await $('#field').getAttribute('data-pos');
  if(touch){for(const [width,height] of [[844,390],[768,1024],[1024,768],[360,640]]){
   await page.setViewportSize({width,height});await fit('[data-do="resume"]');await fit('#dash');await fit('#pause');await fit('#stick');
  }}
  assert.equal(await $('#field').getAttribute('data-pos'),pos);await click('[data-do="resume"]');await $('#veil').waitFor({state:'hidden'});
  await click('#pause');await click('[data-do="home"]');await visible('#continue');await page.reload({waitUntil:'domcontentloaded'});await visible('#continue');await click('#continue');await visible('#field[data-ready="yes"]');
  await click('#pause');console.log({url,view,touch,before,moved,resumed:await $('#field').getAttribute('data-pos'),glb:got.has('knight.glb'),assets:got.size,errors:err.length});
 }
 if(manual){
  const picks=['Bramble Bat','Ember Slime','Split Pea','Lantern Wisp','Fury Crown'];
  const play=async(idle=false)=>page.evaluate(idle=>{
   const field=document.getElementById('field'),veil=document.getElementById('veil');
   const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}));
   for(let i=0;i<1300&&veil.hidden;i++){
    if(!idle&&i%5===0){
     const a=i*.067,x=Math.round(Math.cos(a)),z=Math.round(Math.sin(a));
     key('KeyD',x>0);key('KeyA',x<0);key('KeyS',z>0);key('KeyW',z<0);
     for(const code of ['Space','KeyE']){key(code,true);key(code,false)}
    }
    window.advance(1);
   }
   return [field.dataset.wave,document.getElementById('heading')?.innerText,field.dataset.mode,document.getElementById('score').innerText];
  },idle);
  for(const [i,choice] of picks.entries()){
   const info=await play();console.log(info);assert.equal(info[0],String(i+1));
   const item=$('[data-pick]').filter({hasText:choice});assert.equal(await item.count(),1,choice);
   const title=await $('#heading').innerText();
   if(i===0){await page.reload({waitUntil:'domcontentloaded'});await visible('#continue');await click('#continue');await visible('#picks');assert.equal(await $('#heading').innerText(),title);await shot('recruit')}
   for(let j=0;j<3;j++)await fit(`[data-pick="${j}"]`);
   await item.evaluate(b=>b.click());
  }
  assert.equal(await $('#form').innerText(),touch?'Boss · You':'Raid boss · You');
  const won=await play();console.log(won);assert.equal(won[1],'Long live the mob!');
  assert.match(await $('#dialog').innerText(),/92 heroes down/);await click('[data-do="again"]');await visible('#field[data-ready="yes"]');
  let outcome;
  for(let i=0;i<6;i++){outcome=await play(true);if(outcome[1]==='You dropped loot.')break;await click('[data-pick="0"]')}
  assert.equal(outcome[1],'You dropped loot.');await click('[data-do="home"]');await page.reload({waitUntil:'domcontentloaded'});await visible('#start:enabled');
  assert.equal(await $('#continue').isVisible(),false);assert.match(await $('#record').innerText(),/1 crowns?/);
  await click('#start');await visible('[data-do="hard"]');await click('[data-do="hard"]');await visible('#field[data-ready="yes"]');
  console.log('Victory, replay, defeat, reload, heroic access verified.',err.length);
 }
 }
 assert.deepEqual(err,[]);
}finally{if(err.length)console.error(err);await browser?.close();if(!BASE)server.close()}
