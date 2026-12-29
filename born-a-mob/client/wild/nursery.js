import {lost,little,nursery,maskAt,tapSeal,solution,welcome,craving,feed,befriend,glowing,parade,crops,garden} from '../../core/brood.js';
import {distance,goods,region} from '../../core/country.js';
const cmd=(action,label,style='')=>`<button class="${style}" data-brood="${action}">${label}</button>`;
const atHome=s=>distance(s.player,nursery)<=3.05;
export function setupNest({$,get,modal,dialog,announce,resume,track,book,copy,sound,image,button,closestPlant}){
 let seal=null;
 const close=()=>button('resume','Back');
 const open=s=>cmd('open',`Little Lanterns · ${s.land.nest.home.length}/3 home`,'nested');
 const trail=(id,label,style)=>cmd('trail:'+id,label,style);
 function roster(note=''){
  seal=null;
  const s=get(),b=s.land.nest,here=atHome(s),following=little(b.lead?.id);
  const tabs=lost.map(o=>{
   const inside=b.home.includes(o.id),love=b.love[o.id]||0,player=b.pal===o.id;
   const request=craving(b,o);
   const info=inside?love?o.gift:`Favorite: ${goods[o.food]}. A snack earns trust.`:o.line;
   const label=inside?love===2?'Lantern lit':love?'Friends':'Settled':following===o?'Following':region(o);
   let action='';
   if(!inside){
    if(!following)action=trail(o.id,'Find '+o.name);
    else if(following===o)action=here?cmd('settle','Welcome home','gold'):trail('nursery','Lead home','gold');
   }else{
    if(request&&here){
     if(s.land.bag[request])action=cmd('feed:'+o.id,`Feed ${goods[request]}`,'gold');
     else if(request==='soup')action=trail('pot','Cook soup');
     else {const plant=closestPlant(s,request);if(plant)action=trail(plant.id,'Find '+goods[request])}
    }
    if(love)action+=cmd('pal:'+o.id,player?'Rest at home':'Bring along');
   }
   return `<article class="lil ${player?'chosen':''}">${image(o.icon)}<div><h3>${o.name}</h3><strong>${player?'Travelling · ':''}${label}</strong><p>${info}</p></div><div class="care">${action}</div></article>`;
  }).join('');
  const desc=note|| (following?`Escort ${following.name} to the nursery. Walk or take the marked trail.`:!here?'Open a seal, lead a slime home, then visit the nursery to feed it.':'Give each slime a favorite snack and then Brood soup to light its lantern.');
  const control=here?cmd('beds','Grow food'):trail('nursery','Visit nursery');
  const party=glowing(b)&&here?cmd('dance',b.festival?'Parade in progress':'Begin lantern parade','gold'):'';
  dialog('wild',`${b.home.length}/3 home · ${lost.filter(o=>b.love[o.id]===2).length}/3 lit`,'Little Lanterns',
   `<div class="topbar"><p class="quest" id="answer" role="status">${desc}</p>${close()}</div><div id="nursery-list">${tabs}</div>
   <div class="buttons">${control}${party}</div>`,true);
 }
 function beds(note=''){
  seal=null;const s=get(),b=s.land.nest;
  const cells=b.beds.map((crop,index)=>{
   const left=crop?Math.max(0,Math.ceil(crop.at-s.time)):0;
   const actions=crop?(left?trail('spring','Visit spring'):cmd(`grow:${index}:harvest`,'Harvest ×3','gold')):
    crops.map(k=>s.land.bag[k]?cmd(`grow:${index}:${k}`,`Plant ${goods[k]} · ${s.land.bag[k]}`):'').join('');
   return `<div class="bed"><b>${index+1} · ${crop?goods[crop.kind]:'Empty bed'}</b><small>${crop?(left?`${left}s of play left`:'Ready to pick'):'Plant one to grow three.'}</small>${actions||cmd('open','Check pantry')}</div>`;
  }).join('');
  const routes=crops.map(k=>{const o=closestPlant(s,k);return o?trail(o.id,'Get '+goods[k]):''}).join('');
  dialog('wild','Lantern nursery','Sprout beds',`<div class="topbar"><p class="quest" id="answer" role="status">${note||'Crops grow for 24 seconds outside menus. Drink at Dew spring to ripen all three beds.'}</p>${close()}</div><div class="beds">${cells}</div><div class="buttons">${routes}</div><div class="buttons">${cmd('open','Little Lanterns')}</div>`,true);
 }
 function showSeal(o){
  const s=get();if(s.land.nest.lead){roster();return}
  seal=o;
  const cells=Array.from({length:9},(_,i)=>cmd(`tap:${i}`,`<span aria-hidden="true">✦</span><small>${i+1}</small>`)).join('');
  dialog('wild',`${region(o)} · guild snare`,`Free ${o.name}`,`<div class="lock-layout"><div class="prisoner">${image(o.icon)}<p>“${o.line}”</p></div><div>
   <p class="rules">Turn off every star. Tap a tile to flip it and its neighbors above, below, left and right.</p>
   <div class="glyphs" role="group" aria-label="Seal tiles">${cells}</div><p id="bolt" role="status"></p>
   <div class="solver">${cmd('undo','Undo')}${cmd('reset','Reset')}${cmd('hint','Hint')}${close()}</div></div></div>`);
  sync();
 }
 function sync(hint=false){
  const s=get(),mask=maskAt(s,seal),path=solution(mask),best=path[0];
  $('dialog').querySelectorAll('.glyphs button').forEach((el,i)=>{
   const lit=!!(mask&(1<<i));el.setAttribute('aria-pressed',String(lit));el.setAttribute('aria-label',`Tile ${i+1}, ${lit?'lit':'dark'}`);
   el.classList.toggle('hint',hint&&best===i);
  });
  copy('bolt',hint?`Try tile ${best+1}`:`${s.land.nest.locks[seal.id]?.length||0} moves · Best from here: ${path.length}`);
 }
 function turn(n){
  if(!seal||!$('bolt'))return;
  const s=get(),o=seal,r=tapSeal(s,o.id,n);
  if(!r.ok){copy('bolt',r.msg);return}
  book.keep(s);sound.cue({type:!r.msg?'pickup':'evolve'});
  if(!r.msg){sync();return}
  seal=null;dialog('wild','Seal broken',`${o.name} is free!`,`${image(o.icon,'hero-icon')}<p>Walk to the nursery together. Your little one will stay with you, even after a reload.</p><div class="stack">${trail('nursery','Lead home','gold')}${button('resume','Walk on my own')}</div>`);
 }
 function settle(){
  const s=get(),r=welcome(s);if(r.ok){book.keep(s);sound.cue({type:'evolve'})}roster(r.msg);
 }
 function use(o){if(o.kind==='little')showSeal(o);else if(get().land.nest.lead)settle();else roster()}
 $('dialog').addEventListener('click',e=>{
  const code=e.target.closest('[data-brood]')?.dataset.brood;
  if(!code||modal()!=='wild')return;
  const s=get(),[k,id,extra]=code.split(':');
  if(k==='open')return roster();if(k==='beds')return beds();
  if(k==='trail')return track(id);
  if(k==='settle')return settle();
  if(k==='tap'||k==='undo'||k==='reset')return turn(k==='tap'?Number(id):k);
  if(k==='hint')return sync(true);
  const r=k==='feed'?feed(s,id):k==='pal'?befriend(s,id):k==='grow'?garden(s,Number(id),extra):parade(s);
  if(!r.ok){copy('answer',r.msg);return}
  book.keep(s);sound.cue({type:k==='dance'?'win':k==='feed'?'evolve':'pick'});
  if(k==='dance'){resume();announce(r.msg);return}
  if(k==='grow')beds(r.msg);else roster(r.msg);
 });
 document.addEventListener('keydown',e=>{
  if(modal()!=='wild'||!$('bolt')||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  if(/^[1-9]$/.test(e.key)){e.preventDefault();turn(Number(e.key)-1)}
 });
 return {open,use};
}
