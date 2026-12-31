import {createRun,step,choose,waves} from '../core/run.js';
import {makeStage} from './stage.js';
import {wire} from './pad.js';
import {makeSound} from './sound.js';
import {trail} from './wild/trail.js';
import {hatch} from '../core/wild.js';
import {openBook} from './journal.js';
import {impact,clamp} from './feel.js';

const $=id=>document.getElementById(id), field=$('field'),panel=$('dialog');
const fmt=n=>Math.floor(n).toLocaleString('en-US');
const copy=(id,text)=>{if($(id).textContent!==String(text))$(id).textContent=text};
const show=(id,visible)=>{$(id).hidden=!visible};
const focus=e=>e?.focus({preventScroll:true});
const slug=s=>String(s).replace(/[^a-z-]/gi,'');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const image=(name,cls='',alt='')=>`<img src="./assets/${slug(name)}.webp" class="${cls}" alt="${esc(alt)}">`;
const button=(key,label,cls='')=>`<button data-do="${key}" class="${cls}">${label}</button>`;
let storage;try{storage=localStorage}catch{}
const book=openBook(storage,matchMedia('(prefers-reduced-motion: reduce)').matches);
const {data}=book,opt=data.options,sound=makeSound(opt);
const forms={bud:'Sprout',ember:'Ember',frost:'Frost',thorn:'Thorn',crown:'Slime Sovereign'};
const zones=['Mossgate','Ember Vault','Moonkeep'];
const views={auto:'Auto',lush:'3D + FX',lite:'3D Lite',paper:'Painted'};
const zone=wave=>zones[Math.floor((wave-1)/2)];
const crownList=['bat','mushroom','wisp','ember','frost','thorn','crown'];
const simStep=1/60;
let s=null,stage,screen='home',overlay='',backTo='home',frameId=0,last=0,lag=0,hitStop=0,red=0,banner=0,busy=false,saving=0;
const playing=()=>screen==='fight'&&!overlay&&!busy;
const outside=()=>playing()&&!!s?.land;
const controls=wire(playing,back,outside);
const wild=trail({$,field,get:()=>s,active:outside,modal:()=>overlay,dialog,announce,resume,book,
 raid:()=>launch(false,book.resume()),copy,show,sound,image,button});
