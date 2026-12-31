// Dialog markup is drawn only on player actions, never on the animation clock.
const ledger = ((g)=>{
  const perks={speed:['Tailwind','40% faster work'],batch:['Surplus','+1 per order'],power:['Ember','+3 damage']};
  const gifts={heart:'Heal 6 HP',guard:'Block a hit',spark:'Quick throw',pierce:'2× vs echoes',slow:'Delay a strike'};
  const button=(cmd,label,cls='plain',arg='',extra='')=>`<button class="${cls}" data-cmd="${cmd}" data-arg="${arg}" ${extra}>${label}</button>`;
  const at=(n,cols=3,rows=2)=>`--x:${(n%cols)*100/(cols-1)}%;--y:${Math.floor(n/cols)*100/(rows-1)}%`;
  const sprite=(c,n)=>`<i aria-hidden="true" class="${c}${c==='monster'&&n===12?' vesper':c==='monster'&&n>=6?' overseas':''}" style="${at(n%6)}"></i>`;
  const icon=(n,role='baker')=>`<i aria-hidden="true" class="icon ${role==='wood'?'crafts':role}" style="${at(n,4,4)}"></i>`;
  const tabs=(cmd,labels,tab)=>`<div class="tabs">${Object.entries(labels).map(([key,label])=>button(cmd,label,'plain',key,`aria-pressed="${key===tab}"`)).join('')}</div>`;
  function inventory(s,tab='stock'){
    const role=g.craft(s), b=g.boss(s), needs=g.order(s.level,s.role)?.needs;
    const title=tabs('inventory',{stock:'Stock',pantry:'Materials'},tab);
    if(tab==='pantry'){
      const items=role.supplies.map((k,i)=>`<div class="card">${icon(i,s.role)}<span class="cap">${k}<small>${needs?.[k]?`Order needs ${needs[k]}`:'Not needed'}</small></span><strong>${s.pantry[k]}</strong></div>`);
      return title+`<p>Each order uses its own materials. ${role.name} restocks automatically.</p><div class="cards">${items.join('')}</div>`;
    }
    const items=role.goods.map(r=>button('equip',`${icon(8+r.id,s.role)}<span>${r.name}<small>${r.power+g.bonuses(s).damage+(s.mode==='fight'?s.fight.rally*8:0)} base · ${gifts[r.gift]}</small></span><strong>×${s.bag[r.id]}</strong>`,'card',r.id,`aria-pressed="${r.id===s.preferred}"`));
    const rally=s.mode==='fight'?s.fight.rally:0;
    return title+`${rally?`<p>Rally ${rally} · +${8*rally} damage included · −${5*rally} incoming</p>`:''}<p>${b.name} takes double damage from <b>${role.goods[b.weak].name}</b>. Pick a favorite to use first when stocked, or let ${role.name} decide.</p><div class="cards">${items.join('')}</div>`+
      button('equip',s.preferred<0?'Smart selection ✓':'Use smart selection','plain',-1,`aria-pressed="${s.preferred<0}"`);
  }
  function training(s){
    const role=g.craft(s), gains=g.bonuses(s);
    function stat(sprite,name,xp,bonus,source){
      const r=g.rank(xp);
      return `<div class="stat">${sprite}<div><b>${name} · Lv ${r.level}</b><span>${bonus}</span>
        <div class="bar"><i style="transform:scaleX(${r.current/r.need})"></i></div>
        <small>${r.current} / ${r.need} XP · ${source}</small></div></div>`;
    }
    const equipped=Object.entries(perks).map(([k,[name,desc]])=>button('perk',`${name}<small>${desc}</small>`,'plain',k,`aria-pressed="${k===s.perk}"`)).join('');
    return stat(sprite('actor '+role.name.toLowerCase(),0),role.name,s.xp,`+${gains.damage} damage · ${gains.health} HP`,'Orders & raids')+
      stat(s.role==='coder'?icon(6,'coder'):s.role==='wood'?icon(6,'wood'):sprite('prop',s.role==='baker'?3:5),role.tool,s.toolXp,`+${Math.round(100*(gains.speed-1))}% work speed`,'Orders & tune-ups')+
      stat(s.role==='coder'?icon(7,'coder'):s.role==='wood'?icon(7,'wood'):s.role==='baker'?sprite('prop',4):icon(15,'dresser'),role.coat,s.coatXp,`${gains.armor} armor`,'Hits, blocks & deliveries')+
      `<p>${role.specialty} Totals include perks, allies and buildings.</p>`+
      (s.wins?`<h3>Shift perk</h3><div class="tabs perks">${equipped}</div>`:'<p class="sub">Beat the first raid to unlock perks. Tailwind equips automatically.</p>');
  }
  function village(s){
    const upcoming=g.boss(s);
    const rows=g.residents.map(p=>{
      const v=s.friends[p.id], loyal=v>=3;
      return `<div class="card ${loyal?'bond':''}">${sprite('neighbor',p.id)}<span>${p.name}<small>${p.trade}</small><small>${loyal?`${v} visits · +4 HP`:`${v} / 3 visits`}</small></span></div>`;
    });
    return `<p><b>${s.baked} orders · ${s.wins} raids cleared</b><br>Each regular adds 4 max HP on their third visit.</p><div class="cards">${rows.join('')}</div>
      <div class="line">${sprite('monster',upcoming.id)}<div>Stage ${(g.chapter(s.level)+1)*10} · ${upcoming.name}<p class="sub">${upcoming.story} ${g.craft(s).goods[upcoming.weak].name} deals double damage.<br><b>${upcoming.trait}:</b> ${upcoming.warning}</p></div></div>`;
  }
  function allies(s){
    const rows=g.allies.map(([name,desc],i)=>{
      const open=s.stamps[i]>0, b=g.boss(i*10+10);
      const subtitle=open?desc:`Beat ${b.name}`;
      return button('ally',sprite('monster',i)+`<span>${open?name:'Locked'}<small>${subtitle}</small></span>`,'card',i,
        `aria-pressed="${s.ally===i}" ${!open||s.mode==='fight'?'disabled':''}`);
    });
    return `<p>Each new boss leaves a tiny ally behind. ${s.mode==='fight'?'You can change allies after combat.':'Bring one along for a bonus.'}</p>
      <div class="cards allies">${rows.join('')}</div><p class="sub">${s.ally<0?'Your first ally joins automatically.':`${g.allies[s.ally][0]} is with ${g.craft(s).name}.`}</p>`;
  }
  function atlas(s,idx){
    const current=g.ports.indexOf(g.port({route:s.route})),p=g.ports[idx]||g.port(s);
    const found=s.stamps.filter(Boolean).length, complete=found===g.allies.length;
    const cleared=p.enemies.filter(i=>s.stamps[i]).length;
    const pins=g.ports.map(({name,at:[x,y]},i)=>
      button('pin',i===current?sprite('souvenir',0):String(i+1),'pin',i,
        `style="left:${x}%;top:${y}%" aria-label="${name}" aria-pressed="${i===idx}"`)).join('');
    const crew=p.enemies.map(i=>{
      const b=g.boss(10*i+10),defeated=s.stamps[i];
      return `<span class="stamp ${defeated?'inked':''}">${sprite('monster',i)}<span>${b.name}<small>${defeated?`${defeated} cleared`:`Weak: ${g.craft(s).goods[b.weak].name}`}</small></span></span>`;
    }).join('');
    const booked=s.booking===idx;
    const choice=button('book',!complete?`Return tickets · ${found}/12 stamps`:booked?'Cancel tomorrow’s ticket':`Sail to ${p.name} tomorrow`,
      'chunk primary',booked?-1:idx,complete?'':'disabled');
    return `<div class="sea" role="group" aria-label="Select a port">${pins}</div>
      <div class="port-name">${sprite('souvenir',idx===0?2:idx+2)}<div><small>${idx===current?'You are here':'Port '+(idx+1)} · ${cleared}/${p.enemies.length} stamps</small><h3>${p.name}</h3></div></div>
      <p class="letter">${cleared===p.enemies.length?p.memory:p.note}</p>
      <div class="stamps">${crew}</div>
      <p class="sub">${s.booking>=0?`Ticket: ${g.ports[s.booking].name} tomorrow. Then the regular route resumes.`:complete?'Pick any port for your next day, or let the ferry follow its route.':'The ferry sails automatically after the first six bosses. Fill the atlas to choose tomorrow’s port.'}</p>${choice}`;
  }
  function mailbox(s){
    const locked=s.mode!=='work';
    const choices=Object.entries(g.mail).map(([key,[label,desc]],i)=>button('mail',
      `${sprite('souvenir',3+i)}<span><b>${label}</b><small>${desc}</small></span><strong>${key===s.mail?'✓':''}</strong>`,
      'card',key,`aria-pressed="${s.mail===key}" ${locked?'disabled':''}`)).join('');
    return `<div class="port-name">${sprite('souvenir',1)}<div><small>${g.port(s).name} · ${s.parcels} sent</small><h3>${g.seals(s)} / 3 seals</h3></div></div>
      <p>Orders 3, 6 and 9 seal the letter. The courier delivers your choice automatically before each raid.</p>
      ${choices}<p class="sub">${locked?'Choose again when the next shift begins.':'Your choice stays on for future days. Supplies target the next boss’s weakness.'}</p>`;
  }
  function commonsBoard(s,selected){
    const next=g.target(s), active=g.projects[selected]||g.projects[next]||g.projects[5];
    const finished=g.built(s,active.id), automatic=s.focus<0;
    const lots=g.projects.map(p=>{
      const done=g.built(s,p.id),n=s.construction[p.id];
      const title=done?p.name:`${n}/${p.cost}`;
      const state=done?'finished':next===p.id?'in-progress':'planned';
      return button('lot',sprite('building',p.id)+`<span>${title}</span>`,`lot ${state}`,p.id,
        `aria-pressed="${p.id===active.id}" aria-label="${p.name}: ${done?'built':title}"`);
    }).join('');
    const choice=finished?'<b class="complete">Built ✓</b>':
      !automatic&&active.id===next?button('focus','Auto build','plain',-1):
        button('focus',active.id===next?'Building':'Build next','plain',active.id,active.id===next?'disabled':'');
    const hint=next<0?'All six buildings are open. The village still receives every delivery.':
      `Next: ${g.projects[next].name}. After a win, spare stock builds the village and still trains your outfit.`;
    return `<div class="district-title"><b>Hearthwick</b><small>${g.settled(s)}/6 built · ${s.goods} donated</small></div>
      <div class="lots" role="group" aria-label="Village plots">${lots}</div>
      <div class="plan"><div><h3>${active.name}</h3><p>${active.bonus}</p></div>${choice}</div>
      <p class="sub">${finished?active.story:hint}</p>
      <div class="tabs">${button('regulars','Neighbors')}${button('history','Shift log')}</div>`;
  }
  function history(s){
    const rows=s.receipts.map(r=>{
      const b=r.boss===12?g.grand:g.boss(r.boss*10+10);
      const open=r.finished.map(i=>g.projects[i].name).join(', ');
      return `<div class="receipt">${sprite('monster',r.boss)}<div><small>Night ${r.night} · ${r.retries} ${r.retries===1?'retry':'retries'}</small>
        <b>${b.name}</b> · ${r.goods} donated<p>+${r.xp} XP · +${r.tool} tool · +${r.coat} outfit</p>
        ${open?`<strong>Built: ${open}</strong>`:''}${r.partial?'<small>Since update</small>':''}</div></div>`;
    });
    return `<p>${g.craft(s).name} · Last five completed shifts</p>`+
      (rows.join('')||'<p class="sub">Your first entry arrives the morning after a raid.</p>')+button('commons','Back to village');
  }
  function journal(s,tab='gear',idx=g.ports.indexOf(g.port({route:s.route}))){
    return tabs('journal',{gear:'Gear',town:'Village',allies:'Allies',atlas:'Atlas'},tab)+
      (tab==='atlas'?atlas(s,idx):tab==='allies'?allies(s):tab==='town'?commonsBoard(s):training(s));
  }
  function crew(s){
    const current=g.partner(s),active=current?g.craft({role:current}).name:'First guest tomorrow',open=s.mode==='work';
    const rows=g.roles.filter(r=>r!==s.role).map(r=>{
      const role=g.craft({role:r}),[skill,base,boost]=g.help[r],count=s.star.bonds[g.roles.indexOf(r)];
      return button('invite',sprite('actor '+role.name.toLowerCase(),0)+
        `<span><b>${role.name} · ${skill}</b><small>${count>=3?boost:base}</small><small>${count>=3?`Trusted · ${count} wins`:`${count}/3 wins · then ${boost.toLowerCase()}`}</small></span>`+
        (r===s.star.choice?'<strong>✓</strong>':''),'card workmate',r,`aria-pressed="${r===s.star.choice}" ${open?'':'disabled'}`);
    });
    return `<p><b>${current?'Visiting: ':''}${active}</b><br>Starting day two, a guest steps in when the boss calls its echo. Three shared wins upgrade their skill.</p>`+
      button('invite','Rotate guests automatically','plain','auto',`aria-pressed="${s.star.choice==='auto'}" ${open?'':'disabled'}`)+
      rows.join('')+(open?'':'<p class="sub">Choose a guest during shop hours.</p>')+button('festival','Wishlight Festival','chunk');
  }
  function festival(s){
    const found=s.stamps.filter(Boolean).length,completed=g.settled(s),v=s.star;
    const ready=found===12&&completed===g.projects.length,remaining=Math.max(0,v.due-s.wins);
    const status=v.active?(s.mode==='won'?'The village is celebrating.':'Tonight: a visitor above the clock tower.'):
      !ready?'Fill your atlas and rebuild Hearthwick. The festival starts on its own.':
      remaining?`Another festival in ${remaining} ${remaining===1?'raid':'raids'}.`:
      s.booking>=0?'The ferry ticket comes first. Then it’s festival time.':'The next morning brings the festival.';
    const charms=Object.entries(g.prizes).map(([id,[label,wins]],i)=>button('decorate',
      (i?sprite('wish',i+2):'')+`<span>${label}<small>${wins<=v.clears?(v.flair===id?'Selected':'Wear'):`${wins} festival ${wins===1?'win':'wins'}`}</small></span>`,
      'card',id,`aria-pressed="${v.flair===id}" ${v.clears<wins?'disabled':''}`)).join('');
    return `<div class="fest-banner"><b>Wishlight Festival</b><span>${v.clears} ${v.clears===1?'wish':'wishes'} granted</span></div>
      <div class="tabs">${button('journal',`${found}/12 stamps`,'plain','atlas')}${button('commons',`${completed}/6 built`)}</div>
      <p>${status}</p><p class="sub">${ready?'Every burst lights a lantern. Three call the whole crew to strike for 105 damage and restore your health. A direct hit can put one out.':'At dusk, the clock rings thirteen times. High above it, a little voice is asking for help.'}</p>
      ${button('crew','Choose your crew','plain')}${v.clears?button('replay','Replay the celebration','chunk primary'):''}
      <h3>Shop charms</h3><div class="cards charms">${charms}</div>`;
  }
  function menu(s,home,speed,sound,warning){
    const role=g.craft(s);
    const row=(title,cmd,label)=>`<div class="line"><b>${title}</b>${button(cmd,label)}</div>`;
    const fs=document.fullscreenEnabled?row('Display','fullscreen',document.fullscreenElement?'Exit fullscreen':'Fullscreen'):'';
    return `<div class="line">${sprite('actor '+role.name.toLowerCase(),0)}<div class="name">${role.name} · ${role.job}<small>Stage ${s.level} · ${s.wins} raids cleared</small></div>${button('guide','Guide')}</div>
      <div class="tabs">${button('inventory','Inventory')}${button('journal','Journal')}</div>
      <div class="tabs">${button('festival','Festival')}${button('crew','Crew')}${home?'':button('quiet','Quiet view')}</div>
      <div class="tabs">${button('nest','Wyrmling Hollow')}${button('watch',home?'Play & watch':'Sky Races')}</div>
      <div class="tabs">${button('cove','Tideglass Cove')}${button('dive',home?'Play & dive':'Aquarium')}</div>
      ${button('rail',`Cloudrail Express · ${s.rail.rides.filter(Boolean).length}/15 postcards`)}
      ${row('Shift speed','speed',speed+'×')}${row('Sound effects','sound',sound?'On':'Off')}${fs}
      ${home?'':button('home','Home · switch shops','chunk')}
      <p class="sub">${warning||'Saves in this browser.'} ${home?'Each shop has its own save.':'Paused while this menu is open.'} · v1.3.0</p>
      ${s.baked||s.progress?button('reset','Reset '+role.name+' only','danger'):''}`;
  }
  function guide(s){
    return `<p><b>One tap starts the shift.</b> Nine villagers arrive each day. Their orders stock the shop for the raid at every tenth stage. The character’s own level comes from XP, not stages.</p>
      <p><b>Tideglass Cove.</b> Open the guide with C or switch to the living tank with T during play. Your first completed order and every third one afterward bring a sea creature. Pin favorites, arrange treasures or choose a guardian. Tap the water to call the school over. In Quiet, tap again to restore controls. Photo saves a clean PNG.</p>
      <p><b>Wyrmling Hollow.</b> Three orders hatch your first dragon. Tap the egg or press N to train and name your brood. W toggles Sky Races during play. The shop and the races run together even when you aren’t watching. The Hollow menu pauses both.</p>
      <p><b>Cloudrail Express.</b> Orders 2, 5 and 8 take you aboard. Tap a passenger’s speech, press R, or open Cloudrail in Menu to reserve a seat, choose a conductor or save a postcard. The day after a festival win brings the Aurora special.</p>
      <p><b>Watch the street.</b> A throw uses a real item. Every three throws, a burst does 4× damage and shields the next strike. ${g.craft(s).specialty} Near half health the boss summons an echo that catches throws. The shield stops damage, not the boss’s special effect. At low health it attacks faster.</p>
      <p><b>No babysitting.</b> Lose and your stock returns with a rally bonus. Win and leftover goods go to the village for outfit XP. Growth, perks and retries are automatic. Pick favorites in Inventory, or allies and perks in Journal.</p>
      <p><b>Rebuild Hearthwick.</b> At dawn, extra stock goes to a building and also earns outfit XP. Use Village to direct the next deliveries, see your neighbors or read the last five shifts. Each shop has its own village.</p>
      <p><b>Starfall Crossing.</b> Tap the courier letter during work to choose your daily reward. Open the Atlas with the day sign. Clear the six village raids to sail for Pearl Quay; beat both bosses in each port to reveal its letter home. Collect all twelve stamps for return tickets.</p>
      <p><b>Wishlight Festival.</b> From day two, a guest joins you at the echo. Tap Crew to pick one. Complete the atlas and village for a special night. The festival ribbon keeps the celebration for replay. Choose Quiet view from Menu or press Q to hide the HUD without pausing the game.</p>
      <p><b>While you work.</b> Leave this tab open. Returning catches up to 8 hours of hidden play. Menus, Home and closing the page pause the shift. Use I for Inventory, J for Journal or Esc for Menu.</p>`+button('menu','Back to menu');
  }
  return {festival,crew,commonsBoard,village,history,mailbox,perks,button,at,icon,sprite,journal,menu,guide,inventory};
})(bakery);