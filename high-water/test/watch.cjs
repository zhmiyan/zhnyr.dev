const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const base=process.argv[2]||'file://'+path.resolve('dist/index.html');
const out=path.resolve('build/qa');fs.mkdirSync(out,{recursive:true});
if(base.startsWith('file:'))assert.ok(fs.existsSync('dist/index.html'),'no portable edition');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--disable-gpu']});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'});
   const err=[], assets=[];
   page.on('pageerror',e=>err.push(e.message));page.on('request',r=>{if(r.url().startsWith('http'))assets.push(r.url())});
   page.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,170))});
   if(base.startsWith('file:'))await page.context().setOffline(true);
   await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
   const capture=async k=>page.screenshot({path:`${out}/${mobile?'touch':'screen'}-${k}.jpg`,quality:90});
   await page.waitForFunction(()=>document.body.dataset.state==='ready',null,{timeout:30000}).catch(async e=>{console.log(err,await page.locator('body').innerText());throw e});
   await capture('poster');
   const click=async id=>mobile?page.tap(id):page.click(id);
   assert.ok(await page.evaluate(()=>document.fonts.check('600 54px Cormorant')&&document.fonts.check('600 16px Plex')));
   await click('#play');
   await page.waitForFunction(()=>Number(document.body.dataset.frame)>0.35);
   await page.waitForTimeout(650);
   const result=await page.evaluate(()=>[+document.body.dataset.frame,document.querySelector('audio').currentTime,document.querySelector('canvas').width,document.body.dataset.state]);
   assert.equal(result[3],'playing');assert.ok(result[0]>.4 && result[1]>.5 && Math.abs(result[0]-result[1])<.75);
   if(mobile){await page.tap('canvas');await click('#toggle');}else await page.keyboard.press('Space');
   await page.waitForFunction(()=>document.body.dataset.state==='paused');
   let paused=await page.evaluate(()=>document.body.dataset.frame);await page.waitForTimeout(220);assert.equal(paused,await page.evaluate(()=>document.body.dataset.frame));
   await click('#sound');assert.ok(await page.evaluate(()=>document.querySelector('audio').muted));await click('#sound');
   if(!mobile){await click('#full');await page.waitForFunction(()=>!!document.fullscreenElement);await click('#full');await page.waitForFunction(()=>!document.fullscreenElement);}
   let seen=[];
   for(const t of (mobile?[9,29,59,91,113]:[2,9,15,21,29,39,49,57,62,69,78,85,91,99,106,113,123])){
    await page.locator('#seek').evaluate((s,t)=>{s.value=t;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));s.blur()},t);
    await page.waitForFunction(t=>Math.abs(+document.body.dataset.frame-t)<.09,t);
    const o=await page.evaluate(()=>({year:+document.body.dataset.year,line:document.querySelector('#line').textContent,overflow:document.documentElement.scrollWidth>innerWidth+1}));
    assert.equal(o.year,t<25.5?2027:t<54.5?2050:t<87.5?2100:2200);assert.ok(!o.overflow);seen.push(o.year);
    if(t===9)assert.ok(o.line.includes('Mama'));
    if(mobile){
     const shape=await page.evaluate(()=>{
      let a=document.querySelector('#picture').getBoundingClientRect(), b=document.querySelector('canvas').getBoundingClientRect(), cue=document.querySelector('#line').getBoundingClientRect();
      return [a.height/innerHeight,b.left,b.right-innerWidth,cue.top-a.bottom,Math.abs(b.width/b.height-16/9)];
     });
     assert.ok(shape[0]>=.40&&shape[1]<1&&shape[2]>-1&&shape[3]>10&&shape[4]<.01,`reframe without stretching or clipping captions: ${shape}`);
    }
    if(t===113)assert.ok(o.line.includes('Heels'));
    await capture(t);
   }
   if(mobile){await page.setViewportSize({width:844,height:390});await page.waitForTimeout(230);await capture('wide');}
   await page.locator('#seek').evaluate(s=>{s.value=125.25;s.dispatchEvent(new Event('input'));s.dispatchEvent(new Event('change'));});
   await click('#toggle');await page.waitForFunction(()=>document.body.dataset.state==='ended',null,{timeout:9000});
   await capture('end');await click('#play');await page.waitForFunction(()=>+document.body.dataset.frame>.1 && +document.body.dataset.frame<2 && document.body.dataset.state==='playing');
   assert.deepEqual(err,[]);console.log(mobile?'touch':'desktop',result,[...new Set(seen)],'pause/seek/mute/end/replay OK',assets.map(s=>s.split('?')[0]));
   await page.close();
  }
 }finally{await browser.close()}
})();