const remember=()=>s?.land?book.keep(s):book.checkpoint(s);
const valleyButton=()=>data.valley?button('valley','Return to wilds'):'';
const userGesture=()=>{sound.unlock();sound.wake()};
function dialog(kind,kicker,head,body,wide=false){
 overlay=kind;wild.stop();controls.reset();cancelAnimationFrame(frameId);field.inert=true;$('home').inert=true;
 panel.className=wide?'wide':'';panel.innerHTML=`<p class="kicker">${esc(kicker)}</p><h2 id="heading">${esc(head)}</h2>`+body;
 show('veil',true);$('veil').scrollTop=0;focus(panel);
}
function dismiss(){overlay='';show('veil',false);field.inert=false;$('home').inert=false}
function announce(text,duration=2.1){copy('toast',text);banner=duration;show('toast',true)}
function home(){
 cancelAnimationFrame(frameId);controls.reset();dismiss();screen='home';busy=false;field.dataset.ready='no';
 sound.quiet();show('loading',false);show('field',false);show('home',true);
 show('continue',!!data.active);$('start').disabled=false;$('wilds').disabled=false;$('wanted').disabled=false;copy('wilds',data.valley?'Return to Mosswild':'Enter Mosswild');
 copy('start',data.active?'New raid':'Mossgate raid');copy('continue',`Raid · Wave ${data.active?.wave||1}`);
 copy('record',!book.local?'Session only':data.runs?`Best ${fmt(data.record)}  ·  ${data.wins} crown${data.wins===1?'':'s'}`:'');
 document.body.classList.toggle('calm',!!opt.calm);s=null;
}
function guide(){
 backTo=screen==='fight'?'pause':'home';
 const topic=(id,text)=>`<div class="tip">${image(id)}<div>${text}</div></div>`;
 const collected=crownList.map(k=>image(k,data.seen.includes(k)?'':'unknown',data.seen.includes(k)?k:'Undiscovered')).join('');
 dialog('guide','Mossgate · Field notes','Stay off the loot table',
  topic('bud','<strong>Spawn in Mosswild.</strong> Walk with WASD or the stick. E interacts. M opens trails. Talk to Tilla for Little Lanterns. Click or swipe to look. Wheel or V changes view.')+
  topic('wanted','<strong>H · Wanted.</strong> Ring a bell to lure hunters. G approaches a seal; J breaks it. F leaves a decoy for 20 MP.')+
  topic('dash','<strong>Dash · Space</strong> or tap the wing. Steer through a hero to hurt them. Dash through an arrow or out of a closing circle for a charged Slam.')+
  topic('slam','<strong>Slam · J</strong> (E in the raid) or tap the fist. Blast nearby heroes and erase shots. Gems refresh skills. Hearts heal you.')+
  topic('royal','<strong>Break the bounty.</strong> Rescue three mobs, then raid the watchtower. Mossgate is a separate six-wave dungeon.')+
  `<div class="trophies">${collected}</div><small>Discovered ${crownList.filter(k=>data.seen.includes(k)).length} of ${crownList.length} · ${data.wins} crown${data.wins===1?'':'s'} · ${data.runs} runs</small>
  <div class="buttons">${button('back','Back','gold')}</div>`);
}
function settings(){
 backTo=screen==='fight'?'pause':'home';
 const line=(id,label)=>`<div class="line">${label}${button(id,'')}</div>`;
 dialog('settings','Born a Mob · v0.4.0','Settings',`<div class="stack">${line('view','Graphics')}${line('audio','Sound effects')}${line('music','Music')}${line('calm','Reduced motion')}${document.fullscreenEnabled?line('full','Display'):''}</div>
 <small>Auto adjusts 3D detail. Painted uses illustrated sprites. Reduced motion softens impacts and steadies the camera.</small>
 <small>${book.local?'Progress saves in this browser.':'Saving is unavailable outside this session.'}</small>
 <div class="buttons">${button('back','Back','gold')}</div>`);refreshOptions();
}
function refreshOptions(){
 if(overlay!=='settings')return;
 const get=k=>panel.querySelector(`[data-do="${k}"]`);
 for(const id of ['audio','music','calm']){get(id).textContent=opt[id]?'On':'Off';get(id).setAttribute('aria-pressed',opt[id])}
 get('view').textContent=views[opt.view];get('view').dataset.view=opt.view;
 if(get('full'))get('full').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';
 document.body.classList.toggle('calm',!!opt.calm);
}
function pause(){
 if(screen!=='fight'||busy||s.phase!=='fight')return;
 remember();sound.quiet();
 if(s.land){
  dialog('pause','Mosswild · v0.4.0','Under the leaves',`<p>Saved ${book.local?'on this browser':'for this session'} · ${views[field.dataset.mode]}</p>
  <div class="stack">${button('resume','Resume','gold')}<div class="pair">${button('guide','Field guide')}${button('settings','Settings')}</div>
  ${button('home','Save & return to title')}</div>`);return;
 }
 dialog('pause',`Wave ${s.wave} · ${zone(s.wave)}`,'Taking cover',`<p>${esc(waves[s.wave-1].name)} · ${s.remaining} left</p>
 <div class="stack">${button('resume','Resume','gold')}<div class="pair">${button('guide','Field guide')}${button('settings','Settings')}</div>${valleyButton()}${button('home','Save & return to title')}</div>
 <small>${views[field.dataset.mode]} · ${book.local?'Saved locally':'Session only'} · v0.4.0</small>`);
}
function back(){
 if(playing()){pause();return}
 if(overlay==='pause'||overlay==='wild'){resume();return}
 if(['guide','settings'].includes(overlay)&&backTo==='pause'){pause();return}
 if(['guide','settings','replace','difficulty'].includes(overlay)){const dest=overlay==='guide'?'guide':overlay==='settings'?'settings':'start';home();focus($(dest))}
}
function fresh(){
 if(data.active){dialog('replace','New run','Leave this brood?',`<p>Starting over replaces your wave ${data.active.wave} checkpoint. Your discoveries and record stay.</p><div class="buttons">${button('back','Keep save')}${button('confirm','Start over','gold')}</div>`);return}
 difficulty();
}
function difficulty(){
 if(!data.wins){launch();return}
 dialog('difficulty','Crown earned','Pick your fight',`<div class="stack">${button('normal','Standard','gold')}${button('hard','Heroic · tougher raiders')}${button('back','Back')}</div>`);
}
function choice(){
 const labels=['','Who joins your brood?','Choose your evolution','Forge a skill','Grow your brood','Claim the throne'];
 const icon=o=>({fork:'gem',spring:'dash',quake:'slam',bond:'bud',fury:'slam',feast:'gem',fortress:'royal'}[o.id]||o.id);
 const cards=s.choices.map((o,i)=>`<button data-pick="${i}"><kbd>${i+1}</kbd>${image(icon(o,i))}<span><b>${esc(o.title)}</b>${esc(o.desc)}</span></button>`).join('');
 dialog('choice',`Wave ${s.wave} cleared · ${fmt(s.score)} pts`,labels[s.wave]||'Choose a gift',
  `<p>Next: ${esc(zone(s.wave+1))} · ${esc(waves[s.wave].name)}</p><div id="picks">${cards}</div>
   <div class="buttons">${valleyButton()}${button('home','Save & return to title')}</div>`,true);
}
function result(){
 const win=s.phase==='won';const record=s.score>data.record;
 if(win&&data.valley){data.valley.land.shells+=10;book.keep(data.valley)}book.finish(s);
 const speech=win?'The guild crossed out “Slay one slime” and posted a raid notice with your name on it.':'The adventurers turned in their quest. Your next little sprout is already awake.';
 dialog('end',win?'Guild quest failed':`Wave ${s.wave} · ${zone(s.wave)}`,win?'Long live the mob!':'You dropped loot.',
  `${image(win?'crown':'bud','hero-icon')}<p>${speech}</p>
   <p><b>${fmt(s.score)} points${record?' · New best!':''}</b><br>${s.kills} heroes down · Best chain ${s.bestCombo}</p>
   <div class="buttons">${valleyButton()}${button('home','Title')}${button('again','Play again','gold')}</div>${win?'<small>Heroic mode unlocked at the title.</small>':''}`);
}
function hud(dt){
 const p=s.player;const boss=p.form==='crown'&&!s.land;$('vitals').classList.toggle('boss',boss);field.classList.toggle('raid',boss);
 if($('face').dataset.form!==p.form){$('face').src=`./assets/${slug(p.form)}.webp`;$('face').dataset.form=p.form}
 copy('form',boss?(innerWidth<641?'Boss · You':'Raid boss · You'):forms[p.form]);copy('level','Lv. '+p.level);
 $('hp').style.transform=`scaleX(${clamp(p.hp/p.maxHp,0,1)})`;copy('health',`${Math.ceil(Math.max(0,p.hp))} / ${Math.ceil(p.maxHp)}`);
 copy('zone',zone(s.wave));copy('count',`Wave ${s.wave}/${waves.length} · ${s.remaining} left`);copy('score',fmt(s.score));
 $('slam').querySelector('b').textContent=p.boost>0?'Slam!':'Slam';
 copy('chain',s.combo>=2?`${s.combo} chain ×${Number(s.multi.toFixed(1))}`:'');
 for(const key of ['dash','slam']){
  const el=$(key),cd=Math.max(0,p[key+'Cd']);el.classList.toggle('cool',cd>0);
  el.style.setProperty('--cd',Math.round(100*cd/p[key+'Max'])+'%');el.querySelector('i').textContent=cd>0?cd.toFixed(1):'';
 }
 if(s.land)wild.status(s);
 field.dataset.pos=`${p.x.toFixed(2)},${p.z.toFixed(2)}`;field.dataset.wave=s.wave;
 $('hurt').style.opacity=opt.calm?'0':String(red);red=Math.max(0,red-dt*3.7);
 if(banner>0){banner-=dt;if(banner<=0)show('toast',false)}
}
function draw(dt,raw=dt){
 for(const e of s.events){
  sound.cue(e);hitStop=Math.max(hitStop,impact(e,opt.calm).freeze);
  if(e.type==='hurt')red=.83;
  if(e.type==='perfect')announce(`Perfect dash!  ×${s.multi.toFixed(1)}`,1.1);
 }
 stage.draw(s,dt,raw);hud(dt);s.events=[];
}
function tick(now){
 if(!playing())return;
 const raw=last?Math.max(0,(now-last)/1000):simStep;last=now;const dt=Math.min(.10,raw);
 const skip=Math.min(hitStop,dt);hitStop-=skip;lag+=dt-skip;
 const events=[],hadWrit=!!s.land?.wanted?.active;
 while(lag+1e-9>=simStep&&s.phase==='fight'){
  if(s.land)wild.tick(s,controls.sample(),simStep);else step(s,controls.sample(),simStep);events.push(...s.events);lag-=simStep;
 }
 s.events=events;draw(dt,raw);
 if(hadWrit&&!s.land.wanted.active){remember();wild.receipt();return}
 if(s.phase!=='fight'){
  screen=s.phase;controls.reset();if(screen==='choice'){book.checkpoint(s);choice()}else result();return;
 }
 sound.tick(s);saving+=dt;if(saving>4){remember();saving=0}
 frameId=requestAnimationFrame(tick);
}
function resume(){
 if(busy||!s||s.phase!=='fight')return;
 dismiss();screen='fight';controls.reset();userGesture();stage.prepare();focus(field);last=lag=hitStop=0;
 cancelAnimationFrame(frameId);frameId=requestAnimationFrame(tick);
}
function beginWave(){
 book.checkpoint(s);red=0;saving=0;
 announce(s.wave===1?'Keep moving! You spit automatically.':s.wave===6?'RAID BOSS · That health bar is yours!':`Wave ${s.wave} · ${waves[s.wave-1].name}`,2.35);
 draw(0);resume();
}
function pick(i){if(overlay!=='choice'||!s.choices[i])return;const id=s.choices[i].id;userGesture();sound.cue({type:'pick'});choose(s,id);beginWave()}
async function launch(hard=false,save=null,valley=false){
 if(busy)return;userGesture();busy=true;wild.stop();dismiss();show('loading',true);field.dataset.ready='no';
 try{
  stage??=await makeStage($('world'),$('paint'),field,opt);
  s=valley?(book.wild()||hatch()):save||createRun({hard,seed:Math.floor(Math.random()*2147483646)+1});
  field.classList.toggle('wild',valley);show('over',valley);$('slam').querySelector('kbd').textContent=valley?'J':'E';
  show('home',false);show('field',true);stage.reset();controls.reset();busy=false;
  if(valley){
   screen='fight';remember();red=saving=0;
   banner=0;show('toast',false);
   draw(0);resume();
  }else if(s.phase==='choice'){screen='choice';draw(0);choice()}else beginWave();
  show('loading',false);field.dataset.ready='yes';
 }catch(e){console.error(e);home();dialog('error','The gate jammed','Could not start',`<p>${esc(e.message)}</p>${button('home','Back to title')}`)}
}
for(let i=0;i<19;i++){
 const dot=document.createElement('i');dot.style.cssText=`left:${Math.random()*98}%;top:${Math.random()*95}%;animation-delay:${-Math.random()*5}s;animation-duration:${4+Math.random()*4}s`;$('sprigs').append(dot);
}
const enterWorld=()=>launch(false,null,true);$('wilds').onclick=enterWorld;
$('wanted').onclick=async()=>{await enterWorld();if(outside())wild.board()};
$('start').onclick=fresh;$('guide').onclick=guide;$('settings').onclick=settings;$('pause').onclick=pause;
$('continue').onclick=()=>launch(false,book.resume());
const actions={back,home,settings,guide,valley:enterWorld,resume,confirm:difficulty,normal:()=>launch(),hard:()=>launch(true),again:()=>launch(!!s.hard),
 full:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}}};
