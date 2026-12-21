(() => {
  const g=bakery;
  const byId=id=>document.getElementById(id);
  const stage=byId('stage'),panel=byId('panel'),pages=byId('pages'),hero=byId('pippa');
  const key='whisk-and-wyrm:v1';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const names=['Flour','Butter','Egg','Honey','Berries','Chocolate'];
  const perks={speed:['Hot oven','40% faster'],batch:['Big batch','+1 per bake'],power:['Spiced sugar','+3 damage']};
  let s=g.fresh(), store=true, speed=1, sound=false;
  try {
    s=g.restore(localStorage.getItem(key));
    speed=localStorage.getItem(key+':speed')==='2'?2:1;
    sound=localStorage.getItem(key+':sound')==='true';
  } catch { store=false; }
  let home=true, last=performance.now(), clock=0, saved=0, hitUntil=0, lastScene='', lastLevel=0;
  let outcomeAt=0,noticeTimer=0,audio;
  const text=(id,t)=>{const el=byId(id);if(el.textContent!==String(t))el.textContent=t;};
  const show=(id,on)=>{byId(id).hidden=!on;};
  const bar=(id,f)=>{byId(id).style.transform=`scaleX(${Math.max(0,Math.min(1,f))})`;};
  function save(){
    try {
      localStorage.setItem(key,JSON.stringify(s));
      localStorage.setItem(key+':speed',String(speed));localStorage.setItem(key+':sound',String(sound));
    }catch{store=false;}
    saved=clock;
  }
  function tone(freq,delay=0,duration=.12){
    if(!sound||!window.AudioContext)return;
    try{
      audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
      const a=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+delay;
      a.type='triangle';a.frequency.value=freq;v.gain.setValueAtTime(.065,t);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
      a.connect(v).connect(audio.destination);a.start(t);a.stop(t+duration);
    }catch{sound=false;}
  }
  function iconAt(el,n){
    el.style.setProperty('--x',`${(n%4)/3*100}%`);el.style.setProperty('--y',`${Math.floor(n/4)/3*100}%`);
  }
  function icon(n){return `<i aria-hidden="true" class="icon" style="--x:${(n%4)/3*100}%;--y:${Math.floor(n/4)/3*100}%"></i>`;}
  function frame(el,n){
    if(el.dataset.pose===String(n))return;
    el.dataset.pose=n;el.style.backgroundPosition=`${(n%3)*50}% ${Math.floor(n/3)*100}%`;
  }
  document.querySelectorAll('[data-i]').forEach(el=>iconAt(el,Number(el.dataset.i)));
  for(let i=0;i<28;i++){
    const spark=document.createElement('i');spark.style.cssText=`left:${(i*53)%98}%;top:${25+(i*13)%59}%;animation-delay:-${(i*7)%41/10}s;animation-duration:${4+i%5}s`;
    byId('motes').append(spark);
  }
  function notice(message){
    text('notice',message);show('notice',true);clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>show('notice',false),1350);
  }
  function puff(str,x,y){
    const el=document.createElement('b');el.className='pop';el.style.left=x+'%';el.style.top=y+'%';el.textContent=str;
    byId('effects').append(el);setTimeout(()=>el.remove(),930);
  }
  function fly(n,style){
    const item=document.createElement('i');item.className='icon '+style;iconAt(item,n);byId('effects').append(item);
    setTimeout(()=>item.remove(),style==='collect'?580:390);
  }
  function hit(id){
    const el=byId(id);el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),270);
  }
  function effect(e){
    if(!e)return;
    if(e.type==='gather'){fly(g.staples.indexOf(e.id),'collect');tone(570);}
    if(e.type==='bake'){
      notice(`+${e.count} ${g.recipes[e.id].name}  ·  Level ${s.level}`);tone(659);tone(988,.11);tone(1318,.23);
    }
    if(e.type==='burst'||e.type==='throw'){
      hitUntil=clock+350;const special=e.type==='burst';
      fly(8+e.id,special?'bolt big':'bolt');tone(special?950:440);
      const level=s.level;
      setTimeout(()=>{
        if(home||s.level!==level)return;
        hit('foe');puff(`${special?'Burst! ':e.weak?'Weak! ':''}−${e.damage}`,72,43);tone(205);
      },330);
    }
    if(e.type==='hit'){
      hit('hero');puff(e.blocked?'Blocked!':'−25',24,41);tone(e.blocked?670:130);
    }
    if(s.mode==='lost'||s.mode==='won'){
      outcomeAt=clock+660;
      if(s.mode==='won'){tone(660,.4);tone(830,.53);tone(990,.66);}
    }
    save();
  }
  function action(cmd,label,cls='plain',arg=''){
    return `<button class="${cls}" data-cmd="${cmd}" data-arg="${arg}">${label}</button>`;
  }
  function milestone(scene,b){
    const box=byId('milestone');
    if(scene==='won'){
      box.innerHTML=`<div><small>Level ${s.level-1} cleared</small><h2>${b.name} defeated!</h2><p>Choose a perk to start level ${s.level}.</p></div><div class="perks">${Object.entries(perks).map(([k,[name,desc]])=>action('perk',`<b>${name}</b><small>${desc}</small>`,'chunk',k)).join('')}</div>`;
    } else {
      const retry=scene==='lost';
      box.innerHTML=`${icon(8+b.weak)}<div class="copy"><small>${retry?'Tray restored':'Boss • Level '+s.level} · ${g.total(s.bag)}/12 pastries ready</small><h2>${retry?'Try again?':b.name}</h2><p>${g.recipes[b.weak].name} ×${s.bag[b.weak]} · Double damage. ${retry?'Burst to block hits.':''}</p></div>${action('fight',retry?'Retry':'Fight','chunk primary')}`;
    }
  }
  function updateHUD(scene,b){
    const arena=['gate','fight','lost','won'].includes(scene);
    stage.dataset.scene=scene;stage.classList.toggle('arena',arena);
    show('home-nav',home);show('active-nav',!home);
    show('task',scene==='work');show('health',scene==='fight');show('combat',scene==='fight');
    show('milestone',arena&&scene!=='fight');show('warning',false);show('shield',false);
    if(scene!=='work')show('notice',false);
    text('level',`Level ${s.level}`);
    byId('steps').innerHTML=Array.from({length:10},(_,i)=>`<i class="${i<(s.level-1)%10?'lit':''}"></i>`).join('');
    byId('play').querySelector('span').textContent=s.baked||s.progress?'Resume':'Play';
    if(arena){
      frame(byId('monster'),b.id);text('foe-name',b.name);
      if(scene!=='fight')milestone(scene,b);
    }
    if(scene==='work'){
      const job=g.order(s.level);
      iconAt(byId('product'),job.id+8);
      text('order-label',`Bake ×${job.count+Number(s.perk==='batch')} · Boss at ${(g.chapter(s.level)+1)*10}`);
      text('recipe',job.name);
      byId('needs').innerHTML=Object.keys(job.needs).map(k=>{
        const i=g.staples.indexOf(k);return `<div class="need" id="need-${k}">${icon(i)}<span>${names[i]}</span><b id="qty-${k}"></b></div>`;
      }).join('');
    }
    text('live',home?'Home':scene==='work'?`Level ${s.level}. Bake ${g.order(s.level).name}`:`${scene}. ${b.name}`);
    lastScene=scene;lastLevel=s.level;
  }
  function render(){
    const scene=home?'home':outcomeAt>clock?'fight':s.mode;
    const b=g.boss(s.mode==='won'?s.level-1:s.level);
    if(scene!==lastScene||lastLevel!==s.level)updateHUD(scene,b);
    text('bag-count',g.total(s.bag));
    let station='center',pose=0;
    const cycle=Math.floor(clock/255);
    if(home){
      pose=[0,1,2,1,0,1,2,1,0,1,2,1,0,1,2,2,3,3,3,3][cycle%20];
    } else if(scene==='work'){
      const w=g.work(s),f=s.progress/w.length;
      station=['shelf','center','oven','center'][w.index];
      pose=w.index===3?3:w.index===2?(w.within>w.duration*.66?3:0):[0,1,2,1][cycle%4];
      text('phase',w.phase);text('pct',Math.floor(f*100)+'%');bar('fill',f);
      for(const [k,n] of Object.entries(w.job.needs)){
        text('qty-'+k,`${s.pantry[k]}/${n}`);byId('need-'+k).classList.toggle('done',s.pantry[k]>=n);
      }
      text('help-count',s.help>=3?'+1 earned':`${s.help}/3 • +1 pastry`);
      byId('assist').disabled=s.boost>0||s.help>=3;
    } else if(scene==='fight'){
      const f=s.fight;
      pose=clock<hitUntil?5:4;
      text('hero-hp',`${f.hearts}/100`);text('foe-hp',`${f.hp}/${b.hp}`);
      bar('life',f.hearts/100);bar('foe-life',f.hp/b.hp);
      const id=g.nextAmmo(s);iconAt(byId('current-ammo'),8+Math.max(0,id));
      text('shot-name',id>=0?`${g.recipes[id].name} ×${s.bag[id]}`:'Empty');
      text('auto',s.auto?'Auto: ON':'Auto: OFF');byId('auto').setAttribute('aria-pressed',String(s.auto));
      byId('special').disabled=f.charge<3||s.mode!=='fight';
      text('charge',f.charge===3?'4× + shield':`${f.charge}/3 throws`);
      show('warning',f.attack<1120&&s.mode==='fight');text('warning',`${b.move}  ${Math.max(.1,f.attack/1000).toFixed(1)}s`);
      show('shield',!!f.shield&&s.mode==='fight');
    } else pose=scene==='won'?3:4;
    if(stage.dataset.station!==station)stage.dataset.station=station;
    frame(hero,reduced.matches && (scene==='home'||scene==='work')?0:pose);
  }
  function openPanel(title,html){
    save();stage.classList.add('paused');text('panel-title',title);pages.innerHTML=html;
    if(!panel.open)panel.showModal();panel.scrollTop=0;
  }
  function closePanel(){
    if(panel.open)panel.close();stage.classList.remove('paused');last=performance.now();save();render();
  }
  function menu(){
    const row=(title,cmd,label)=>`<div class="line"><b>${title}</b>${action(cmd,label)}</div>`;
    const fs=document.fullscreenEnabled?row('Display','fullscreen',document.fullscreenElement?'Exit fullscreen':'Fullscreen'):'';
    openPanel('Menu',`<div class="line">${icon(9)}<div class="name">Pippa · Baker <small>${s.baked} orders · ${s.wins} bosses</small></div>${s.perk?perks[s.perk][0]:''}</div>
      ${action('guide','How to play','chunk')}
      ${row('Kitchen speed','speed',speed+'×')}${row('Auto burst','auto',s.auto?'On':'Off')}${row('Sound effects','sound',sound?'On':'Off')}${fs}
      <div class="tabs">${!home?action('home','Home','chunk'):''}${action('close',home?'Back':'Resume','chunk primary')}</div>
      <p class="sub">${store?'Progress saves in this browser.':'Storage unavailable. This session only.'} ${home?'':'Your shift is paused.'}</p>
      ${s.baked||s.progress?action('reset','Start over','danger'):''}`);
  }
  function guide(){
    openPanel('Baker’s notes',`<p><b>1. Bake.</b> Pippa collects every ingredient on the ticket, then mixes, bakes and packs it. Help with Whisk three times in one order for an extra pastry.</p>
      <p><b>2. Pack.</b> Nine orders fill your inventory. Every tenth level is a battle. Choose a pastry in Inventory or use smart selection to exploit a weakness.</p>
      <p><b>3. Fight.</b> Pippa throws automatically. Every three throws, Whisk burst deals 4× damage and blocks the next attack. Leave Auto on or time the burst yourself. Lost? Your starting tray comes back.</p>
      <p><b>4. Level up.</b> Choose a perk after each win. Each new perk replaces the last. Home, menus and hidden tabs pause your shift.</p>
      ${action('menu','Back to menu','chunk')}`);
  }
  function inventory(tab='pastries'){
    const ingredients=tab==='pantry';
    const tabs=`<div class="tabs">${action('inventory','Pastries','plain','pastries')}${action('inventory','Ingredients','plain','pantry')}</div>`;
    const job=g.order(s.level);
    const items=ingredients?g.staples.map((k,i)=>`<div class="card">${icon(i)}<span>${names[i]}<small>${job?.needs[k]?`Need ${job.needs[k]}`:'Not needed'}</small></span><strong>${s.pantry[k]}</strong></div>`):
      g.recipes.map(r=>`<button class="card" data-cmd="equip" data-arg="${r.id}" aria-pressed="${r.id===s.preferred}" ${s.bag[r.id]?'':'disabled'}>${icon(r.id+8)}<span>${r.name}<small>${r.power+(s.perk==='power'?3:0)} damage</small></span><strong>×${s.bag[r.id]}</strong></button>`);
    const hint=ingredients?'Ingredients are collected and spent on each order.':s.baked?'Tap a pastry to throw it first. Smart selection picks a weakness, then the strongest pastry.':'No pastries yet. Press Play to bake your first order.';
    openPanel('Inventory',`${tabs}<p>${hint}</p><div class="cards">${items.join('')}</div>${ingredients?'':action('equip',s.preferred<0?'Smart selection ✓':'Use smart selection','plain','-1')}${action('close',home?'Back':'Resume','chunk primary')}`);
    pages.querySelectorAll('.tabs button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.arg===tab)));
  }
  function start(){
    home=false;last=performance.now();outcomeAt=0;render();save();
  }
  function command(cmd,arg){
    tone(440);
    switch(cmd){
      case 'play':start();break;
      case 'home':home=true;outcomeAt=0;byId('effects').replaceChildren();closePanel();break;
      case 'close':closePanel();break;
      case 'menu':menu();break;
      case 'guide':guide();break;
      case 'speed':speed=speed===1?2:1;menu();break;
      case 'sound':sound=!sound;tone(650);menu();break;
      case 'fullscreen':{
        const promise=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
        promise.catch(()=>notice('Fullscreen unavailable'));break;
      }
      case 'auto':s.auto=!s.auto;if(panel.open)menu();break;
      case 'inventory':inventory(arg||'pastries');break;
      case 'equip':{
        const n=Number(arg);
        if(n===-1||s.bag[n]>0)s.preferred=n;
        inventory();break;
      }
      case 'assist':{
        const event=g.assist(s);effect(event);
        if(event&&event.type!=='bake')puff(s.help===3?'+1 pastry!':'Faster!',50,43);
        break;
      }
      case 'fight':if(g.begin(s)){last=performance.now();hitUntil=0;}break;
      case 'special':effect(g.special(s));break;
      case 'perk':if(g.continueShift(s,arg)){last=performance.now();notice(perks[arg][0]+' equipped');}break;
      case 'reset':openPanel('Start over?',`<p>Erase this browser’s level, inventory and perks?</p>${action('menu','Keep my save','chunk primary')}${action('erase','Erase and start over','danger')}`);break;
      case 'erase':s=g.fresh();lastScene='';home=true;outcomeAt=0;closePanel();break;
    }
    save();render();
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-cmd]');
    if(button&&!button.disabled)command(button.dataset.cmd,button.dataset.arg);
  });
  panel.addEventListener('cancel',e=>{e.preventDefault();closePanel();});
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||panel.open)return;
    if(e.key==='Escape')menu();
    if(e.key.toLowerCase()==='i')inventory();
    if(e.key===' '&&e.target===document.body){e.preventDefault();command(home?'play':s.mode==='work'?'assist':'special');}
  });
  document.addEventListener('fullscreenchange',()=>{if(panel.open&&byId('panel-title').textContent==='Menu')menu();});
  document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)save();});
  window.addEventListener('pagehide',save);
  function tick(now){
    if(document.hidden||panel.open){last=now;}
    else if(now-last>=32){
      const dt=Math.min(200,now-last);last=now;clock+=dt;
      if(!home){
        const delta=dt*(s.mode==='work'?speed:1);
        effect(g.step(s,delta));
        if(clock-saved>1100)save();
      }
      render();
    }
    requestAnimationFrame(tick);
  }
  render();requestAnimationFrame(tick);
})();
