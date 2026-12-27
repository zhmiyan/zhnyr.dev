import { beginDate, advance, line, readJournal, keepsakes, cast } from '../core/date.js';
import { decode } from '../core/studio.js';

export function storyMode({images,el,icon,button,printLook,sheet,current}) {
  const root = document.querySelector('#story');
  const act = document.querySelector('#act');
  const backdrop = root.querySelector('.still');
  const studio = document.querySelector('#game');
  const key = 'ribbon-room:lanterns:1';
  let book = readJournal(null);
  try { book = readJournal(localStorage.getItem(key)); } catch { /* In-memory play. */ }
  const art = (id,cls,alt='') => Object.assign(el('img',cls),{src:images[id],alt,draggable:false});
  const control = (id,text,action,cls='storyAction',symbol) => Object.assign(button(text,action,cls,symbol),{id});
  function remember() {
    try { localStorage.setItem(key,JSON.stringify(book)); }
    catch { root.dataset.temporary='true'; }
  }
  function view(screen,place='river') {
    const dressing = screen==='dress';
    book.screen=screen;
    document.body.dataset.screen=screen;
    studio.inert=!dressing;
    root.hidden=dressing;
    act.replaceChildren();
    if (backdrop.dataset.place!==place) {
      backdrop.dataset.place=place;
      backdrop.style.backgroundImage=`url("${images[place]}")`;
    }
    if (!dressing) root.focus({preventScroll:true});
    remember();
  }
  function dress() {
    view('dress');
    document.querySelector('#go-date').focus({preventScroll:true});
  }
  function nav(action,label) {
    const bar=el('nav','storyNav');
    bar.append(control('leave',label,action,'ghost'));
    act.append(bar);
    return bar;
  }
  function invitations() {
    view('invite');
    const bar = nav(dress,'Dressing room');
    const menu = el('div','inviteMenu');
    if (Object.keys(book.endings).length) menu.append(control('memories','Memories',memories,'ghost'));
    bar.append(menu);
    const panel=el('div','invitePanel');
    panel.append(el('p','eyebrow','Lantern Festival'),el('h2','','Who will you meet?'));
    const routes=el('div','letters');
    for (const [id,person] of Object.entries(cast)) {
      const pick = button('',() => {
        book.run = beginDate(id,current());
        dateScene();
      },'letter');
      pick.dataset.who=id;
      const portrait=el('div','portrait');
      portrait.append(art(id+'0',''));
      const inside = el('span','letterText');
      inside.append(el('strong','',person.name),el('small','',person.place),el('span','quote',person.invitation));
      pick.append(portrait,inside);
      routes.append(pick);
    }
    panel.append(routes);
    if (book.run && !line(book.run).end) {
      const name = cast[book.run.who].name;
      menu.append(control('resume','Resume '+name, dateScene,'ghost'));
      panel.append(el('p','warning','A new invitation replaces your date in progress.'));
    }
    act.append(panel);
  }
  function step(action) {
    const next = advance(book.run,action);
    if (next===book.run) return;
    book.run=next;
    dateScene();
  }
  function back() {
    if (book.run.path.length) {
      book.run={...book.run,path:book.run.path.slice(0,-1)};
      dateScene();
    } else invitations();
  }
  function dateScene() {
    const run=book.run;
    const person=cast[run.who];
    const beat=line(run);
    view('date',beat.background);
    const toolbar=nav(invitations,'Invitations');
    toolbar.append(el('span','place',beat.place));
    const hero=art(run.who+beat.pose,'hero',person.name);
    hero.dataset.person=run.who;
    const worn = control('worn','',()=>sheet('Tonight’s outfit',printLook(decode(run.outfit),640)),'');
    worn.setAttribute('aria-label','View tonight’s outfit');
    worn.append(printLook(decode(run.outfit),184));
    toolbar.append(worn);
    const box = el('section','dialogue');
    const prev = control('back-line','',back,'','undo-2');
    prev.setAttribute('aria-label','Go back one line');
    const head = el('div','speaker');
    head.append(el('strong','',beat.speaker),prev);
    const words=el('p','',beat.text);
    words.id='speech';
    words.setAttribute('aria-live','polite');
    box.append(head,words);
    if (beat.options) {
      const options = el('div','replies');
      for(const [id,text] of Object.entries(beat.options)) {
        const reply = button(text,()=>step(id),'reply');
        reply.dataset.reply=id;
        options.append(reply);
      }
      box.append(options);
    } else if (beat.end) {
      if (!book.endings[beat.end]) {
        book.endings[beat.end] = run;
        remember();
      }
      const ending=el('strong','',keepsakes[beat.end][1]);
      ending.id='ending';
      ending.dataset.ending=beat.end;
      head.firstChild.replaceWith(ending);
      const actions=el('div','finalActions');
      actions.append(control('memories','Memories',memories,'ghost','book-heart'),control('replay','Dress again',dress));
      box.prepend(el('small','eyebrow',person.name+'  ·  Chapter complete'));
      box.append(actions);
    } else {
      const next = control('next','Next',()=>step('next'),'');
      next.append(icon('chevron-right'));
      box.append(next);
      box.onclick = event => { if (!event.target.closest('button')) step('next'); };
      hero.onclick = () => step('next');
    }
    act.append(hero,box);
  }
  function memories() {
    view('memories');
    nav(book.run && line(book.run).end ? dateScene : invitations,'Back');
    const panel = el('div','invitePanel');
    panel.append(el('p','eyebrow','A Wish for Two'),el('h2','','Memories'));
    const list = el('div','scraps');
    for (const [id,[who,title]] of Object.entries(keepsakes)) {
      const run = book.endings[id];
      if (!run) {
        const locked = el('div','unknown');
        locked.append(el('strong','',cast[who].name),el('span','','Unseen ending'));
        list.append(locked);
        continue;
      }
      const show = () => sheet(title,printLook(decode(run.outfit),530),el('p','',line(run).text));
      const m=button('',show,'scrap');
      m.dataset.memory=id;
      m.append(art(who+'1','',cast[who].name),el('strong','',title));
      list.append(m);
    }
    panel.append(list);
    act.append(panel);
  }
  function cover() {
    view('cover');
    const center = el('div','chapter');
    center.append(el('p','kicker','Chapter I   ·   Act I'),el('h1','','A Wish for Two'),art('crest','flourish'));
    const start = control('dress-now','Choose your outfit',dress);
    start.append(icon('chevron-right'));
    act.append(el('div','brand','Ribbon Room'),center,start);
  }
  for(let i=0;i<22;i++) {
    const light = el('b');
    light.style.cssText=`left:${(i*37+3)%99}%;top:${(i*43+19)%95}%;animation-delay:-${i*.77}s;animation-duration:${6+i%6}s`;
    root.querySelector('.motes').append(light);
  }
  document.querySelector('#title-screen').onclick=cover;
  document.querySelector('#go-date').onclick=invitations;
  root.addEventListener('keydown',event=>{
    if (event.repeat || event.target.closest('button') || book.screen!=='date') return;
    if (event.key==='ArrowLeft') back();
    if (['Enter',' ','ArrowRight'].includes(event.key)) {
      event.preventDefault();
      if (document.querySelector('#next')) step('next');
    }
  });
  return { dress, open(shared) {
    if (shared || book.screen==='dress') dress();
    else if (book.screen==='date') dateScene();
    else if (book.screen==='invite') invitations();
    else if (book.screen==='memories') memories();
    else cover();
  }};
}
