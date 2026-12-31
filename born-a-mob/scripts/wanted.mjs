import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
export async function hunt({page,visible,click,$,fit,manual,shot,touch,MODE,QA_OUTPUT}){
 const advance=n=>page.evaluate(n=>window.advance(n),n);
 const board=()=>page.keyboard.press('h');
 const cmd=id=>click(`[data-writ="${id}"]`);
 if(process.env.PRIOR){
  await click('#wilds');await visible('#field.wild[data-ready="yes"]');await click('#use[data-site="pipkin"]');assert.match(await $('#bolt').innerText(),/1 moves/);
  await click('[data-do="resume"]');await click('#pack');assert.match(await $('#dialog').innerText(),/Glowberry ×1/);await click('[data-do="resume"]');
  await click('#pause');await click('[data-do="home"]');await visible('#continue');console.log('real v0.3 partial snare, harvest and suspended raid preserved');
 }
 await fit('#wanted');await shot('title040');await click('#wanted');await visible('#field.wild[data-ready="yes"]');
 assert.equal(await $('#billboard').count(),1);await visible('#billboard');
 const attr=key=>$('#field').getAttribute('data-'+key);
 const waitFor=fn=>page.waitForFunction(fn,null,{polling:100,timeout:90000});
 const waitWalk=async()=>{
  if(manual)await page.evaluate(()=>{window.advance(1);for(let i=0;i<500&&document.querySelector('#field').dataset.walk==='on';i++)window.advance(1)});
  else await waitFor(()=>document.querySelector('#field').dataset.walk==='off');
 };
 const download=async tag=>{
  await visible('[data-writ="print"]:enabled');
  const [save]=await Promise.all([page.waitForEvent('download'),cmd('print')]);
  const path=`${QA_OUTPUT}/${tag}.png`;await save.saveAs(path);const bytes=await readFile(path);
  assert.equal(bytes.readUInt32BE(16),800);assert.equal(bytes.readUInt32BE(20),1000);assert(bytes.length>50000);return bytes;
 };
 const back=()=>click('[data-do="resume"]');
 const rest=async()=>{
  await back();await click('#atlas');await click('.atlas-grid [data-wild="walk:den"]');await waitWalk();
  await click('#use[data-site="den"]');await click('[data-wild="act:den:sleep"]');await board();await visible('#billboard');
 };
 const walk=async id=>{
  await cmd('file:'+id);await cmd('go:'+id);await waitWalk();
  assert.equal(await $('#use').getAttribute('data-site'),id,await attr('pos'));
  if(!manual)await shot('bell');await click('#use');
 };
 await $('#poster-name').fill('Moss Menace');await $('#poster-name').blur();await shot('guild');
 const first=await download('rookie');assert(await $('[data-writ="file:prism"]').isDisabled());
 await walk('quill');await cmd('start:quill');await visible('#decoy');await fit('#decoy');
 if(manual){
  if(touch){
   const session=await page.context().newCDPSession(page);
   const point=async(id,sel)=>{const b=await $(sel).boundingBox();return {id,x:b.x+b.width/2,y:b.y+b.height/2}};
   const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
   const a=await point(1,'#stick'),b=await point(2,'#decoy');
   await send('touchStart',[a]);a.x+=29;await send('touchMove',[a]);await send('touchStart',[a,b]);await advance(2);
   await visible('#decoy.cool');await send('touchCancel',[]);
  }else{await page.keyboard.press('f');await advance(2)}
  assert.equal(await $('#mana').innerText(),'MP 80');assert(parseFloat(await $('#decoy i').textContent())<=2.35,'Decoy must show lifetime before cooldown');await advance(5);await shot('ambush');
  await click('#pause');await click('[data-do="home"]');await page.reload({waitUntil:'domcontentloaded'});await visible('#wilds:enabled');await click('#wilds');
  await visible('#field.wild[data-ready="yes"]');assert.equal(await attr('hunt'),'quill');assert.equal(await $('#decoy b').innerText(),'Double');
  if(touch){for(const [width,height] of [[844,390],[768,1024],[390,844]]){await page.setViewportSize({width,height});for(const sel of ['#decoy','#dash','#slam','#track','#pause'])await fit(sel)}}
  await advance(30);assert.equal(await attr('seals'),'0');
 }else{
  await page.keyboard.press('f');await visible('#decoy.cool');await shot('ambush');
  await page.keyboard.press('j');await waitFor(()=>document.querySelector('#heading')?.innerText==='Hunt foiled!'&&!document.querySelector('#veil').hidden);
  console.log('3D ambush cleared',await attr('mode'));assert.notEqual(await attr('mode'),'paper');
  await cmd('board');assert(!(await $('[data-writ="file:prism"]').isDisabled()));return;
 }
 async function fight(){
  const info=await page.evaluate(()=>{
   const trail=[];const field=document.querySelector('#field'),track=document.querySelector('#track'),veil=document.querySelector('#veil');
   const key=code=>{document.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));document.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))};
   for(let i=0;i<800&&veil.hidden;i++){
    if(i%16===0)trail.push([i,field.dataset.pos,track.textContent,field.dataset.seals,document.querySelector('#health').textContent,document.querySelector('#decoy i').textContent]);
    if(track.textContent.startsWith('Walk to seal'))key('KeyG');
    if(track.textContent.startsWith('Slam here')||field.dataset.seals==='0'){
     const open=field.dataset.seals==='0',slam=!document.querySelector('#slam').classList.contains('cool');
     if(slam&&(open||document.querySelector('#decoy b').textContent!=='Double'))key('KeyJ');
     if((open||!slam)&&!document.querySelector('#decoy').classList.contains('cool'))key('KeyF');
     if(open&&!document.querySelector('#dash').classList.contains('cool'))key('Space');
    }
    window.advance(1);
   }
   return [document.querySelector('#heading').innerText,document.querySelector('#dialog .payout')?.innerText,field.dataset.pos,document.querySelector('#health').innerText,document.querySelector('.payout')?undefined:trail];
  });console.log('result',info);assert.equal(info[0],'Hunt foiled!');
 }
 await fight();for(const id of ['prism','crest','quill']){
  await rest();await walk(id);await cmd((id==='quill'?'red:':'start:')+id);await advance(1);await fight();
 }
 await cmd('board');assert.match(await $('#billboard').innerText(),/Red Ink/);await cmd('file:prism');await cmd('wear:prism');
 assert.match(await $('#writ-error').innerText(),/equipped/);await cmd('board');
 const last=await download('famous');assert(!last.equals(first));await back();await advance(2);await click('#pause');await click('[data-do="home"]');await page.reload({waitUntil:'domcontentloaded'});
 if(process.env.PRIOR)await visible('#continue');await click('#wanted');await visible('#billboard');assert.equal(await $('#poster-name').inputValue(),'Moss Menace');
 assert(last.equals(await download('restored')));await cmd('file:prism');assert.equal(await $('[data-writ="wear:prism"]').textContent(),'Take off trophy');
 console.log('All captains, Red Ink, trophy and personalized poster restored, bytes',last.length);
}
