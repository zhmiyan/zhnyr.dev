// A real-time, start-to-finish showing. No virtual clock and no seeks.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--disable-gpu']});
 const p=await b.newPage({viewport:{width:1200,height:675}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.goto(process.argv[2]||'file://'+path.resolve('dist/index.html'),{timeout:60000,waitUntil:'domcontentloaded'});
  await p.waitForSelector('#play:enabled');
  await p.evaluate(()=>{
   const a=document.querySelector('audio'),d=document.body, dates=new Set(), observed=new Set();
   let frames=0,worstLag=0,first=performance.now();
   const observe=new MutationObserver(()=>{
    frames++;worstLag=Math.max(worstLag,Math.abs(+d.dataset.frame-a.currentTime));dates.add(+d.dataset.year);
    const s=document.querySelector('#line').textContent;if(s)observed.add(s);
   });
   observe.observe(d,{attributes:true,attributeFilter:['data-frame']});
   window.showing=new Promise((resolve,reject)=>{
     let abort=setTimeout(()=>reject(new Error(`stalled ${d.dataset.frame} ${a.currentTime}`)),160000);
     a.addEventListener('ended',()=>setTimeout(()=>{
       clearTimeout(abort);observe.disconnect();
       resolve({frames,worstLag,elapsed:(performance.now()-first)/1000,dates:Array.from(dates),cues:observed.size,status:d.dataset.state,muted:a.muted});
     },150));
   });
  });
  await p.click('#play');
  const result=await p.evaluate(()=>window.showing);
  console.log(result,errors);assert.deepEqual(result.dates,[2027,2050,2100,2200]);
  assert.equal(result.status,'ended');assert.equal(result.cues,14);assert.equal(result.muted,false);
  assert.ok(result.worstLag<1.25&&result.elapsed>125&&result.elapsed<145);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})();
