import {warrants,contract,bounty,range,unlocked,famous,ring,wear,quitHunt,canTrick} from '../../core/wanted.js';

const action=(id,body,cls='')=>`<button class="${cls}" data-writ="${id}">${body}</button>`;
const clock=t=>Number(t).toFixed(1)+'s';
export const wantedButton=()=>action('board','Wanted board','nested');

// Compose from the same keyed artwork and type the player sees in the journal.
// The optional local alias is drawn as text only, never parsed as markup.
function printBill(canvas,img,w,alias){
 const c=canvas.getContext('2d');
 c.fillStyle='#f6dfac';c.fillRect(0,0,800,1000);
 c.fillStyle='#642814';c.textAlign='center';c.lineWidth=6;c.strokeStyle='#793922';c.strokeRect(20,20,760,960);
 c.lineWidth=2;c.strokeRect(32,32,736,936);
 function line(text,y,size,face='Lilita',max=650){c.font=`${face==='Nunito'?900:400} ${size}px ${face},sans-serif`;c.fillText(text,400,y,max)}
 line('M O S S W I L D    /    G U I L D    N O T I C E',81,26,'Nunito');line('WANTED',192,129);
 c.drawImage(img,134,221,532,532);c.strokeRect(134,221,532,532);
 const count=warrants.filter(o=>w.clears[o.id]).length;
 line(alias.trim()||'One harmless slime',819,62);
 line(['Suspected loot thief','Trouble at the toll','Enemy of the glass court','Most wanted in Mosswild'][count],866,34,'Nunito');
 c.fillStyle='#982f1c';line(`${bounty(w).toLocaleString('en-US')} SHELLS`,942,64);
 c.save();c.translate(658,687);c.rotate(-.21);c.strokeStyle='#a22720';c.lineWidth=8;c.beginPath();c.arc(0,0,80,0,Math.PI*2);c.stroke();
 c.beginPath();c.lineWidth=2;c.arc(0,0,70,0,Math.PI*2);c.stroke();c.font='40px Lilita,sans-serif';c.fillText(`${count} / 3`,0,6);
 c.font='900 18px Nunito,sans-serif';c.fillText('FOILED',0,32);c.restore();
}
export function writs({$,get,active,modal,dialog,resume,track,book,announce,copy,show,sound,image,button,field}){
 const back=()=>button('resume','Back to field');
 function board(){
  const s=get(),w=s.land.wanted;
  const rows=warrants.map(o=>{
   const allowed=unlocked(w,o),done=w.clears[o.id];
   const state=done?`${o.gear} · ${clock(done)}${w.red[o.id]?' · Red Ink ✓':''}`:allowed?`${o.name} · ${o.pay} shells`:'Defeat the previous captain first';
   return `<button class="sheet" data-writ="file:${o.id}" ${!allowed||w.active&&w.active.id!==o.id?'disabled':''}>${image(o.icon)}<span><strong>${o.boss}</strong><small>${state}</small></span></button>`;
  }).join('');
  const tip=famous(w)?'<em>Red Ink unlocked.</em> Face an extra mage and tougher hunters. Win in 45 seconds.':'You’re the target. <em>Pick a captain</em>, walk to their bell and ring it to spring your ambush.';
  dialog('wild','The adventurers’ guild · intercepted','Wanted: One Slime',`<div id="billboard"><div class="poster-column">
    <canvas id="notice" width="800" height="1000" aria-label="Your wanted poster"></canvas>
    <input id="poster-name" type="text" maxlength="20" aria-label="Slime alias" placeholder="Your slime’s alias" autocomplete="off">
    <button data-writ="print" disabled>Save poster</button></div>
    <div class="contracts"><p class="writ-guide">${tip}</p>${rows}<p class="writ-error" id="writ-error" role="status"></p>
    ${w.active?action('leave','Abandon hunt'):''}${back()}</div></div>`,true);
  const canvas=$('notice'),img=$('wanted').querySelector('img'),input=$('poster-name');input.value=w.alias||'';
  const render=()=>printBill(canvas,img,w,input.value);
  input.oninput=()=>{w.alias=input.value;book.keep(s);if(img.naturalWidth)render()};
  Promise.all([document.fonts.ready,img.decode()]).then(()=>{
   if(!canvas.isConnected)return;render();$('dialog').querySelector('[data-writ="print"]').disabled=false;
  }).catch(()=>{if(canvas.isConnected)copy('writ-error','Poster unavailable. Hunts are still playable.')});
 }
 function file(id,note=''){
  const s=get(),w=s.land.wanted,o=contract(id);if(!o||!unlocked(w,o))return board();
  const nearby=range(o,s.player)<=3.05,owned=!!w.clears[id];
  const target=owned?`Best ${clock(w.clears[id])}${w.red[id]?' · Red Ink '+clock(w.red[id]):''}`:`First win · ${o.pay} shells`;
  const onSite=action('go:'+id,`Walk to ${o.name}`,'gold');
  const choices=w.active?button('resume','Return to fight','gold')+action('leave','Abandon hunt'):
    nearby?action('start:'+id,`Ring bell · ${owned?3:o.pay} shells`,'gold')+(famous(w)?action('red:'+id,`Red Ink · 45s · ${w.red[id]?6:o.pay*2} shells`):''):onSite;
  dialog('wild',`${o.title} · ${target}`,o.boss,`<div class="contract-head">${image(o.icon)}<p>${o.rumor}</p></div>
    <p><em>${o.marks.length} gold seal${o.marks.length===1?'':'s'}.</em> Stand on each and Slam, or leave a Decoy there. Defeat the party before leaving the clearing.</p>
    <p class="trinket"><b>${o.gear}</b> · ${o.effect}</p>
    <p class="writ-error" id="writ-error" role="status">${note}</p>
    <div class="stack">${choices}${owned?action('wear:'+id,w.worn===id?'Take off trophy':'Equip trophy'):''}
    <div class="pair">${action('board','Wanted board')}${button('resume','Close')}</div></div>
    <small>F / Decoy costs 20 MP. Move away before it bursts. G walks to the next seal. No damage to the village.</small>`);
 }
 function receipt(){
  const s=get(),w=s.land.wanted,r=w.last,o=contract(r?.id);if(!o)return;
  const next=warrants.find(t=>!w.clears[t.id]);
  const msg=r.won?`<p class="payout">+${r.pay} shells · ${clock(r.elapsed)}${r.best?' · Personal best':''}</p>
   <p>${o.boss} went home empty-handed. ${r.first&&!r.red?`You took the <em>${o.gear}</em>. ${o.effect}`:''}</p>
   <p>${famous(w)?'<b>Red Ink</b> is open on all three writs.':`Next captain: <b>${next.boss}</b>`}</p>`:
   '<p>Your brood and your belongings are safe. Rest in your burrow, or try the bell again.</p>';
  dialog('wild',`${r.red?'Red Ink · ':''}${o.name}`,r.won?'Hunt foiled!':'Hunt ended',`${image(r.won?'royal':o.icon,'hero-icon')}${msg}
   <div class="stack">${action('board',`Wanted · ${bounty(w)} shells`,'gold')}${back()}</div>`);
 }
 function status(s){
  const w=s.land.wanted,a=w.active,d=w.decoy,btn=$('decoy');
  field.classList.toggle('hunting',!!a);field.dataset.hunt=a?.id||'';
  show('decoy',canTrick(w));
  if(canTrick(w)){
   const wait=w.cool>0;btn.classList.toggle('cool',wait||s.land.mp<20);
   btn.querySelector('i').textContent=d?clock(d.life):wait?clock(w.cool):s.land.mp<20?'MP':'';
   btn.querySelector('b').textContent=d?'Double':'Decoy';
  }
  if(!a)return;
  const boss=s.enemies.find(e=>e.captain),count=s.enemies.filter(e=>e.contract).length;
  copy('zone',contract(a.id).boss);copy('count',`${a.red?Math.ceil(45-a.elapsed)+'s · ':''}${a.seals.length?a.seals.length+(a.seals.length===1?' seal':' seals'):boss?Math.ceil(boss.hp)+' HP':'Unsealed'} · ${count} left`);
  field.dataset.seals=String(a.seals.length);
 }
 $('dialog').addEventListener('click',e=>{
  const raw=e.target.closest('[data-writ]')?.dataset.writ;if(!raw||modal()!=='wild')return;
  const [k,id]=raw.split(':'),s=get(),w=s.land.wanted;
  if(k==='board')return board();
  if(k==='file')return file(id);
  if(k==='go')return track(id);
  if(k==='print'){
   const a=document.createElement('a');a.href=$('notice').toDataURL('image/png');a.download='Born-a-Mob-Wanted.png';a.click();return;
  }
  if(k==='wear'){const r=wear(s,id);book.keep(s);sound.cue({type:'pick'});file(id,r.msg);return}
  if(k==='leave'&&w.active){quitHunt(s,'Retired');book.keep(s);resume();announce('Hunt abandoned. No penalty.');return}
  if(k==='start'||k==='red'){
   const r=ring(s,id,k==='red');if(!r.ok){copy('writ-error',r.msg);return}
   book.keep(s);resume();sound.cue({type:'evolve'});announce('Slam the gold seals!',1.55);status(s);
  }
 });
 document.addEventListener('keydown',e=>{
  if(active()&&e.code==='KeyH'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();board()}
 });
 return {board,file,receipt,status};
}
