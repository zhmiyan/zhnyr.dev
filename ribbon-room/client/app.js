import { slots, first, find, catalog, tones, colors, wear, paint, shuffle, cards, checks, claim, encode, decode, saveLook, restore, serialize, covered, matchSet } from '../core/studio.js';
import { loadArt, render, thumbnail } from './art.js';
import { storyMode } from './story.js';
import { openBooth } from './booth.js';
import { readDuo } from '../core/booth.js';
import { cafeCounter } from './counter.js';
import { makeBook } from './album.js';

const $ = id => document.getElementById(id);
const el = (tag,cls,text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('class','icon');
  svg.setAttribute('aria-hidden','true');
  const use = document.createElementNS(ns,'use');
  use.setAttribute('href','#ic-'+name);
  svg.append(use);
  return svg;
}
function button(text, action, cls='', symbol) {
  const node = el('button',cls,text);
  node.addEventListener('click',action);
  if (symbol) node.prepend(icon(symbol));
  return node;
}
const storageKey = 'ribbon-room:1';
let state = restore(null), active = 'tops', toastTimer;
const undo = [], redo = [];
function say(text) {
  clearTimeout(toastTimer);
  $('status').textContent = text;
  toastTimer = setTimeout(() => { $('status').textContent=''; },2600);
}
function write() {
  try { localStorage.setItem(storageKey,serialize(state)); }
  catch { say('Storage is off. This visit only — take a photo to keep it.'); }
}
function change(look,mode='edit') {
  if (!look || encode(look) === encode(state.look)) return;
  (mode === 'undo' ? redo : undo).push(state.look);
  if (undo.length > 80) undo.shift();
  if (mode === 'edit') redo.length=0;
  state.look = look;
  refresh();
  write();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const star of $('glints').children) {
      star.animate([{opacity:0,transform:'scale(.1)'},{opacity:1,offset:.32},
        {opacity:0,transform:'translateY(-18px) scale(1.35)'}],{duration:480,delay:Math.random()*110});
    }
  }
}
function showRack(key, page) {
  active = key;
  const rack = catalog[key];
  const worn=find(key,state.look[key]);
  const number=page ?? Math.floor((worn?.index||0)/6);
  const switcher=$('rack-page');
  switcher.hidden=rack.items.length<=6;
  const labels={bows:['Bows','Flowers','Stars','Sweets','Pier'],dresses:['Gala','Daywear'],
    scenes:['Classic','Dates','Town']}[key] || ['Classic','New'];
  const next=(number+1)%Math.ceil(rack.items.length/6);
  switcher.textContent=labels[next]+' ›';
  switcher.setAttribute('aria-label',`Show ${labels[next]} · ${rack.name}`);
  switcher.dataset.page=number;
  switcher.title=`${labels[number]} · ${number+1} of ${labels.length}`;
  switcher.onclick=()=>showRack(key,next);
  const title=key==='bows' || key==='scenes' || key==='dresses' ? labels[number] : 'New '+rack.name.toLowerCase();
  $('heading').textContent=number || key==='dresses' ? title : rack.name;
  for (const b of $('racks').children) b.setAttribute('aria-pressed',b.dataset.slot===key);
  const items = rack.items.slice(number*6,number*6+6).map(item => {
    const b = button('',() => change(wear(state.look,key,item.id)),'tile');
    b.dataset.id=item.id;
    const tick=el('span','selected'); tick.append(icon('check'));
    b.append(el('div','thumb'),el('span','name',item.label),tick);
    return b;
  });
  $('items').replaceChildren(...items);
  $('custom').replaceChildren();
  if (rack.items[0].mid) $('custom').append(swatches(key,colors,'Dye'));
  if (key === 'hair') $('custom').append(swatches('tone',tones,'Skin'));
  refreshRack();
}
function swatches(key,palette,title) {
  const row = el('div','palette');
  row.setAttribute('role','group'); row.setAttribute('aria-label',title);
  row.append(el('span','',title));
  for (const [id,color] of Object.entries(palette)) {
    const b = button('',() => change(paint(state.look,key,id)),'swatch');
    b.dataset[key === 'tone' ? 'tone' : 'colorId'] = id;
    b.title = title+': '+id;
    b.setAttribute('aria-label',b.title);
    const bead = el('span',color ? '' : 'original');
    if (color) bead.style.background = color;
    b.append(bead); row.append(b);
  }
  return row;
}
function refreshRack() {
  const look = state.look;
  for (const b of $('items').children) {
    const id = b.dataset.id;
    b.setAttribute('aria-pressed',!covered(look,active) && id===look[active]);
    const signature = [look.tone,id===look[active] && look.dye[active]].join();
    if (b.dataset.color !== signature) {
      b.dataset.color = signature;
      b.firstChild.replaceChildren(thumbnail(active,id,look));
    }
  }
  const match=$('match-set');
  const worn=$('items').querySelector('[aria-pressed=true]');
  match.hidden=!worn || look.dresses!==null || !['tops','bottoms','shoes'].includes(active);
  match.disabled=match.hidden || matchSet(look,active)===look;
  $('remove').hidden = !catalog[active].optional;
  $('remove').disabled = !look[active];
  const locked = state.locks.includes(active);
  const hint = locked ? 'Unlock for shuffle' : 'Lock for shuffle';
  $('lock').title = hint;
  $('lock').setAttribute('aria-label',hint);
  $('lock').setAttribute('aria-pressed',locked);
  $('lock').replaceChildren(icon(locked ? 'lock-keyhole' : 'lock-keyhole-open'),locked ? 'Locked' : 'Lock');
  $('shuffle').disabled=slots.every(k=>state.locks.includes(k) || covered(look,k) || (k==='dresses' && !look.dresses));
  $('remove').lastChild.textContent=active==='dresses'?'Separates':'Remove';
  for (const b of $('custom').querySelectorAll('button')) {
    b.disabled = !look[active] || covered(look,active);
    const selected = b.dataset.tone ? b.dataset.tone===look.tone : b.dataset.colorId===(look.dye[active]||'original');
    b.setAttribute('aria-pressed',selected);
  }
}
function refresh() {
  const worn=find(active,state.look[active]);
  if (worn && ![...$('items').children].some(b=>b.dataset.id===worn.id)) showRack(active);
  render($('stage'),state.look);
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
  refreshRack();
  updateCards();
}
function sizeStage() {
  const rect = $('mirror').getBoundingClientRect();
  if (!rect.height || !rect.width) return;
  const canvas = $('stage');
  canvas.width = Math.round(1024 * rect.width/rect.height);
  canvas.height = 1024;
  render(canvas,state.look);
}
function activate(card) {
  state.active = card?.id ?? null;
  $('sheet').close();
  updateCards(); write();
}
function openCards() {
  const list = el('div','cards');
  for (const card of cards) {
    const win = state.stamps[card.id];
    const entry = button('',() => win ? tryOn(win) : activate(card),'card');
    entry.dataset.card = card.id;
    entry.append(win ? printLook(win,190) : thumbnail('pals',card.icon),el('strong','',card.title));
    const tag = el('small','',win ? 'Wear look' : state.active===card.id ? 'Resume' : 'Style it');
    if (win) { tag.prepend(icon('medal')); entry.classList.add('won'); }
    entry.append(tag); list.append(entry);
  }
  const text = Object.keys(state.stamps).length === cards.length ? 'All stamps collected! Pick a card to wear your winning outfit.' :
    'Pick a theme and match three pieces to earn a stamp. Tap each clue to find its rack.';
  sheet('Style cards',el('p','',text),list);
}
function award(card) {
  const earned = claim(state.stamps,card,state.look);
  if (earned === state.stamps) return;
  state.stamps=earned;
  activate(null);
  const message = Object.keys(earned).length === cards.length ? 'You collected every stamp!' : 'Stamp earned! Your outfit is now on this card.';
  sheet(card.title,el('p','',message),printLook(state.look,520),button('Style cards',openCards,'pill primary','medal'));
}
function updateCards() {
  const card = cards.find(c => c.id === state.active);
  const tray = $('quest');
  $('wins').textContent = Object.keys(state.stamps).length+'/'+cards.length;
  tray.hidden = !card;
  if (!card) { tray.replaceChildren(); return; }
  const matched = checks(card,state.look);
  const count = matched.filter(Boolean).length;
  const label = el('strong','',card.title);
  const clues = el('div','clues');
  Object.entries(card.needs).forEach(([slot,id],i) => {
    const piece = find(slot,id).label;
    const cue = button(piece,() => showRack(slot,Math.floor(find(slot,id).index/6)),matched[i] ? 'met' : '',matched[i] ? 'check' : 'circle');
    cue.dataset.clue=slot;
    cue.setAttribute('aria-label',(matched[i] ? 'Matched: ' : 'Find ')+piece+', '+catalog[slot].name);
    clues.append(cue);
  });
  const stamp = button(count===matched.length ? 'Claim stamp' : count+' / '+matched.length,() => award(card),'primary pill','stamp');
  stamp.id='claim'; stamp.disabled=count!==matched.length;
  const exit = button('',() => activate(null),'exit','x');
  exit.setAttribute('aria-label','Leave challenge');
  tray.replaceChildren(label,clues,stamp,exit);
}
function sheet(title,...nodes) {
  $('sheetTitle').textContent = title;
  $('contents').replaceChildren(...nodes);
  if (!$('sheet').open) $('sheet').showModal();
  $('contents').scrollTop=0;
  $('close').focus({ preventScroll:true });
}
function printLook(look,size) {
  const canvas = document.createElement('canvas');
  canvas.width=canvas.height=size;
  return render(canvas,look);
}
function tryOn(look) {
  $('sheet').close();
  change(look);
}
function saveCurrent() {
  const book = saveLook(state.book,state.look);
  if (book === state.book) {
    say(book.some(l => encode(l)===encode(state.look)) ? 'Already in your lookbook' : 'Lookbook full. Remove a look to make space.');
    return;
  }
  state.book = book;
  say('Saved to your lookbook ♡');
  write();
}
function openPhoto() {
  const print = printLook(state.look,1080);
  const actions = el('div','actions');
  const image = el('img','print');
  image.alt = print.getAttribute('aria-label');
  image.src = print.toDataURL('image/png');
  const download = el('a','pill primary','Save PNG');
  download.prepend(icon('download'));
  download.id = 'download'; download.href = image.src; download.download = 'ribbon-room.png';
  const input = el('input');
  input.id = 'share'; input.readOnly = true;
  input.value = 'https://zhnyr.dev/ribbon-room/#'+encode(state.look);
  input.setAttribute('aria-label','Link to try on this look');
  input.onfocus = () => input.select();
  const copy = button('Copy link',async () => {
    try {
      await navigator.clipboard.writeText(input.value);
      copy.replaceChildren(icon('check'),'Copied!');
    } catch {
      input.focus(); input.select(); copy.textContent='Select & copy';
    }
  },'pill','link-2');
  actions.append(download,copy);
  sheet('Outfit photo',image,actions,el('p','','Send this link to let a friend try on your look.'),input);
}
function mirrorBooth(card){
  openBooth({el,button,sheet,looks:state.book,outfit:card?.outfit??encode(state.look),
    partner:card?.partner,draft:card?.frame});
}
function sharedLook() {
  if (!location.hash) return;
  const duo=readDuo(location.hash.slice(1));
  if(duo){
    mirrorBooth(duo);
    try{history.replaceState(null,'',location.pathname+location.search);}catch{ /* file preview */ }
    return;
  }
  const look = decode(location.hash.slice(1));
  if (!look) { say('That outfit link is incomplete.'); return; }
  const wearIt = button('Try it on',() => tryOn(look),'pill primary','heart');
  wearIt.id = 'try-shared';
  sheet('A look for you',printLook(look,620),wearIt);
  try { history.replaceState(null,'',location.pathname+location.search); } catch { /* File URL. */ }
}
async function start() {
  for (const node of document.querySelectorAll('i[data-icon]')) node.replaceWith(icon(node.dataset.icon));
  try { state = restore(localStorage.getItem(storageKey)); } catch { say('Storage is off. Photos still work.'); }
  await loadArt(images);
  for (const key of ['hair','tops','bottoms','dresses','shoes','bows','pals','scenes']) {
    const item = catalog[key].items[key === 'pals' ? 2 : key === 'scenes' ? 1 : 0];
    const tab = button(key==='dresses'?'Dress':catalog[key].name,() => showRack(key),'tab');
    tab.setAttribute('aria-label',catalog[key].name);
    tab.dataset.slot=key;
    tab.prepend(thumbnail(key,item.id));
    $('racks').append(tab);
  }
  $('undo').onclick = () => change(undo.pop(),'undo');
  $('redo').onclick = () => change(redo.pop(),'redo');
  $('reset').onclick = () => { change(first); say('Original outfit restored'); };
  $('shuffle').onclick = () => change(shuffle(state.look,state.locks));
  $('match-set').onclick=()=>{
    $('items').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    change(matchSet(state.look,active));
  };
  $('lock').onclick = () => {
    const locked = state.locks.includes(active);
    state.locks = locked ? state.locks.filter(key => key !== active) : [...state.locks,active];
    refreshRack(); write();
    say(catalog[active].name+(locked ? ' will shuffle again' : ' will stay put on shuffle'));
  };
  $('remove').onclick = () => change(wear(state.look,active,null));
  $('cards').onclick = openCards;
  $('save').onclick = saveCurrent;
  $('photo').onclick = openPhoto;
  $('close').onclick = () => $('sheet').close();
  $('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };
  const chapter = storyMode({images, el, icon, button, printLook, sheet, showRack, current:()=>state.look});
  const counter=cafeCounter({el,button,sheet,tryOn,current:()=>state.look,background:images.parlor});
  $('cafe').prepend(thumbnail('bows','cherries'));
  $('cafe').onclick=counter;
  $('booth').onclick=()=>mirrorBooth();
  const openBook=makeBook({state,el,button,printLook,tryOn,write,sheet,chapter});
  $('book').onclick=()=>openBook();
  window.addEventListener('hashchange',() => {
    if (decode(location.hash.slice(1))) chapter.dress();
    sharedLook();
  });
  showRack(state.look.dresses?'dresses':active);
  refresh();
  chapter.open(Boolean(decode(location.hash.slice(1))));
  document.body.dataset.ready = 'yes';
  sizeStage();
  new ResizeObserver(sizeStage).observe($('mirror'));
  sharedLook();
}
start().catch(error => {
  document.body.removeAttribute('data-ready');
  $('loading').textContent = 'The wardrobe didn’t open. Reload to try again.';
  console.error(error);
});