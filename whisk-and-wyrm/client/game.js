(() => {
  'use strict';
  const g=bakery, $=id=>document.getElementById(id);
  const stage=$('stage'), panel=$('panel'), pages=$('pages');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), fx=feedback(stage,reduced);
  const text=(id,t)=>{const el=$(id);if(el.textContent!==String(t))el.textContent=t;};
  const show=(id,on)=>{$(id).hidden=!on;};
  const bar=(id,value)=>{$(id).style.transform=`scaleX(${Math.max(0,Math.min(1,value))})`;};
  const cap=str=>str[0].toUpperCase()+str.slice(1);
  const film=wishView(g,stage,panel,tile),express=railView(g,ledger);
  const den=hollowView(g,ledger,stage,reduced),sea=coveView(g,ledger,stage,reduced);
  let quiet=false;
  function setQuiet(value){
    quiet=value;stage.classList.toggle('quiet',quiet);show('wake',quiet);
    if(quiet)$('wake').focus({preventScroll:true});
  }
  function tile(el,index,cols=3,rows=2){
    if(el.classList.contains('monster')){
      el.classList.toggle('vesper',index>=12);el.classList.toggle('overseas',index>=6&&index<12);index%=6;
    }
    if(el.dataset.pose===String(index))return;
    el.dataset.pose=index;
    el.style.setProperty('--x',`${(index%cols)*100/(cols-1)}%`);
    el.style.setProperty('--y',`${Math.floor(index/cols)*100/(rows-1)}%`);
  }
  function icon(el,id,role){el.classList.toggle('dresser',role==='dresser');el.classList.toggle('crafts',role==='wood');el.classList.toggle('coder',role==='coder');tile(el,id,4,4);}
  document.querySelectorAll('[data-i]').forEach(el=>icon(el,+el.dataset.i));
  for(let i=0;i<22;i++){
    const spark=document.createElement('i');
    spark.style.cssText=`left:${i*53%98}%;top:${17+i*13%67}%;animation-delay:-${i*7%41/10}s;animation-duration:${4+i%5}s`;
    $('motes').append(spark);
  }
  const slots=shopSlots(g,()=>localStorage);
  let home=true, sound=false, speed=1, clock=0, hitUntil=0, last=Date.now(), saved=last;
  let lastView='', lastPhase='', lastStats='', hiddenAt=null;
  const roles=g.roles;
  const selected=slots.preference('selected');
  let s=slots.load(roles.includes(selected)?selected:'baker');
  speed=slots.preference('speed')==='2'?2:1;
  sound=slots.preference('sound')==='true';fx.setSound(sound);
  function save(){
    saved=Date.now();
    if(slots.save(s))return true;
    if(film.playing())film.stop();
    setQuiet(false);home=true;fx.reset();s=slots.load(s.role);lastView='';hiddenAt=null;
    if(panel.open)panel.close();stage.classList.remove('paused');
    render();text('tip',slots.warning(s)||'A newer shift was loaded from another tab.');return false;
  }
  function homeView(){
    const role=g.craft(s),started=s.baked||s.progress;
    for(const button of document.querySelectorAll('[data-cmd=choose]')){
      button.setAttribute('aria-pressed',String(button.dataset.arg===s.role));
    }
    $('play').querySelector('span').textContent=started?'Resume':'Play';
    tile($('commons').firstElementChild,Math.max(0,g.target(s)));
    const tip=started?`${role.name} · Lv ${g.rank(s.xp).level} · Stage ${s.level}`:'Choose a shop · Your shift runs itself';
    text('tip',slots.warning(s)||tip);
  }
  function milestone(scene,b){
    const c=g.craft(s),won=scene==='won',lost=scene==='lost';
    const title=won?`${b.name} defeated!`:lost?'Regrouping…':`${b.name} arrives!`;
    const copy=won?(s.stamps[b.id]===1?`${g.allies[b.id][0]} unlocked · ${g.allies[s.ally][0]} equipped`:`${g.total(s.bag)} goods delivered to ${g.port(s).name}.`):
      lost?'Stock restored. Rally strengthens your next try.':`${c.goods[b.weak].name} deals double damage.`;
    const onward=g.port({route:g.next(s)});
    const ship=won&&onward!==g.port(s)?`<b class="crossing">${ledger.sprite('souvenir',0)} Next stop: ${onward.name}</b>`:'';
    const symbol=won?ledger.sprite('monster',b.id):lost?ledger.sprite('prop',2):ledger.icon(b.weak+8,s.role);
    $('milestone').innerHTML=`${symbol}<div><small>${won?'Victory · +50 XP · +40 gear XP':lost?'Rally · retry':'Night raid · stage '+s.level}</small><h2>${title}</h2><p>${copy}</p>${ship}</div>
      <div class="count"><small>${won?'Next day':lost?'Retry':'Auto start'}</small><b id="wait"></b></div>`;
  }
  function ticket(w,b){
    const {job}=w,v=job.visit,c=g.craft(s), clerk=g.residents[v.guest];
    const rider=g.rail.rider(s),location=rider?g.rail.lines[rider.line]:null;
    stage.dataset.line=location?.key||'';
    const speech=$('speech');speech.disabled=!rider;
    show('visitor',!rider);show('passenger',!!rider);
    if(rider)tile($('passenger'),rider.id,4,4);
    text('order-label',`Order ${job.slot+1}/9 · ${location?.name||v.title}`);
    text('recipe',`${job.name} ×${g.countFor(s,job)}`);
    text('pay',`+${v.xp+(g.built(s,1)?2:0)} XP`);text('training',`+${v.tools+(s.ally===8?3:0)} tool XP`);
    text('guest-name',rider?`${rider.name} · Album ›`:clerk.name);
    text('dialogue',rider?rider.hello:job.slot===8?`${b.name} is at the gate!`:s.friends[v.guest]===3?clerk.greeting:v.line);
    tile($('visitor'),v.guest);tile($('desk'),s.role==='dresser'?1:0);
    icon($('product'),job.id+8,s.role);
    $('needs').innerHTML=Object.keys(job.needs).map(k=>`<div class="need" id="need-${k}">
      ${ledger.icon(c.supplies.indexOf(k),s.role)}<span>${cap(k)}</span><b id="qty-${k}"></b></div>`).join('');
    $('line').innerHTML=job.slot===5?ledger.sprite('neighbor',5)+ledger.sprite('neighbor',3):'';
    tile($('omen').firstElementChild,b.id);
    stage.dataset.event=['post','flower','library','sneak','smith','rush','fair','patrol','alarm'][job.slot];
    for(const el of [$('guest'),$('speech'),$('line'),$('omen')]){
      el.classList.remove('enter');void el.offsetWidth;el.classList.add('enter');
    }
  }
  function drawScene(scene){
    fx.reset(!home);lastPhase='';lastStats='';
    const arena=!['home','work'].includes(scene), raid=scene==='fight', win=scene==='won';
    stage.dataset.flair=s.star.flair;stage.dataset.line='';
    stage.dataset.scene=scene;stage.dataset.role=s.role;stage.classList.toggle('arena',arena);
    show('lobby',home);show('shift',!home);
    stage.dataset.port=home?'title':g.port(s).key;
    if(home){setQuiet(false);stage.dataset.time='Morning';homeView();return;}
    const partner=g.partner(s);
    const friend=$('helper').firstElementChild;
    friend.className='actor '+(partner?g.craft({role:partner}).name.toLowerCase():'');
    show('helper',!!partner&&(raid||(!arena&&s.level%10===6)));
    show('drone',false);icon($('drone'),12,'coder');
    show('pet',s.star.flair==='pup'&&!arena);
    const level=win?s.level-1:s.level,day=g.chapter(level)+1,b=g.boss(s),w=arena?null:g.work(s);
    const time=arena?'Night':w.job.visit.time;
    stage.dataset.time=time;stage.dataset.road=day%2?'street':'hill';
    stage.dataset.event='';stage.dataset.phase='';
    $('maker').className='actor '+g.craft(s).name.toLowerCase();
    $('face').className=$('maker').className;tile($('face'),0);
    tile($('forecast'),b.id);tile($('monster'),b.id);tile($('echo').firstElementChild,b.id);
    show('ally',s.ally>=0);if(s.ally>=0)tile($('ally').firstElementChild,s.ally);
    text('day',`Day ${day} · ${time}`);
    $('steps').innerHTML=Array.from({length:9},(_,i)=>`<i class="${i<(level-1)%10?'lit':''}"></i>`).join('');
    show('mail',!arena);
    text('location',g.port(s).name);
    text('seals',`${g.mail[s.mail][0]} · ${g.seals(s)}/3`);
    show('task',!arena);show('speech',!arena);show('health',raid);show('combat',raid);
    show('milestone',arena&&!raid);show('warning',false);show('shield',false);show('echo',false);
    if(!arena)ticket(w,b);
    else if(!raid)milestone(scene,b);
    else{
      text('fighter',g.craft(s).name);text('foe-name',b.name);text('skill',g.craft(s).burst);
    }
    text('live',`Day ${day}. ${arena?scene+' · '+b.name:w.job.visit.title+' · '+w.job.name}`);
  }
  function stats(){
    const newStats=[speed,s.xp,s.ally,s.perk].join('/');
    text('bag-count',g.total(s.bag));
    if(lastStats===newStats)return;lastStats=newStats;
    const r=g.rank(s.xp);
    text('player',`${g.craft(s).name} · Lv ${r.level}`);text('xp-text',`${r.current} / ${r.need} XP`);
    bar('xp',r.current/r.need);
    for(const el of document.querySelectorAll('.speed')){
      el.innerHTML=`<b>${speed}×</b><small>Speed</small>`;el.setAttribute('aria-label',`Shift speed ${speed}×`);
    }
  }
  function drawWork(cycle){
    const w=g.work(s),f=s.progress/w.length, c=g.craft(s);
    const step=w.index;
    const station=['shelf','mix','oven','pack'][step];
    if(stage.dataset.station!==station)stage.dataset.station=station;
    tile($('maker'),step===3?3:step===0||reduced.matches?0:[0,1,2,1][cycle%4]);
    const sample=step===0?c.supplies.indexOf(w.supply[Math.min(w.supply.length-1,Math.floor(s.progress/450))]):
      step===1?(s.role==='baker'?0:1):w.job.id+8;
    icon($('sample'),sample,s.role);
    text('phase',w.phase);bar('fill',f);
    text('seconds',`${Math.ceil((w.length-s.progress)/(1000*speed*g.bonuses(s).speed))}s`);
    for(const [k,n] of Object.entries(w.job.needs)){
      text('qty-'+k,`${s.pantry[k]}/${n}`);$('need-'+k).classList.toggle('done',s.pantry[k]>=n);
    }
    if(step===3)text('dialogue',stage.dataset.line?'Postcard for you!':w.job.slot===8?'Run!':w.job.slot===3?'Fair and square!':'Thank you, '+c.name+'!');
  }
  function drawFight(){
    const f=s.fight, b=g.boss(s), hp=g.bonuses(s).health, c=g.craft(s);
    if(s.star.active)tile($('monster'),11+f.phase);
    show('drone',f.drone>0);
    if(g.partner(s))tile($('helper').firstElementChild,f.helper?3:0);
    const phase=f.echo?'echo':String(f.phase);
    if(lastPhase!==phase){
      lastPhase=stage.dataset.phase=phase;
      text('aim',f.echo?'Target · Echo':f.phase===3?'Final rush':f.phase===2?'Phase II':'Auto battle');
    }
    tile($('maker'),clock<hitUntil?5:4);
    show('echo',!!f.echo);$('echo').lastElementChild.textContent=f.echo+' HP';
    text('hero-hp',`${f.hearts}/${hp}`);text('foe-hp',`${f.hp}/${f.max}`);
    bar('life',f.hearts/hp);bar('foe-life',f.hp/f.max);
    const id=g.nextAmmo(s);icon($('current-ammo'),8+Math.max(0,id),s.role);
    text('shot-name',id<0?'Restocking':`${c.goods[id].name} ×${s.bag[id]}`);
    text('charge',s.star.active?`Lanterns ${f.glow}/3`:f.drone?`Drone ×${f.drone}`:f.shield?'Shield up':f.charge===3?'Burst ready':`${f.charge}/3 throws`);
    bar('charge-fill',f.charge/3);
    show('warning',f.attack<=1400||f.echo>0);
    text('warning',f.attack<=1400?`${f.phase===3?b.ultimate:b.move} · ${Math.ceil(f.attack/(100*speed))/10}s`:'Echo intercepting!');
    show('shield',!!f.shield);
  }
  function render(){
    const scene=home?'home':s.mode, view=[scene,s.role,s.level].join('/');
    if(!film.playing()&&(view!==lastView||scene==='won'&&s.star.active))film.show(s,home);
    if(lastView!==view){lastView=view;drawScene(scene);}
    den.draw(s,home);sea.draw(s,home,clock);
    const cycle=Math.floor(clock/265);
    if(home){
      for(const role of roles)tile($(role+'-art'),!reduced.matches&&s.role===role?[0,1,2,1,0,0,3,3,3,3,0,0][cycle%12]:0);
      return;
    }
    stats();
    if(scene==='work')drawWork(cycle);
    else if(scene==='fight')drawFight();
    else {tile($('maker'),scene==='won'?3:4);text('wait',Math.ceil(s.wait/(1000*speed))+'s');}
  }
  function openPanel(title,html,back=true){
    const active=document.activeElement, same=panel.open&&$('panel-title').textContent===title;
    const top=same?pages.scrollTop:0;
    const id=active?.dataset.cmd, arg=active?.dataset.arg;
    stage.classList.add('paused');text('panel-title',title);
    if(pages.contains(active))$('close').focus({preventScroll:true});
    pages.innerHTML=html+(back?ledger.button('close',home?'Back':'Resume','chunk primary'):'');
    if(!panel.open)panel.showModal();
    const focus=same&&[...pages.querySelectorAll('button')].find(b=>b.dataset.cmd===id&&b.dataset.arg===arg&&!b.disabled);
    (focus||$('close')).focus({preventScroll:true});pages.scrollTop=top;
  }
  function closePanel(){
    panel.close();stage.classList.remove('paused');last=Date.now();
  }
  function commonsBoard(index){openPanel('Village',ledger.commonsBoard(s,index));}
  function album(id){
    const r=g.rail;
    const selected=id??r.rider(s)?.id??(s.rail.seat>=0?s.rail.seat:r.next(s,s.rail.aurora?3:0));
    openPanel('Cloudrail',express.album(s,selected));
    express.print(s,selected);
  }
  let picked=0,section='nest';
  function hollow(tab='nest',id=picked){
    const switching=tab!==section;
    picked=id;section=tab;
    openPanel('Wyrmling Hollow',den.page(s,tab,id,home));
    if(switching)pages.scrollTop=0;
  }
  let tabSea='guide',specimen=0,floorSlot=0;
  function logSea(tab=tabSea,id=specimen){
    const reset=tab!==tabSea;
    tabSea=tab;specimen=id;
    openPanel('Tideglass Cove',sea.page(s,home,tab,id,floorSlot));
    if(reset)pages.scrollTop=0;
  }
  function dive(on){
    if(panel.open)closePanel();
    if(on){home=false;last=Date.now();setQuiet(false);den.toggle(false);}
    sea.toggle(on);
    if(!on)$('controls').querySelector('[data-cmd=menu]').focus({preventScroll:true});
  }
  function watch(on){
    if(panel.open)closePanel();
    if(on){home=false;last=Date.now();setQuiet(false);}
    if(on)sea.toggle(false);
    den.toggle(on);
    if(!on)$('controls').querySelector('[data-cmd=menu]').focus({preventScroll:true});
  }
  function menu(){openPanel('Menu',ledger.menu(s,home,speed,sound,slots.warning(s)));}
  function journal(tab,idx){openPanel('Journal',ledger.journal(s,tab,idx));}
  function inventory(tab){openPanel('Inventory',ledger.inventory(s,tab));}
  function command(cmd,arg){
    if(!home&&!panel.open&&!document.hidden&&!settle(Date.now()))return;
    if(cmd!=='choose'&&!save())return;
    if(film.playing()){
      if(cmd==='return'||cmd==='close'){
        film.stop();openPanel('Wishlight Festival',ledger.festival(s));render();
      }
      return;
    }
    fx.tone(395);
    switch(cmd){
      case 'choose':
        if(home&&roles.includes(arg)){s=slots.load(arg);slots.setting('selected',arg);lastView='';}
        break;
      case 'play':home=false;last=Date.now();break;
      case 'home':home=true;closePanel();break;
      case 'menu':menu();break;
      case 'quiet':if(!home){if(panel.open)closePanel();setQuiet(!quiet);}break;
      case 'nest':hollow('nest',den.pick(s));break;
      case 'hollow':hollow(arg);break;
      case 'egg':hollow('nest',Number(arg));break;
      case 'record':hollow('prizes',Number(arg));break;
      case 'warm':if(g.nest.train(s,s.nest.priority===picked?-1:picked))hollow();break;
      case 'pilot':case 'track':case 'move':case 'trail':{
        const value=cmd==='pilot'&&section==='nest'&&s.nest.pilot===picked?-1:Number(arg);
        if(g.nest.plan(s,cmd,value))hollow(section);break;
      }
      case 'nickname':
        if(g.nest.form(s,picked)){
          openPanel('Rename',den.editor(s,picked),false);
          $('pet-name').focus();$('pet-name').select();
        }break;
      case 'rename':{
        if(g.nest.rename(s,picked,$('pet-name').value))hollow();
        else {text('name-error','Use up to 12 letters A–Z, numbers, spaces or hyphens.');$('pet-name').focus();}
        break;
      }
      case 'cove':logSea('guide',s.tide.recent[0]??0);break;
      case 'coveTab':logSea(arg);break;
      case 'dive':dive(true);break;
      case 'ashore':dive(false);break;
      case 'glass':sea.quiet();break;
      case 'photo':{
        openPanel('Reef photo',sea.photo(s));
        const link=$('save-reef');if(link)link.href=$('reef-photo').src;
        break;
      }
      case 'species':logSea('guide',Number(arg));break;
      case 'zone':logSea('guide',6*Number(arg));break;
      case 'diver':if(g.tide.choose(s,'route',Number(arg)))logSea();break;
      case 'favourite':if(g.tide.pin(s,specimen))logSea();break;
      case 'guardian':if(g.tide.choose(s,'guard',Number(arg)))logSea();break;
      case 'water':if(g.tide.choose(s,'water',Number(arg)))logSea();break;
      case 'floor':floorSlot=Number(arg);logSea();break;
      case 'place':if(g.tide.arrange(s,floorSlot,Number(arg)))logSea();break;
      case 'emptySpot':if(g.tide.arrange(s,floorSlot,-1))logSea();break;
      case 'resetBed':g.tide.restoreBed(s);logSea();break;
      case 'watch':watch(true);break;
      case 'backshop':watch(false);break;
      case 'rail':album();break;
      case 'route':album(g.rail.next(s,Number(arg)));break;
      case 'pass':album(Number(arg));break;
      case 'seat':{
        const id=Number(arg);
        if(g.rail.reserve(s,s.rail.seat===id?-1:id))album(id);
        break;
      }
      case 'conduct':if(g.rail.conduct(s,Number(arg)))album(Number(arg));break;
      case 'crew':openPanel('Crew',ledger.crew(s));break;
      case 'invite':if(g.invite(s,arg)){lastView='';openPanel('Crew',ledger.crew(s));}break;
      case 'festival':openPanel('Wishlight Festival',ledger.festival(s));break;
      case 'decorate':if(g.decorate(s,arg)){lastView='';openPanel('Wishlight Festival',ledger.festival(s));}break;
      case 'replay':if(s.star.clears)film.replay();break;
      case 'close':closePanel();break;
      case 'guide':openPanel('Field guide',ledger.guide(s),false);break;
      case 'speed':speed=3-speed;slots.setting('speed',String(speed));if(panel.open)menu();break;
      case 'sound':sound=!sound;fx.setSound(sound);fx.tone(660);slots.setting('sound',String(sound));menu();break;
      case 'fullscreen':{
        const promise=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
        promise.catch(()=>openPanel('Display','<p>Fullscreen unavailable here.</p>'));break;
      }
      case 'journal':journal(arg||'gear');break;
      case 'commons':commonsBoard();break;
      case 'history':openPanel('Shift log',ledger.history(s));break;
      case 'regulars':openPanel('Neighbors',ledger.village(s)+ledger.button('commons','Back to village'));break;
      case 'lot':commonsBoard(Number(arg));break;
      case 'focus':if(g.focus(s,Number(arg)))commonsBoard();break;
      case 'pin':journal('atlas',Number(arg));break;
      case 'book':if(g.book(s,Number(arg)))journal('atlas',s.booking<0?undefined:s.booking);break;
      case 'mailbox':openPanel('Courier',ledger.mailbox(s));break;
      case 'mail':if(g.chooseMail(s,arg)){
        text('seals',`${g.mail[s.mail][0]} · ${g.seals(s)}/3`);
        openPanel('Courier',ledger.mailbox(s));
      }break;
      case 'inventory':inventory(arg||'stock');break;
      case 'equip':{
        const n=Number(arg);
        if(Number.isInteger(n)&&n>=-1&&n<s.bag.length)s.preferred=n;
        inventory();break;
      }
      case 'perk':if(s.wins&&Object.hasOwn(ledger.perks,arg)){
        s.perk=arg;lastView='';journal('gear');
      }break;
      case 'ally':if(g.befriend(s,Number(arg))){lastView='';journal('allies');}break;
      case 'reset':openPanel('Start over?',`<p>Erase ${g.craft(s).name}’s orders, XP, buildings, postcards, wyrms, aquarium and allies? Your other shops stay safe.</p>`+
        ledger.button('menu','Keep my save','chunk primary')+ledger.button('erase','Erase this shop','danger'),false);break;
      case 'erase':s=g.fresh(s.role);home=true;lastView='';closePanel();break;
    }
    save();render();
  }
  panel.addEventListener('submit',event=>{
    if(event.target.id!=='pet-form')return;
    event.preventDefault();command('rename');
  });
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-cmd]');
    if(button&&!button.disabled&&(!panel.open||panel.contains(button)))command(button.dataset.cmd,button.dataset.arg);
  });
  panel.addEventListener('cancel',e=>{e.preventDefault();command('close');});
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||panel.open)return;
    if(stage.classList.contains('parading'))return;
    if(e.key.toLowerCase()==='c'){e.preventDefault();command('cove');return;}
    if(e.key.toLowerCase()==='t'&&!home){e.preventDefault();command(sea.active()?'ashore':'dive');return;}
    if(e.key.toLowerCase()==='n'){e.preventDefault();command('nest');return;}
    if(e.key.toLowerCase()==='w'&&!home){e.preventDefault();command(den.watching()?'backshop':'watch');return;}
    if(sea.active()){
      if(e.key==='Escape'){e.preventDefault();command('ashore');}
      if(e.key.toLowerCase()==='q'){e.preventDefault();command('glass');}
      return;
    }
    if(den.watching()){
      if(e.key==='Escape'){e.preventDefault();command('backshop');}
      return;
    }
    if(e.key.toLowerCase()==='q'&&!home){e.preventDefault();command('quiet');return;}
    if(e.key==='Escape'){e.preventDefault();command('menu');}
    if(e.key.toLowerCase()==='r')command('rail');
    if(e.key.toLowerCase()==='i')command('inventory');
    if(e.key.toLowerCase()==='j')command('journal');
    if(e.key===' '&&e.target===document.body){e.preventDefault();command(home?'play':'menu');}
  });
  document.addEventListener('fullscreenchange',()=>{if(panel.open&&$('panel-title').textContent==='Menu')menu();});
  function advance(dt,quiet){
    const before=g.rank(s.xp).level,oldMode=s.mode;
    const passenger=!quiet&&stage.dataset.line?g.rail.rider(s):null;
    const training=!quiet?g.nest.focus(s):-1;
    const previous=training<0?-1:g.nest.form(s,training),runs=s.nest.runs;
    const e=g.advance(s,dt,speed);
    if(e?.type==='throw'||e?.type==='burst')hitUntil=clock+310;
    if(s.mode!==oldMode||e?.type==='bake'||runs!==s.nest.runs||Date.now()-saved>=1500){if(!save())return false;}
    render();
    if(den.watching()||sea.active())return true;
    if(e&&!quiet){
      fx.effect(s,e,before);
      if(e.type==='bake'&&passenger){
        const n=s.rail.rides[passenger.id];
        fx.note(`${passenger.name} · ${n===1?'New postcard!':n===3?'Gold card!':`Ride ${n}`}`,1800);
      }
      if(e.type==='bake'&&g.tide.left(s)===3){
        const id=s.tide.recent[0],who=g.tide.creatures[id];
        if(s.tide.seen[id]===1)fx.note(`${who.name} · ${who.giant?'Guardian joined!':'New in Tideglass'}`,1850);
        if(s.tide.seen[id]===3)fx.note(`${who.name} · Pearl glow!`,1600);
      }
      if(e.guardian>=0){
        const who=g.tide.creatures[e.guardian];sea.call(who.id);
        fx.note(`${who.name} · ${g.tide.gifts[who.zone]}`,1480);
      }
      if(e.whistle){
        const p=e.whistle;
        fx.whistle(express.piece(p.id),`${g.rail.riders[p.id].name} · ${express.skill(p)}`);
      }
    }
    if(training>=0&&g.nest.form(s,training)!==previous){
      fx.note(`${g.nest.label(s,training)} ${previous?'grew wings!':'hatched!'} · Open Nest`,2250);
    }
    return true;
  }
  // Flush the visible tail using the OLD speed before a command, pause or hide.
  function settle(now){
    const dt=Math.max(0,now-last);last=now;
    if(home||panel.open||!dt)return true;
    clock+=dt;
    return advance(dt,true);
  }
  // Only this running page owns time. Never write an offline timestamp to a save.
  document.addEventListener('visibilitychange',()=>{
    const now=Date.now();
    if(document.hidden){
      if(hiddenAt===null){settle(now);hiddenAt=!home&&!panel.open?now:null;}
      save();fx.reset();
    }else if(hiddenAt!==null&&!home&&!panel.open){
      const baked=s.baked,wins=s.wins,dt=now-hiddenAt;hiddenAt=null;
      if(!save()){last=now;return;}
      advance(dt,true);save();
      if(dt>4000)fx.note(`${dt>g.MAX_GAP?'8h limit':'While away'} · ${s.baked-baked} orders · ${s.wins-wins} raids`,3200,true);
    }
    last=now;
  });
  window.addEventListener('pagehide',()=>{if(hiddenAt===null&&!document.hidden)settle(Date.now());hiddenAt=null;save();});
  window.addEventListener('pageshow',()=>{last=Date.now();});
  function tick(){
    const now=Date.now(),dt=now-last;
    if(film.playing()&&!document.hidden)film.animate(now);
    if(document.hidden||panel.open||dt<0)last=now;
    else if(dt>=(home?110:40)){
      last=now;clock+=dt;
      if(home){if(!reduced.matches)render();}
      else advance(dt,dt>500);
    }
    requestAnimationFrame(tick);
  }
  render();requestAnimationFrame(tick);
})();