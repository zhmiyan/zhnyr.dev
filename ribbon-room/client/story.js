import { chapterOf, beginDate, continueDate, advance, line, readJournal, keepsakes, cast, transcript, skipRead, lineKey, printLimit, printScenes, keepPrint, readAlbum, hasPrint } from '../core/date.js';
import { decode, encode, find } from '../core/studio.js';
import { boothPrint, corsage, withPin, thumbnail, drawPostcard, writeNote, recipeCard, sundae } from './art.js';
import { flowers, pinOf, seaEndings, letter } from '../core/coast.js';
import { pierEndings,pierNote } from '../core/pier.js';
import { shotOf } from '../core/booth.js';
import { openBooth } from './booth.js';
import { nightEndings, nightNote, skyOf, starlight } from '../core/stars.js';
import { dessertOf, cafeEndings, cafeNote, ingredient, flavors } from '../core/cafe.js';
import { openCounter, freshDish } from './counter.js';
import { traceSky, revealSky } from './observatory.js';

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
        book.draft=null;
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
    if (screen!=='date') book.draft=null;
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
  const pages=[keepsakes,seaEndings,nightEndings,cafeEndings,pierEndings];
  const roman=['I','II','III','IV','V'];
  // Indexed by the previous chapter. The travel card and opening must also
  // agree when the ticket came from an archived run.
  const trips=[null,{
    action:'Board train',place:'platform',title:'Two Seats to the Sea',info:'Trip info',rack:'flowers',
    hint:'A note from the florist: wear a flower clip to make a matching pair.',
    plan:' is waiting at the station. Wear a flower clip to match the corsage you’ll make on the train.'
  },{
    action:'Meet her',place:'hill',title:'A Sky of Our Own',info:'Star clips',rack:'stars',
    hint:'Wear a celestial clip to choose the color of your constellation.',
    plan:' has the keys to the planetarium. Your hair clip’s color will follow you into the dome. Wear it as it is or try a dye.'
  },{
    action:'To the café',place:'drizzle',title:'A Sunday Special',info:'Sweet clips',rack:'sweets',
    hint:'Wear a sweet clip and match your sundae topping for a secret reply.',
    plan:' saved you a seat by the window. Pick a sweet clip, then choose the matching topping when you share dessert. Any dye works.'
  },{
    action:'To the pier',place:'pier',title:'The Last Picture',info:'Pier clips',rack:'pier charms',
    hint:'Wear a pier charm. Put its sticker on your picture for a secret reply.',
    plan:' has two tokens for the arcade. Wear a pier charm and match it in the photo booth. Dyes are welcome.'
  }];
  const go=document.querySelector('#go-date');
  const ticket=document.querySelector('#ticket');
  function dress() {
    view('dress');
    const trip=book.ticket;
    const label=trip ? trips[chapterOf(trip)].action : 'Go on a date';
    go.replaceChildren(icon('heart'),label);
    go.setAttribute('aria-label',label);
    ticket.hidden=!trip;
    if(trip) ticket.textContent=trips[chapterOf(trip)].info;
    go.focus({preventScroll:true});
  }
  const dismiss=()=>document.querySelector('#sheet').close();
  function departure(origin) {
    book.ticket=origin;
    const chapter=chapterOf(origin),trip=trips[chapter];
    view('departure',trip.place);
    const center=el('div','chapter');
    center.append(el('p','kicker','Chapter '+roman[chapter]+'   ·   '+cast[origin.who].name),
      el('h1','',trip.title),art('crest','flourish'));
    const resume=control('dress-now','Choose your outfit',dress);
    resume.append(icon('chevron-right'));
    const note=el('p','postmark',trip.hint);
    act.append(el('div','brand','Ribbon Room · v'+document.documentElement.dataset.version),center,note,resume);
  }
  ticket.onclick=()=>{
    const name=cast[book.ticket.who].name;
    const chapter=chapterOf(book.ticket),trip=trips[chapter];
    const clip=control('pick-clip','Try on '+trip.rack,()=>{dismiss();showRack('bows',chapter);},'pill primary');
    const cancel=control('cancel-trip','Other dates',()=>{ dismiss();book.ticket=null;invitations(); },'pill');
    sheet(['','Two seats for the coast','Starling Hill','Sugarbell Café','Jubilee Pier'][chapter],el('p','',name+trip.plan),clip,cancel);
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
    book.draft=null;
    dateScene();
  }
  function back() {
    if (book.run.path.length) {
      if(line(book.run).proof)book.draft=shotOf(book.run);
      else if(line(book.run).served)book.draft=dessertOf(book.run);
      else if(line(book.run).projection) book.draft=skyOf(book.run);
      book.run={...book.run,path:book.run.path.slice(0,-1)};
      dateScene();
    } else invitations();
  }
  const albumKey='ribbon-room:postcards:1';
  let album=[], transient=false;
  try { album=readAlbum(localStorage.getItem(albumKey)); } catch { transient=true; }
  function storeAlbum(next) {
    album=next;
    try { localStorage.setItem(albumKey,JSON.stringify(album));transient=false; }
    catch { transient=true; }
  }
  function printInfo(run,entry) {
    const {who}=run;
    const sky=skyOf(run);
    const dish=dessertOf(run);
    const frame=shotOf(run);
    const title=frame?.caption?.trim() || (dish?.name ?? sky?.name ?? pages[chapterOf(run)-1][line(run).end][1]);
    return {look:decode(entry?.outfit??run.outfit),name:cast[who].name,who,title,pin:pinOf(run),sky,dish,frame,
      place:entry?.place??frame?.stage??(dish?'parlor':sky?'roof':run.from?'shore':'river'),flip:entry?.flip??frame?.flip??false,message:entry?.message??''};
  }
  function showPrints(list,confirmRemove,back) {
    for(const entry of album) {
      const photo=printInfo(entry.run,entry);
      const preview=()=>{
        const mini=Object.assign(el('canvas'),{width:252,height:294});
        mini.getContext('2d').scale(mini.width/1080,mini.height/1260);
        drawPostcard(mini,photo);
        return mini;
      };
      const row=el('div','saved printPage');
      const use=button('Open',()=>postcard(entry.run,entry),'try');
      const name=photo.name+' · '+(photo.message.trim()||photo.title);
      use.setAttribute('aria-label','Open '+name);use.prepend(preview());
      const remove=button('',()=>confirmRemove(preview(),'postcard',back,()=>{
        storeAlbum(album.filter(item=>item!==entry));
      }),'forget','trash-2');
      remove.setAttribute('aria-label','Remove '+name);
      row.append(use,remove);list.append(row);
    }
  }
  function postcard(run,entry) {
    const photo=printInfo(run,entry);
    const {sky,title}=photo;
    const board=el('div','printDesk');
    const canvas=Object.assign(el('canvas'),{id:'souvenir',width:1080,height:1260});
    const choices=el('div','printScenes');
    const tools=el('div','printTools');
    const input=Object.assign(el('input'),{id:'dedication',maxLength:34,placeholder:title});
    input.setAttribute('aria-label','Postcard caption');
    input.value=photo.message;
    const snapshot=()=>({run,place:photo.place,message:photo.message,flip:photo.flip,outfit:encode(photo.look)});
    const keep=control('keep-print','Keep',()=>{
      save.focus({preventScroll:true});
      storeAlbum(keepPrint(album,snapshot()));renderCard();
    },'pill','book-heart');
    const keepHint=el('p','keepHint');keepHint.setAttribute('role','status');
    const wardrobe=encode(current());
    const change=control('restyle','',()=>{
      photo.look=decode(encode(photo.look)===wardrobe ? run.outfit : wardrobe);
      renderCard();
    },'pill');
    let reverse=false;
    const note=photo.frame ? pierNote(run) : photo.dish ? cafeNote(run) : sky ? nightNote(run) : photo.pin ? letter(run) : null;
    const renderCard=()=>{
      const saved=hasPrint(album,snapshot());
      const full=album.length>=printLimit;
      keep.disabled=saved || full;
      keep.lastChild.textContent=saved?'Kept':full?'Full':'Keep';
      keep.setAttribute('aria-label',saved?'Kept in Lookbook':full?'Postcard album full':'Keep in Lookbook');
      keepHint.textContent=transient?'This visit only. Download a PNG to keep it.':
        full && !saved?'Remove a postcard from your Lookbook to make room.':
        saved?'Saved in Lookbook → Postcards':'Keep a copy in Lookbook → Postcards';
      const today=encode(photo.look)===wardrobe;
      change.hidden=reverse || (today && wardrobe===run.outfit);
      change.textContent=today?'Use date outfit':'Use current outfit';
      if (reverse && photo.dish) recipeCard(canvas,photo.dish,note,photo.name);
      else if (reverse) writeNote(canvas,photo,note);
      else drawPostcard(canvas,photo);
      for(const b of choices.children) b.setAttribute('aria-pressed',b.dataset.print===photo.place);
    };
    const scenes=printScenes(run);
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
    const btns=el('div','actions');btns.append(flip,keep,save);
    tools.append(choices,input,change);
    if (note) {
      const noteLabel=photo.frame?'Turn over':photo.dish?'Recipe & note':sky?'Star chart & note':'Read her note';
      const changeSide=control('turn-print',noteLabel,()=>{
        reverse=!reverse;
        choices.hidden=input.hidden=flip.hidden=reverse;
        changeSide.textContent=reverse?'Back to photo':noteLabel;
        renderCard();
      },'pill');
      tools.append(changeSide);
      changeSide.disabled=true;
      document.fonts.load('500 66px Hand').catch(()=>{}).finally(()=>{changeSide.disabled=false;});
    }
    tools.append(btns,keepHint);board.append(canvas,tools);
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
  function editSky() {
    traceSky({act,run:book.run,el,button,control,draft:book.draft,step,
      save:draft=>{book.draft=draft;remember();},
      back:()=>{book.draft=null;dateScene();}});
  }
  function mixSundae(){
    const {who,outfit}=book.run;
    const clip=ingredient(2,decode(outfit).bows);
    const heroine=cast[who].name;
    const tip=heroine+' likes '+(who==='ren'?'ube':'mango')+'. '+(clip?
      `Match your ${clip.label.toLowerCase()} on top for a special choice.`:'Pick any topping. Give your sundae a name.');
    openCounter({el,button,sheet,background:images.parlor,draft:book.draft||freshDish(),heroine,tip,
      save:draft=>{book.draft=draft;remember();},
      serve:action=>{dismiss();step(action);}});
  }
  function taste(run){
    const dish=dessertOf(run);
    const stage=el('div','tasting');
    const row=el('div','tasteActions');
    row.append(control('back-line','Remake',back,'ghost'),control('next','Share a bite',()=>step('next')));
    stage.append(el('h2','',dish.name),sundae(dish.parts),el('p','',flavors(dish.parts).join(' · ')),row);
    act.append(stage);
  }
  function decorate(){
    const {outfit,who}=book.run;
    openBooth({el,button,sheet,outfit,partner:who,draft:book.draft,
      save:frame=>{book.draft=frame;remember();},
      confirm:action=>{dismiss();step(action);}});
  }
  function proof(run){
    const stage=el('div','proofStage');
    const print=Object.assign(el('canvas'),{id:'proof',width:1080,height:1260});
    boothPrint(print,{outfit:run.outfit,partner:run.who,frame:shotOf(run),chapter:true});
    const row=el('div','proofControls');
    row.append(control('back-line','Retake',back,'ghost'),control('next','Take the print',()=>step('next')));
    stage.append(print,row);act.append(stage);
  }
  function dateScene() {
    const run=book.run;
    const person=cast[run.who];
    const beat=line(run);
    view('date',beat.background);
    if(beat.proof){proof(run);return;}
    if(beat.served){taste(run);return;}
    if(beat.trace && book.draft) { editSky();return; }
    if(beat.projection) {
      revealSky({act,run,el,control,back,step});
      return;
    }
    const toolbar=nav(invitations,'Invitations');
    toolbar.append(el('span','place',beat.place));
    const chapter=chapterOf(run);
    const model=run.who+(beat.pose+2*(chapter-1));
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
    if(beat.booth){
      box.append(control('decorate','Decorate our photo',decorate,'storyAction','camera'));
    } else if (beat.mix) {
      box.append(control('mix','Make a sundae',mixSundae,'storyAction','heart'));
    } else if (beat.trace) {
      const trace=control('trace','Trace our stars',editSky,'storyAction','sparkles');
      box.append(trace);
    } else if (beat.craft) {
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
      const ending=el('strong','',pages[chapter-1][beat.end][1]);
      ending.id='ending';
      ending.dataset.ending=beat.end;
      head.firstChild.replaceWith(ending);
      const actions=el('div','finalActions');
      actions.append(control('memories','Memories',memories,'ghost','book-heart'),control('replay','Dress again',dress));
      if (chapter<pages.length) actions.prepend(control('continue','Chapter '+roman[chapter],()=>departure(run)));
      if (chapter===pages.length) actions.prepend(control('postcard','Photo',()=>postcard(run),'storyAction','camera'));
      else {
        const camera=control('postcard','',()=>postcard(run),'','camera');
        camera.setAttribute('aria-label','Photo for two');
        head.insertBefore(camera,prev);
      }
      box.prepend(el('small','eyebrow',person.name+'  ·  Chapter '+roman[chapter-1]+' complete'));
      box.append(actions);
    } else {
      const next = control('next','Next',()=>step('next'),'');
      next.append(icon('chevron-right'));
      box.append(next);
      box.onclick = event => { if (!event.target.closest('button')) step('next'); };
      hero.onclick = () => step('next');
    }
    act.append(hero,box);
    if(beat.mix && book.draft)mixSundae();
    if(beat.booth && book.draft)decorate();
  }
  function memories(which) {
    const chapter=typeof which==='number' ? which : chapterOf(book.run);
    view('memories',['river','platform','hill','parlor','pier'][chapter-1]);
    nav(book.run && line(book.run).end ? dateScene : invitations,'Back');
    const panel = el('div','invitePanel');
    const tabs=el('div','chapTabs');
    pages.forEach((page,i)=>{
      const count=Object.keys(page).filter(id=>book.endings[id]).length;
      const label=['I · Festival','II · Coast','III · Stars','IV · Café','V · Pier'][i]+'  '+count+'/'+Object.keys(page).length;
      const tab=control(['festival-tab','coast-tab','stars-tab','cafe-tab','pier-tab'][i],label,()=>memories(i+1),'ghost');
      tab.setAttribute('aria-pressed',chapter===i+1);
      tabs.append(tab);
    });
    panel.append(el('h2','','Memories'),tabs);
    const list = el('div',chapter>1?'scraps coastScraps':'scraps');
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
        if(chapter<pages.length) actions.append(control('another','Chapter '+roman[chapter],()=>{
          dismiss();departure(run);
        },'pill primary'));
        if(chapter>1) actions.append(control('revisit',chapter===5?'Replay pier':chapter===4?'Replay café':chapter===3?'Replay night':'Replay trip',()=>{
          dismiss();departure(run.previous);
        },'pill'));
        sheet(title,printLook(decode(run.outfit),530),el('p','',line(run).text),actions);
      };
      const m=button('',show,'scrap');
      m.dataset.memory=id;
      m.append(art(who+(2*chapter-1),'',cast[who].name),el('strong','',title));
      list.append(m);
    }
    panel.append(list);
    if (chapter===1) panel.append(el('p','warning','Open a festival memory to take her on a second date.'));
    else if (chapter===2) panel.append(el('p','warning',Object.keys(book.endings).some(id=>seaEndings[id]) ?
      'Open a coast memory to continue to Chapter III.' : 'Pick a Chapter I memory, then tap Chapter II.'));
    else if (!Object.keys(book.endings).some(id=>nightEndings[id])) panel.append(el('p','warning','Open a coast memory and tap Chapter III.'));
    else if(chapter===3 || !Object.keys(book.endings).some(id=>cafeEndings[id])) panel.append(el('p','warning','Open a Stars memory and tap Chapter IV.'));
    else if(chapter===4 || !Object.keys(book.endings).some(id=>pierEndings[id])) panel.append(el('p','warning','Open a Café memory and tap Chapter V.'));
    act.append(panel);
  }
  function cover() {
    view('cover');
    const center = el('div','chapter');
    center.append(el('p','kicker','Chapter I   ·   Act I'),el('h1','','A Wish for Two'),art('crest','flourish'));
    const start = control('dress-now','Choose your outfit',dress);
    start.append(icon('chevron-right'));
    act.append(el('div','brand','Ribbon Room · v'+document.documentElement.dataset.version),center,start);
    if(Object.keys(book.endings).length) act.append(control('archive','My chapters',()=>memories(1),'ghost'));
  }
  for(let i=0;i<22;i++) {
    const light = el('b');
    light.style.cssText=`left:${(i*37+3)%99}%;top:${(i*43+19)%95}%;animation-delay:-${i*.77}s;animation-duration:${6+i%6}s`;
    root.querySelector('.motes').append(light);
  }
  document.querySelector('#title-screen').onclick=()=>book.ticket ? departure(book.ticket) : cover();

  root.addEventListener('keydown',event=>{
    if (event.repeat || book.screen!=='date') return;
    if (act.querySelector('.starDesk')) {
      if(event.key==='Escape') document.querySelector('#cancel-chart').click();
      return;
    }
    if (event.target.closest('button,input')) return;
    if (event.key==='ArrowLeft') back();
    if (['Enter',' ','ArrowRight'].includes(event.key)) {
      event.preventDefault();
      if (document.querySelector('#next')) step('next');
    }
  });
  return { dress, showPrints, open(shared) {
    if (shared || book.screen==='dress') dress();
    else if (book.screen==='departure') departure(book.ticket);
    else if (book.screen==='date') dateScene();
    else if (book.screen==='invite') invitations();
    else if (book.screen==='memories') memories();
    else cover();
  }};
}