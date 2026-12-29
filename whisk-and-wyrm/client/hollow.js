// A second view of the running shift, not a second simulation. Dialogs still pause both.
function hollowView(g,ledger,stage,reduced){
  const n=g.nest,$=id=>document.getElementById(id),{button,at}=ledger;
  const sprite=(id,form)=>`<i aria-hidden="true" class="wyrm" style="${at(id*4+form,4,6)}"></i>`;
  const icon=i=>`<i aria-hidden="true" class="prize" style="${at(i,4,2)}"></i>`;
  const mark=v=>`aria-pressed="${v}"`,off=v=>v?'disabled':'';
  const option=(cmd,label,i,chosen,locked=false)=>button(cmd,label,'plain',i,`${mark(i===chosen)} ${off(locked)}`);
  const count=s=>s.nest.xp.filter(v=>v>=3).length;
  const rank=['Egg','Hatchling','Skywing'];
  const places=['Gold','Silver','Bronze'];
  const pick=s=>s.nest.pilot>=0?s.nest.pilot:s.nest.race?.id??Math.max(0,n.focus(s));
  const names=(s,i)=>n.opened(s,i)?n.label(s,i):'???';
  function nursery(s,id){
    const a=s.nest,d=n.brood[id],open=n.opened(s,id),f=n.form(s,id),focus=n.focus(s),name=names(s,id);
    const title=f?name:open?`${d.kind} egg`:'Sleeping egg';
    const roster=n.brood.map(({id:i})=>button('egg',sprite(i,n.form(s,i)),'egg'+(n.opened(s,i)?'':' sleeping'),i,
      `aria-label="${n.brood[i].kind} · ${names(s,i)}" ${mark(i===id)}`)).join('');
    const lock=d.wins===null?'Win the Wishlight Festival.':`Win ${d.wins} ${d.wins===1?'raid':'raids'} with this shop.`;
    const target=f===0?3:18;
    const status=open?`${rank[f]} · ${a.xp[id]} / ${target} XP`:'Locked';
    return `<div class="cradle"><div class="nest-caption"><b>${title}</b><span>${status}</span></div>
        ${sprite(id,f)}</div><div class="brood" role="group" aria-label="Six eggs">${roster}</div>
      <div class="nest-info"><b>${d.kind} · ${open?n.courses[d.home]:'Locked'}</b><span>${count(s)}/6 hatched</span></div>
      <p>${open?d.bio:lock}</p>
      <div class="care">${option('warm',!open?'Locked':f===2?'Grown':a.priority===id?'Go auto':focus===id?'Focus here':'Train first',id,a.priority,!open||f===2)}
      ${button('nickname','Rename','plain',id,off(!f))}
      ${option('pilot',a.pilot===id?'Go auto':'Fly next',id,a.pilot,!f)}</div>
      <p class="sub">${focus<0?'All six are grown.':`Training ${n.label(s,focus)} ${a.priority===-1?'automatically':'first'}.`} Each order gives 1 XP. Hatch at 3, grow wings at 18. Auto warms eggs before hatchlings. ${a.pilot<0?'Fliers rotate.':`Next flier: ${n.label(s,a.pilot)}.`}</p>`;
  }
  function plans(s){
    const a=s.nest,r=a.race;
    const track=['Tour',...n.courses].map((name,i)=>option('track',name,i-1,a.track)).join('');
    const next=a.pilot<0?'Automatic rotation':n.label(s,a.pilot);
    const team=n.brood.map(({id})=>button('pilot',sprite(id,n.form(s,id)),'egg',id,
      `aria-label="${names(s,id)}" ${mark(id===a.pilot)} ${off(!n.form(s,id))}`)).join('');
    const up=r?`${n.label(s,r.id)} · ${n.courses[r.course]}`:'Hatch your first egg';
    return `<div class="heat-banner" data-track="${r?.course??0}">${sprite(r?.id??0,r?r.xp===18?2:1:0)}<b>${up}</b></div>
      <div class="nest-info"><b>Next race</b><span>${next}</span></div>
      <div class="brood">${team}</div>${option('pilot','Rotate fliers',-1,a.pilot)}
      <div class="routes">${track}</div><div class="care">${option('move','Ride gust',0,a.move)}${option('move','Slingshot',1,a.move)}</div>
      <p class="sub">Race two wild wyrms for distance over three 6s legs. Your home course adds 18 m. Ride gust adds 48 m on the windy leg. Slingshot saves the boost for leg three: 68 m from last, 38 m from second or 18 m from first.</p>
      <p class="sub">Tour cycles all three courses. New choices apply to the next start. Even third place earns 1 wing XP until fully grown.</p>`;
  }
  function prizes(s,id){
    const a=s.nest;
    const items=n.trails.map((name,i)=>option('trail',name,i,a.trail,!n.choice(s,'trail',i))).join('');
    const crew=n.brood.map(({id:i})=>button('record',sprite(i,n.form(s,i)),'egg',i,
      `aria-label="${names(s,i)}" ${mark(i===id)}`)).join('');
    const rows=n.courses.map((course,j)=>`<div class="flight-best"><span>${icon(a.gold[id][j]?0:5)}${course}</span><b>${a.best[id][j]?a.best[id][j]+' m':'—'}</b><span>${a.gold[id][j]} gold</span></div>`).join('');
    return `<div class="medals">${a.medals.map((m,i)=>`<span aria-label="${places[i]}">${icon(i)}${m}</span>`).join('')}</div>
      <div class="nest-info"><b>${names(s,id)} · Best</b><span>${n.crowns(s)} / 18 crowns</span></div>
      <div class="brood">${crew}</div><div class="flight-log">${rows}</div>
      <h3>Flight trail</h3><div class="routes">${items}</div>${option('trail','No trail',-1,a.trail)}
      <p class="sub">Win Millwind for feathers, Maple Pass for suns and Moonkeep for stardust. A first gold per wyrm per course earns a crown. Collect all 18 for Crownflight.</p>`;
  }
  function page(s,tab,id,home){
    const tabs=['Nursery','Races','Prizes'].map((name,i)=>option('hollow',name,['nest','race','prizes'][i],tab)).join('');
    const watch=button('watch',icon(5)+(home?'Play & watch':s.nest.race?'Watch race':'Watch hatch'),'chunk primary');
    return `<div class="hollow"><nav class="care" aria-label="Wyrmling Hollow">${tabs}</nav>${watch}
      ${tab==='nest'?nursery(s,id):tab==='race'?plans(s):prizes(s,id)}</div>`;
  }
  function editor(s,id){
    return `<form id="pet-form" data-id="${id}"><label for="pet-name">Name your ${n.brood[id].kind} wyrm</label>
      <input id="pet-name" maxlength="12" autocomplete="off" placeholder="${n.brood[id].name}" value="${s.nest.names[id]}">
      <p class="sub" id="name-error" role="status">Use letters A–Z, numbers, spaces or hyphens. Leave blank for ${n.brood[id].name}.</p>
      <button class="chunk primary" type="submit">Save name</button></form>`+button('egg','Cancel','plain',id);
  }
  const sky=$('sky-race'),shift=$('shift');
  const text=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v;};
  let active=false,stamp='',perched='';
  const lane=(i)=>`<div class="sky-runner lane-${i}"><div class="flight-body"><i class="wyrm"></i><span class="tail"></span></div><div class="race-label"><b ${i===0?'id="race-pilot"':''}></b><span class="distance"></span></div></div>`;
  $('air').innerHTML=[0,1,2].map(lane).join('');
  const lanes=Array.from($('air').children);
  $('cloudbank').innerHTML=[0,1,2,3,4].map(()=>icon(4)).join('');
  function toggle(on){
    active=on;stamp='';sky.hidden=!on;stage.classList.toggle('watching',on);shift.inert=on;
    if(on)$('sky-back').focus({preventScroll:true});
  }
  function draw(s,home){
    const a=s.nest,r=a.race,party=s.mode==='won'&&s.star.active;
    if(home&&active)toggle(false);
    const current=pick(s),level=n.form(s,current),key=`${current}/${level}`;
    if(perched!==key){
      perched=key;$('perch').innerHTML=sprite(current,level)+'<small>Nest</small>';
    }
    $('perch').hidden=home||s.mode!=='work';
    if(!active)return;
    sky.hidden=party;shift.inert=true;
    if(party)return;
    text('sky-shift',`Stage ${s.level} · ${s.mode==='work'?g.work(s).job.name:g.boss(s).name}`);
    const frameKey=r?[s.role,r.seq,a.trail,n.label(s,r.id),r.ms>=n.finish].join('/'):'egg/'+current;
    const changed=stamp!==frameKey;stamp=frameKey;
    if(changed){
      $('incubator').hidden=!!r;$('track').hidden=!r;
      sky.dataset.track=r?.course??'';sky.dataset.trail=a.trail;
      text('race-title',r?n.courses[r.course]:'Wyrmling Hollow');
      if(!r)$('incubator').innerHTML=sprite(current,0);
    }
    if(!r){
      text('sky-clock','Warming');text('sky-tip',`${n.label(s,current)} · ${a.xp[current]}/3 XP`);
      return;
    }
    const board=n.board(s),done=r.ms>=n.finish,leg=Math.min(2,Math.floor(r.ms/n.leg));
    const high=Math.max(...board.map(p=>p.metres)),low=Math.min(...board.map(p=>p.metres));
    const elapsed=Math.min(1,r.ms/n.finish);
    const motion=reduced.matches?Math.floor(elapsed*6)/6:elapsed;
    sky.style.setProperty('--drift',`${motion*100}%`);
    for(let i=0;i<3;i++){
      const p=board[i],el=lanes[i],dragon=el.querySelector('.wyrm');
      if(changed){
        el.querySelector('b').textContent=i===0?n.label(s,p.id):n.brood[p.id].name;
        el.querySelector('.tail').innerHTML=i||a.trail<0?'':Array.from({length:4},(_,j)=>{
          const kind=a.trail===3?j%3:a.trail;return kind===2?'<i class="wish star"></i>':icon(kind+5);
        }).join('');
        dragon.style.setProperty('--y',`${p.id*20}%`);
      }
      const pose=i===0&&r.xp<18?1:reduced.matches||Math.floor(r.ms/245+i)%2===0?2:3;
      if(dragon.dataset.frame!==String(pose)){
        dragon.dataset.frame=pose;dragon.style.setProperty('--x',`${pose*100/3}%`);
      }
      const distance=p.metres-(high+low)/2;
      const offset=distance/Math.max(120,high-low)*40;
      const x=30+motion*36+offset;
      el.style.left=`${Math.max(17,Math.min(83,x))}%`;
      el.classList.toggle('gust',i===0&&!done&&leg===r.boost);
      el.querySelector('.distance').textContent=p.metres+' m';
    }
    const player=board[0];
    text('sky-clock',done?`Next · ${Math.ceil((n.period-r.ms)/1000)}s`:`Leg ${leg+1}/3 · ${Math.ceil((n.finish-r.ms)/1000)}s`);
    const power=r.move?'Slingshot':'Gust';
    text('sky-tip',done?`Race ${a.runs} · ${player.metres} m`:`${['1st','2nd','3rd'][player.place-1]} · ${power} ${leg===r.boost?'+'+player.kick+' m':'on leg '+(r.boost+1)}`);
    if(changed){
      $('sky-result').hidden=!done;
      if(done)$('sky-result').innerHTML=icon(player.place-1)+`<b>${places[player.place-1]} · ${player.metres} m</b>`;
    }
  }
  return {page,editor,toggle,draw,pick,watching:()=>active};
}
