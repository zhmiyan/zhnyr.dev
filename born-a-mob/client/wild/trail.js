import {goods,sites,plants,byId,distance,region,steer} from '../../core/country.js';
import {act,consume,recall,morph,mastery,guards,near,ready,rescued,roam} from '../../core/wild.js';
import {relative,lookControls} from './look.js';
import {setupNest} from './nursery.js';
import {chart} from './chart.js';
import {skyName} from './view.js';
const items={berry:'ember',cap:'mushroom',moss:'thorn',soup:'bud',tonic:'wisp'};
const usage={berry:'Food + water',cap:'Food + HP',moss:'MP',soup:'Heal 42 HP',tonic:'Restore 65 MP'};
const route=['elder','bell','cap','lumen','rook','gate'];
function next(l){return route.find(id=>id==='elder'?!l.met:!rescued(l,id))||'gate'}
const word=s=>s[0].toUpperCase()+s.slice(1);
function closestPlant(s,item){return plants.filter(o=>o.item===item&&ready(s,o)).sort((a,b)=>distance(s.player,a)-distance(s.player,b))[0]}
function local(s){
 const o=byId[s.land.track];if(o&&distance(s.player,o)<2.15&&ready(s,o)&&!rescued(s.land,o.id))return o;
 const here=near(s);return here&&!rescued(s.land,here.id)?here:null;
}
function direction(a,b){let i=Math.round(Math.atan2(b.x-a.x,a.z-b.z)*4/Math.PI);return ['N','NE','E','SE','S','SW','W','NW'][(8+i)%8]}
function prompt(o,s){
 const n=guards(s,o.id);if(n)return `Patrol · ${n} left`;
 return o.verb;
}
// The nursery has a front path. Follow it between the flower posts when arriving
// from the side. Manual steering still takes over on the very next step.
export function approach(goal,from){
 const porch=goal.id==='nursery'?{x:goal.x,z:goal.z-5.3}:null;
 let turning=porch&&distance(from,goal)>3;
 return (p,den)=>{
  if(turning&&distance(p,porch)<.28)turning=false;
  if(turning)return steer(p,porch,den);
  return distance(p,goal)<=(porch?1.85:1.35)?null:steer(p,goal,den);
 };
}
export function trail({$,field,get,active,modal,dialog,announce,resume,book,raid,copy,show,sound,image,button}){
 let walking=false,leg;
 const look=lookControls(field,()=>active()?get():null,()=>{});
 const flat=()=>field.dataset.mode==='paper';
 function status(s){
  const l=s.land,p=s.player,o=local(s),goal=byId[l.track]||byId.elder;
  const n=distance(p,goal);
  copy('zone',region(p));copy('count',`${skyName(s)} · ${l.shells} shells`);
  copy('mana',`MP ${Math.floor(l.mp)}`);copy('food',`Food ${Math.ceil(l.food)}`);copy('water',`Water ${Math.ceil(l.water)}`);copy('rest',`Rest ${Math.ceil(l.sleep)}`);
  show('track',walking||o!==goal);
  copy('track',`${walking?'Stop':n<2.2?'Here':'Walk'} · ${goal.name}${n<2.2?'':` · ${Math.ceil(n)}m`}`);
  copy('lookhelp',flat()?'Move · WASD    Use · E    Slam · J    Dash · Space':document.pointerLockElement===field?'Mouse look · Esc to release   /   E Use   /   J Slam   /   M Map':'Click to look · Scroll to zoom · E Use · J Slam · M Map');
  show('eye',!flat());copy('eye',l.zoom?'1st':'3rd');show('use',!!o);
  if(o){copy('use',prompt(o,s));$('use').dataset.site=o.id}else $('use').removeAttribute('data-site');
  field.dataset.area=region(p);field.dataset.pov=flat()?'painted':l.zoom?'third':'first';
  field.dataset.bearing=l.yaw.toFixed(3);field.dataset.walk=walking?'on':'off';
 }
 function tick(s,keys,dt){
  const l=s.land,o=byId[l.track];
  const motion=!flat()?relative(l,keys):keys;
  if(keys.x||keys.z||keys.dash)walking=false;
  if(walking&&o){
   const v=leg(s.player,l.den);
   if(!v||!ready(s,o)){walking=false;announce(!v?o.name:'Already picked',1.2)}
   else{
    Object.assign(motion,v);
    if(!flat()){
     const a=Math.atan2(motion.x,-motion.z)-l.yaw;
     l.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*6);
    }
   }
  }
  const falls=l.falls,found=l.visited.length;roam(s,motion,dt);
  if(l.falls!==falls){walking=false;announce('Tilla brought you home. Your pack is safe.',3.2)}
  else if(l.visited.length>found)announce(`${region(s.player)} discovered`,1.9);
 }
 const op=(id,text,cls='')=>`<button class="${cls}" data-wild="${id}">${text}</button>`;
 const stop=()=>{walking=false;look.release()};
 function submit(r){
  if(!r)return;const s=get();
  if(!r.ok){if(modal()==='wild'){copy('answer',r.msg)}else announce(r.msg);return}
  if(r.dungeon){book.keep(s);raid();return}
  if(modal()==='wild')resume();
  book.keep(s);sound.cue({type:'pick'});announce(r.msg,2.45);status(s);
 }
 function top(label){return `<div class="topbar"><p class="quest" id="answer" role="status">${label}</p>${button('resume','Back')}</div>`}
 function track(id){const s=get();s.land.track=id;leg=approach(byId[id],s.player);walking=distance(s.player,byId[id])>1.6;book.keep(s);resume();status(s)}
 const nest=setupNest({$,get,modal,dialog,announce,resume,track,book,copy,sound,image,button,closestPlant});
 function atlas(){
  const s=get(),l=s.land,p=s.player;
  const row=o=>{
   const done=rescued(l,o.id);
   return op('walk:'+o.id,`${image(o.icon)}<span>${o.name}<small>${done?'Cleared · ':''}${direction(p,o)} · ${Math.ceil(distance(o,p))} m</small></span>`,l.track===o.id?'pinned':'');
  };
  const choice=[...sites.filter(o=>ready(s,o)),...Object.keys(items).slice(0,3).map(id=>closestPlant(s,id)).filter(Boolean)];
  dialog('wild',`${l.visited.length}/6 lands · ${l.freed.length}/3 rescued`,'Mosswild',top('Pick a trail to walk. Steer to take over.')+
   `<div class="chart-row"><div class="chart-key"><canvas width="600" height="600" id="valley-chart" aria-label="Mosswild, north up"></canvas><small>Mint · you &nbsp; / &nbsp; Gold · captives &nbsp; / &nbsp; Pink · little ones</small></div><div class="atlas-grid">${choice.map(row).join('')}</div></div><div class="buttons">${op('recall','Recall home · 20 MP')}${op('walk:'+next(l),'Follow story','gold')}</div>`,true);
  chart($('valley-chart'),s);
 }
 function pack(){
  const s=get(),l=s.land;
  const line=Object.keys(items).map(k=>op('eat:'+k,`${image(items[k])}<span>${goods[k]} ×${l.bag[k]}<small>${usage[k]}</small></span>`)).join('');
  const masteryList=Object.entries(l.xp).map(([key,x])=>`<span>${key} <b>${mastery(x)}</b></span>`).join('');
  const forms=l.freed.map(id=>{const o=byId[id];return op('form:'+id,`${image(o.element)}<span>${word(o.element)}<small>${o.name}</small></span>`,s.player.element===o.element?'worn':'')}).join('');
  dialog('wild',`${l.shells} shells · ${s.kills} hunters defeated`,'Slime pack',top('Tap food to use it. Your brood follows you.')+
   `<div class="bag-grid">${line}</div><p class="row-note">Mastery · up to 100 in each trade</p><div class="progress">${masteryList}</div>
   <p class="row-note">${l.freed.length?'Change bloodline':'Free a captive to unlock its bloodline.'}</p><div class="bag-grid">${forms}</div>
   <div class="buttons">${nest.open(s)}</div><small>Relics ${l.relics.length}/3 · Den ${l.den}/2 · ${l.board?'Bounty torn down':'The guild is hunting you'}</small>`,true);
 }
 function use(){
  if(!active())return;
  const s=get(),o=local(s);if(!o)return;
  const l=s.land,k=o.id;walking=false;
  if(o.kind==='little'||o.kind==='nursery'){nest.use(o);return}
  if(o.kind==='plant'){
   const r=act(s,k);if(l.track===k)l.track='pot';submit(r);return;
  }
  if(o.kind==='well'){submit(act(s,k));return}
  const option=(key,name,cls='')=>op('act:'+k+':'+key,name,cls);
  let story='',choices='';
  if(o.kind==='elder'){
   act(s,k);l.track=next(l);book.keep(s);
   story=l.board?'They crossed our names off the quest board! Stay for soup, or go make a mess of their dungeon.':
    '“The guild posted a beginner quest: catch three monsters. That’s our family in those cages, sprout. Let’s get them home.”';
   choices=op('walk:'+l.track,l.board?'Walk to the dungeon':'Find '+byId[l.track].name,'gold')+op('walk:'+(closestPlant(s,'berry')?.id||'pot'),'Gather for soup')+nest.open(s);
  }else if(o.kind==='trap'||o.kind==='relic'||o.kind==='tower'){
   const r=act(s,k);if(r.ok)l.track=next(l);submit(r);return;
  }else if(k==='pot'){
   story=`In your pack: ${l.bag.berry} Glowberry · ${l.bag.cap} Honeycap · ${l.bag.moss} Star moss. Eat your cooking or sell it to Pip.`;
   choices=option('soup','Brood soup · Berry + cap','gold')+option('tonic','Night tea · Berry + moss');
  }else if(k==='trade'){
   story=`“I run the only night market that stays open all day.” You have ${l.shells} shells. Each order renews in one minute.`;
   choices=option('sell','Sell soup · +7 shells','gold')+option('tea','Sell tea · +9 shells')+option('buy','Buy Honeycap · 3 shells');
  }else if(k==='den'){
   story=`${['A fern bed on a patch of moss.','A snug mushroom cottage.','Your own lantern lodge.'][l.den]} ${l.shells} shells in your pack. Improvements grant 10 max HP each.`;
   choices=(l.den<2?option('build',l.den?'Raise lodge · 12 shells':'Build cottage · 6 shells','gold'):'')+option('sleep','Sleep · free');
  }else if(k==='gate'){
   story='Optional dungeon · Survive six waves and become the raid boss. Your valley inventory and your dungeon build save separately. Clear the raid for 10 shells.';
   choices=option('raid',book.data.active?`Resume raid · wave ${book.data.active.wave}`:'Begin the raid','gold');
  }
  dialog('wild',region(s.player),o.name,`<p>${story}</p><p id="answer" role="status" class="quest"></p><div class="stack">${choices}${button('resume','Back to the wilds')}</div>`);
 }
 $('atlas').onclick=atlas;$('pack').onclick=pack;$('eye').onclick=look.cycle;$('use').onclick=use;
 $('track').onclick=()=>{if(walking){walking=false;return}const o=byId[get().land.track];if(o&&local(get())===o)use();else track(o?.id||'elder')};
 $('dialog').addEventListener('click',e=>{
  const id=e.target.closest('[data-wild]')?.dataset.wild;if(!id||modal()!=='wild')return;
  const [cmd,target,arg]=id.split(':'),s=get();
  if(cmd==='walk'){track(target);return}
  if(cmd==='recall'){submit(recall(s));return}
  if(cmd==='form'){submit(morph(s,target));return}
  if(cmd==='eat'){submit(consume(s,target));return}
  if(cmd==='act')submit(act(s,target,arg));
 });
 document.addEventListener('keydown',e=>{
  if(!active()||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  const fn={KeyM:atlas,KeyB:pack,KeyE:use,KeyV:look.cycle,KeyL:()=>look.lock(),KeyQ:()=>look.turn(-140,0),KeyR:()=>look.turn(140,0)}[e.code];
  if(fn){e.preventDefault();fn()}
 });
 return {tick,status,stop,atlas,pack};
}
