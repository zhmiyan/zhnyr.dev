// Dialog markup is drawn only on player actions, never on the animation clock.
const ledger = ((g)=>{
  const perks={speed:['Tailwind','40% faster work'],batch:['Surplus','+1 per order'],power:['Ember','+3 damage']};
  const gifts={heart:'Heal 6 HP',guard:'Block a hit',spark:'Quick throw',pierce:'2× vs echoes',slow:'Delay a strike'};
  const button=(cmd,label,cls='plain',arg='',extra='')=>`<button class="${cls}" data-cmd="${cmd}" data-arg="${arg}" ${extra}>${label}</button>`;
  const at=(n,cols=3,rows=2)=>`--x:${(n%cols)*100/(cols-1)}%;--y:${Math.floor(n/cols)*100/(rows-1)}%`;
  const sprite=(c,n)=>`<i aria-hidden="true" class="${c}${c==='monster'&&n>=6?' overseas':''}" style="${at(n%6)}"></i>`;
  const icon=(n,role='baker')=>`<i aria-hidden="true" class="icon ${role}" style="${at(n,4,4)}"></i>`;
  const tabs=(cmd,labels,tab)=>`<div class="tabs">${Object.entries(labels).map(([key,label])=>button(cmd,label,'plain',key,`aria-pressed="${key===tab}"`)).join('')}</div>`;
  function inventory(s,tab='stock'){
    const role=g.craft(s), b=g.boss(s), needs=g.order(s.level,s.role)?.needs;
    const title=tabs('inventory',{stock:'Stock',pantry:'Materials'},tab);
    if(tab==='pantry'){
      const items=role.supplies.map((k,i)=>`<div class="card">${icon(i,s.role)}<span class="cap">${k}<small>${needs?.[k]?`Order needs ${needs[k]}`:'Not needed'}</small></span><strong>${s.pantry[k]}</strong></div>`);
      return title+`<p>Each order uses its own materials. ${role.name} restocks automatically.</p><div class="cards">${items.join('')}</div>`;
    }
    const items=role.goods.map(r=>button('equip',`${icon(8+r.id,s.role)}<span>${r.name}<small>${r.power+g.bonuses(s).damage} DMG · ${gifts[r.gift]}</small></span><strong>×${s.bag[r.id]}</strong>`,'card',r.id,`aria-pressed="${r.id===s.preferred}"`));
    return title+`<p>${b.name} takes double damage from <b>${role.goods[b.weak].name}</b>. Pick a favorite to use first when stocked, or let ${role.name} decide.</p><div class="cards">${items.join('')}</div>`+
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
    return stat(sprite('actor '+(s.role==='baker'?'pippa':'mina'),0),role.name,s.xp,`+${gains.damage} damage · ${gains.health} HP`,'Orders & raids')+
      stat(sprite('prop',s.role==='baker'?3:5),role.tool,s.toolXp,`+${Math.round(100*(gains.speed-1))}% work speed`,'Orders & tune-ups')+
      stat(s.role==='baker'?sprite('prop',4):icon(15,'dresser'),role.coat,s.coatXp,`${gains.armor} armor`,'Hits, blocks & deliveries')+
      `<p>${role.specialty} Totals include perks and allies.</p>`+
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
    const current=g.ports.indexOf(g.port(s)),p=g.ports[idx]||g.port(s);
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
  function journal(s,tab='gear',idx=g.ports.indexOf(g.port(s))){
    return tabs('journal',{gear:'Gear',town:'Village',allies:'Allies',atlas:'Atlas'},tab)+
      (tab==='atlas'?atlas(s,idx):tab==='allies'?allies(s):tab==='town'?village(s):training(s));
  }
  function menu(s,home,speed,sound,store){
    const role=g.craft(s);
    const row=(title,cmd,label)=>`<div class="line"><b>${title}</b>${button(cmd,label)}</div>`;
    const fs=document.fullscreenEnabled?row('Display','fullscreen',document.fullscreenElement?'Exit fullscreen':'Fullscreen'):'';
    return `<div class="line">${sprite('actor '+(s.role==='baker'?'pippa':'mina'),0)}<div class="name">${role.name} · ${role.job}<small>Stage ${s.level} · ${s.wins} raids cleared</small></div>${button('guide','Guide')}</div>
      <div class="tabs">${button('inventory','Inventory')}${button('journal','Journal')}</div>
      ${row('Shift speed','speed',speed+'×')}${row('Sound effects','sound',sound?'On':'Off')}${fs}
      ${home?'':button('home','Home · switch shops','chunk')}
      <p class="sub">${store?'Saves in this browser.':'Storage unavailable. Session only.'} ${home?'Each shop has its own save.':'Paused while this menu is open.'} · v0.3.0</p>
      ${s.baked||s.progress?button('reset','Reset '+role.name+' only','danger'):''}`;
  }
  function guide(s){
    return `<p><b>One tap starts the shift.</b> Nine villagers arrive each day. Their orders stock the shop for the raid at every tenth stage. The character’s own level comes from XP, not stages.</p>
      <p><b>Watch the street.</b> A throw uses a real item. Every three throws, a burst does 4× damage and shields the next strike. ${g.craft(s).specialty} Near half health the boss summons an echo that catches throws. The shield stops damage, not the boss’s special effect. At low health it attacks faster.</p>
      <p><b>No babysitting.</b> Lose and your stock returns with a rally bonus. Win and leftover goods go to the village for outfit XP. Growth, perks and retries are automatic. Pick favorites in Inventory, or allies and perks in Journal.</p>
      <p><b>Starfall Crossing.</b> Tap the courier letter during work to choose your daily reward. Open the Atlas with the day sign. Clear the six village raids to sail for Pearl Quay; beat both bosses in each port to reveal its letter home. Collect all twelve stamps for return tickets.</p>
      <p><b>While you work.</b> Leave this tab open. Returning catches up to 8 hours of hidden play. Menus, Home and closing the page pause the shift. Use I for Inventory, J for Journal or Esc for Menu.</p>`+button('menu','Back to menu');
  }
  return {mailbox,perks,button,at,icon,sprite,journal,menu,guide,inventory};
})(bakery);
