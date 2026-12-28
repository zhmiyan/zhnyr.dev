import { beginDate, continueDate, advance, line, readJournal, keepsakes, cast, transcript, skipRead, lineKey } from '../core/date.js';
import { decode, find } from '../core/studio.js';
import { corsage, withPin, thumbnail, drawPostcard, writeNote } from './art.js';
import { flowers, pinOf, seaEndings, letter } from '../core/coast.js';

export function storyMode({images,el,icon,button,printLook,sheet,showRack,current}) {
  const root = document.querySelector('#story');
  const act = document.querySelector('#act');
  const backdrop = root.querySelector('.still');
  const studio = document.querySelector('#game');
  const key = 'ribbon-room:lanterns:1';
  let book = readJournal(null);
  try { book = readJournal(localStorage.getItem(key)); } catch { /* In-memory play. */ }
  const seen=new Set();
  const seenKey='ribbon-room:read:1';
  try {
    const saved=JSON.parse(localStorage.getItem(seenKey));
    if (Array.isArray(saved)) for(const s of saved.slice(-500)) {
      if(typeof s==='string' && s.length<400) seen.add(s);
    }
  } catch { /* Reading history works in memory when storage is blocked. */ }
  function log() {
    const list=el('div','transcript');
    const run=book.run;
    transcript(run).forEach(({speaker,text,reply},index)=>{
      const row=button('',()=>{
        dismiss();
        book.run={...run,path:run.path.slice(0,index)};
        dateScene();
      });
      row.dataset.jump=index;
      row.append(el('strong','',speaker),el('span','',text));
      if(reply) row.append(el('em','','You · '+reply));
      list.append(row);
    });
    sheet('Conversation',el('p','','Tap a line to rewind to it. Saved endings stay in Memories.'),list);
  }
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
  const go=document.querySelector('#go-date');
  const ticket=document.querySelector('#ticket');
  function dress() {
    view('dress');
    const trip=book.ticket;
    const label=trip ? 'Board train' : 'Go on a date';
    go.replaceChildren(icon('heart'),label);
    go.setAttribute('aria-label',label);
    ticket.hidden=!trip;
    if(trip) ticket.textContent='Trip info';
    go.focus({preventScroll:true});
  }
  const dismiss=()=>document.querySelector('#sheet').close();
  function departure(origin) {
    book.ticket=origin;
    view('departure','platform');
    const center=el('div','chapter');
    center.append(el('p','kicker','Chapter II   ·   '+cast[origin.who].name),el('h1','','Two Seats to the Sea'),art('crest','flourish'));
    const resume=control('dress-now','Choose your outfit',dress);
    resume.append(icon('chevron-right'));
    const note=el('p','postmark','A note from the florist: wear a flower clip to make a matching pair.');
    act.append(el('div','brand','Ribbon Room'),center,note,resume);
  }
  ticket.onclick=()=>{
    const name=cast[book.ticket.who].name;
    const flower=control('pick-clip','Try on flowers',()=>{ dismiss();showRack('bows',1); },'pill primary');
    const cancel=control('cancel-trip','Other dates',()=>{ dismiss();book.ticket=null;invitations(); },'pill');
    sheet('Two seats for the coast',el('p','',name+' is waiting at the station. Wear a flower clip to match the corsage you’ll make on the train.'),flower,cancel);
  };
  go.onclick=()=>{
    if (!book.ticket) return invitations();
    book.run=continueDate(book.ticket,current());
    book.ticket=null;
    dateScene();
  };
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
    if (Object.keys(book.endings).length) menu.append(control('memories','Chapters',()=>memories(1),'ghost'));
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
    seen.add(lineKey(line(book.run)));
    try { localStorage.setItem(seenKey,JSON.stringify([...seen].slice(-500))); } catch { /* In memory. */ }
    book.run=next;
    dateScene();
  }
  function back() {
    if (book.run.path.length) {
      book.run={...book.run,path:book.run.path.slice(0,-1)};
      dateScene();
    } else invitations();
  }
  function postcard(run) {
    const {who}=run;
    const title=(run.from ? seaEndings : keepsakes)[line(run).end][1];
    const photo={look:decode(run.outfit),name:cast[who].name,who,title,pin:pinOf(run),
      place:run.from?'shore':'river',flip:false,message:''};
    const board=el('div','printDesk');
    const canvas=Object.assign(el('canvas'),{id:'souvenir',width:1080,height:1260});
    const choices=el('div','printScenes');
    const tools=el('div','printTools');
    const input=Object.assign(el('input'),{id:'dedication',maxLength:34,placeholder:title});
    input.setAttribute('aria-label','Postcard caption');
    let reverse=false;
    const note=photo.pin ? letter(run) : null;
    const renderCard=()=>{
      if (reverse) writeNote(canvas,photo,note);
      else drawPostcard(canvas,photo);
      for(const b of choices.children) b.setAttribute('aria-pressed',b.dataset.print===photo.place);
    };
    const scenes={river:'Lanterns',market:'Market',walk:'Bridge',platform:'Station',train:'Train',shore:'Sunset'};
    for (const [id,label] of Object.entries(scenes)) {
      const b=button(label,()=>{ photo.place=id;renderCard(); });
      b.dataset.print=id;
      b.prepend(art(id,''));
      choices.append(b);
    }
    input.oninput=()=>{photo.message=input.value;renderCard();};
    const save=control('save-pair','Save PNG',()=>{
      const link=el('a');
      link.href=canvas.toDataURL('image/png');
      link.download='ribbon-room-'+photo.name.toLowerCase()+(reverse?'-note':'')+'.png';
      link.click();
    },'pill primary','download');
    const flip=control('switch-sides','Swap sides',()=>{photo.flip=!photo.flip;renderCard();},'pill');
    const btns=el('div','actions');btns.append(flip,save);
    tools.append(choices,input);
    if (note) {
      const changeSide=control('turn-print','Read her note',()=>{
        reverse=!reverse;
        choices.hidden=input.hidden=flip.hidden=reverse;
        changeSide.textContent=reverse?'Back to photo':'Read her note';
        renderCard();
      },'pill');
      tools.append(changeSide);
      changeSide.disabled=true;
      document.fonts.load('500 66px Hand').catch(()=>{}).finally(()=>{changeSide.disabled=false;});
    }
    tools.append(btns);board.append(canvas,tools);
    sheet('Photo for two',board);
    renderCard();
  }
  function workshop() {
    const {who,outfit}=book.run;
    const name=cast[who].name;
    const choice=Array(3).fill(null);
    const worn=flowers.find(f=>f.id===decode(outfit).bows);
    let selected=0;
    const area=el('div','workshop');
    const result=el('div','pinResult');
    const tools=el('div','pinTools');
    const hint=el('p','pinHint',worn ? `Match your ${worn.label.toLowerCase()} in the center for a special reply.` :
      `${name} loves ${who==='ren'?'forget-me-nots':'poppies'}. Choose a center, then two sides.`);
    const labels=['Center','Left','Right'];
    const slots=el('div','stems');
    const choices=el('div','blooms');
    const give=control('give-pin','Give to '+name,()=>{ dismiss(); step('pin:'+choice.join(',')); },'pill primary','heart');
    function redraw() {
      result.replaceChildren(corsage(choice));
      give.disabled=choice.includes(null);
      for (let i=0;i<3;i++) {
        const stem=slots.children[i];
        stem.setAttribute('aria-pressed',selected===i);
        stem.textContent=labels[i]+(choice[i] && i!==selected?' ✓':'');
        stem.title=choice[i] ? find('bows',choice[i]).label : labels[i];
      }
      for (const b of choices.children) b.setAttribute('aria-pressed',choice[selected]===b.dataset.bloom);
    }
    labels.forEach((text,i)=>{
      const b=button(text,()=>{selected=i;redraw();});
      b.dataset.stem=i; b.style.order=[1,0,2][i]; slots.append(b);
    });
    for (const {id,label} of flowers) {
      const b=button(label,()=>{
        choice[selected]=id;
        if (choice.includes(null)) selected=choice.indexOf(null);
        redraw();
      });
      b.dataset.bloom=id;
      b.prepend(thumbnail('bows',id));
      choices.append(b);
    }
    tools.append(slots,choices,give);
    area.append(result,hint,tools);
    redraw();
    sheet('Silk flower cart',area);
  }
  function dateScene() {
    const run=book.run;
    const person=cast[run.who];
    const beat=line(run);
    view('date',beat.background);
    const toolbar=nav(invitations,'Invitations');
    toolbar.append(el('span','place',beat.place));
    const model=run.who+(beat.pose+(run.from ? 2 : 0));
    const pin=pinOf(run);
    const hero=pin ? withPin(model,pin) : art(model,'hero',person.name);
    if (pin) {
      hero.setAttribute('role','img');
      hero.setAttribute('aria-label',person.name+' wearing '+pin.map(id=>find('bows',id).label).join(', '));
    }
    hero.dataset.person=run.who;
    const worn = control('worn','',()=>sheet('Tonight’s outfit',printLook(decode(run.outfit),640)),'');
    worn.setAttribute('aria-label','View tonight’s outfit');
    worn.append(printLook(decode(run.outfit),184));
    toolbar.append(worn);
    const box = el('section','dialogue');
    const prev = control('back-line','',back,'','undo-2');
    prev.setAttribute('aria-label','Go back one line');
    const head = el('div','speaker');
    head.append(el('strong','',beat.speaker));
    const fast=skipRead(run,seen);
    if (fast!==run) head.append(control('fast','Skip read',()=>{ book.run=fast;dateScene(); },''));
    head.append(control('log','Log',log,''),prev);
    const words=el('p','',beat.text);
    words.id='speech';
    words.setAttribute('aria-live','polite');
    box.append(head,words);
    if (beat.craft) {
      const make=control('make-pin','Make her a corsage',workshop,'storyAction','heart');
      box.append(make);
    } else if (beat.options) {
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
      const ending=el('strong','',(run.from ? seaEndings : keepsakes)[beat.end][1]);
      ending.id='ending';
      ending.dataset.ending=beat.end;
      head.firstChild.replaceWith(ending);
      const actions=el('div','finalActions');
      actions.append(control('memories','Memories',memories,'ghost','book-heart'),control('replay','Dress again',dress));
      if (!run.from) actions.prepend(control('continue','Chapter II',()=>departure(run)));
      if (run.from) actions.prepend(control('postcard','Photo',()=>postcard(run),'storyAction','camera'));
      else {
        const camera=control('postcard','',()=>postcard(run),'','camera');
        camera.setAttribute('aria-label','Photo for two');
        head.insertBefore(camera,prev);
      }
      box.prepend(el('small','eyebrow',person.name+'  ·  Chapter '+(run.from?'II':'I')+' complete'));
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
  function memories(which) {
    const chapter=typeof which==='number' ? which : (book.run?.from ? 2 : 1);
    view('memories',chapter===2?'platform':'river');
    nav(book.run && line(book.run).end ? dateScene : invitations,'Back');
    const panel = el('div','invitePanel');
    const tabs=el('div','chapTabs');
    const pages=[keepsakes,seaEndings];
    pages.forEach((page,i)=>{
      const count=Object.keys(page).filter(id=>book.endings[id]).length;
      const label=(i ? 'II · Coast' : 'I · Festival')+'  '+count+'/'+Object.keys(page).length;
      const tab=control(i?'coast-tab':'festival-tab',label,()=>memories(i+1),'ghost');
      tab.setAttribute('aria-pressed',chapter===i+1);
      tabs.append(tab);
    });
    panel.append(el('h2','','Memories'),tabs);
    const list = el('div',chapter===2?'scraps coastScraps':'scraps');
    for (const [id,[who,title]] of Object.entries(pages[chapter-1])) {
      const run = book.endings[id];
      if (!run) {
        const locked = el('div','unknown');
        locked.append(el('strong','',cast[who].name),el('span','','Unseen ending'));
        list.append(locked);
        continue;
      }
      const show = () => {
        const actions=el('div','actions');
        actions.append(control('from-memory','Photo',()=>postcard(run),'pill','camera'));
        actions.append(control('another',run.from?'Replay trip':'Chapter II',()=>{
          dismiss();departure(run.previous||run);
        },'pill primary'));
        sheet(title,printLook(decode(run.outfit),530),el('p','',line(run).text),actions);
      };
      const m=button('',show,'scrap');
      m.dataset.memory=id;
      m.append(art(who+(run.from?'3':'1'),'',cast[who].name),el('strong','',title));
      list.append(m);
    }
    panel.append(list);
    if (chapter===1) panel.append(el('p','warning','Open a festival memory to take her on a second date.'));
    else if (!Object.keys(book.endings).some(id=>seaEndings[id])) {
      panel.append(el('p','warning','Pick a Chapter I memory, then tap Chapter II.'));
    }
    act.append(panel);
  }
  function cover() {
    view('cover');
    const center = el('div','chapter');
    center.append(el('p','kicker','Chapter I   ·   Act I'),el('h1','','A Wish for Two'),art('crest','flourish'));
    const start = control('dress-now','Choose your outfit',dress);
    start.append(icon('chevron-right'));
    act.append(el('div','brand','Ribbon Room'),center,start);
    if(Object.keys(book.endings).length) act.append(control('archive','My chapters',()=>memories(1),'ghost'));
  }
  for(let i=0;i<22;i++) {
    const light = el('b');
    light.style.cssText=`left:${(i*37+3)%99}%;top:${(i*43+19)%95}%;animation-delay:-${i*.77}s;animation-duration:${6+i%6}s`;
    root.querySelector('.motes').append(light);
  }
  document.querySelector('#title-screen').onclick=()=>book.ticket ? departure(book.ticket) : cover();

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
    else if (book.screen==='departure') departure(book.ticket);
    else if (book.screen==='date') dateScene();
    else if (book.screen==='invite') invitations();
    else if (book.screen==='memories') memories();
    else cover();
  }};
}