panel.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.pick!=null){pick(+b.dataset.pick);return}
 const k=b.dataset.do;
 if(Object.hasOwn(opt,k)){
  if(k==='view'){const keys=Object.keys(views);opt.view=keys[(keys.indexOf(opt.view)+1)%keys.length]}
  else opt[k]=!opt[k];
  book.save();refreshOptions();return;
 }
 actions[k]?.();
});
document.addEventListener('fullscreenchange',refreshOptions);
document.addEventListener('keydown',e=>{
 if(!overlay)return;
 if(overlay==='choice'&&/^[1-9]$/.test(e.key)&&!e.repeat){e.preventDefault();pick(Number(e.key)-1)}
 if(e.key==='Tab'){
  const buttons=Array.from(panel.querySelectorAll('button'));const i=buttons.indexOf(document.activeElement);
  if(e.shiftKey&&i<=0){e.preventDefault();focus(buttons.at(-1))}else if(!e.shiftKey&&i===buttons.length-1){e.preventDefault();focus(buttons[0])}
 }
});
function sleep(){controls.reset();if(playing())pause();sound.quiet()}
window.addEventListener('blur',sleep);window.addEventListener('pagehide',sleep);
document.addEventListener('visibilitychange',()=>{if(document.hidden)sleep()});
window.addEventListener('resize',()=>{controls.reset();if(s&&stage&&!busy&&overlay)draw(0)});
home();
