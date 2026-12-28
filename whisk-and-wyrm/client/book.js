// Dialog markup is drawn only on player actions, never on the animation clock.
const ledger = ((g)=>{
  const perks={speed:['Tailwind','40% faster work'],batch:['Surplus','+1 per order'],power:['Ember','+3 damage']};
  const gifts={heart:'Heal 6 HP',guard:'Block a hit',spark:'Quick throw',pierce:'2× vs echoes',slow:'Delay a strike'};
  const button=(cmd,label,cls='plain',arg='',extra='')=>`<button class="${cls}" data-cmd="${cmd}" data-arg="${arg}" ${extra}>${label}</button>`;
  const at=(n,cols=3,rows=2)=>`--x:${(n%cols)*100/(cols-1)}%;--y:${Math.floor(n/cols)*100/(rows-1)}%`;
  const sprite=(c,n)=>`<i aria-hidden="true" class="${c}" style="${at(n)}"></i>`;
  const icon=(n,role='baker')=>`<i aria-hidden="true" class="icon ${role}" style="${at(n,4,4)}"></i>`;
  const tabs=(cmd,labels,tab)=>`<div class="tabs">${Object.entries(labels).map(([key,label])=>button(cmd,label,'plain',key,`aria-pressed="${key===tab}"`)).join('')}</div>`;
  function inventory(s,tab='stock'){
    const role=g.craft(s), b=g.boss(s.level), needs=g.order(s.level,s.role)?.needs;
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
    const upcoming=g.boss(s.level);
    const rows=g.residents.map(p=>{
      const v=s.friends[p.id], loyal=v>=3;
      return `<div class="card ${loyal?'bond':''}">${sprite('neighbor',p.id)}<span>${p.name}<small>${p.trade}</small><small>${loyal?`${v} visits · +4 HP`:`${v} / 3 visits`}</small></span></div>`;
    });
    return `<p><b>${s.baked} orders · ${s.wins} raids cleared</b><br>Each regular adds 4 max HP on their third visit.</p><div class="cards">${rows.join('')}</div>
      <div class="line">${sprite('monster',upcoming.id)}<div>Stage ${(g.chapter(s.level)+1)*10} · ${upcoming.name}<p class="sub">${upcoming.story} ${g.craft(s).goods[upcoming.weak].name} deals double damage.<br><b>${upcoming.trait}:</b> ${upcoming.warning}</p></div></div>`;
  }
  function allies(s){
    const rows=g.allies.map(([name,desc],i)=>{
      const open=i<s.wins, b=g.boss(i*10+10);
      const subtitle=open?desc:`Beat ${b.name}`;
      return button('ally',sprite('monster',i)+`<span>${open?name:'Locked'}<small>${subtitle}</small></span>`,'card',i,
        `aria-pressed="${s.ally===i}" ${!open||s.mode==='fight'?'disabled':''}`);
    });
    return `<p>Each new boss leaves a tiny ally behind. ${s.mode==='fight'?'You can change allies after combat.':'Bring one along for a bonus.'}</p>
      <div class="cards allies">${rows.join('')}</div><p class="sub">${s.ally<0?'Your first ally joins automatically.':`${g.allies[s.ally][0]} is with ${g.craft(s).name}.`}</p>`;
  }
  function journal(s,tab='gear'){
    return tabs('journal',{gear:'Gear',town:'Village',allies:'Allies'},tab)+
      (tab==='allies'?allies(s):tab==='town'?village(s):training(s));
  }
  function menu(s,home,speed,sound,store){
    const role=g.craft(s);
    const row=(title,cmd,label)=>`<div class="line"><b>${title}</b>${button(cmd,label)}</div>`;
    const fs=document.fullscreenEnabled?row('Display','fullscreen',document.fullscreenElement?'Exit fullscreen':'Fullscreen'):'';
    return `<div class="line">${sprite('actor '+(s.role==='baker'?'pippa':'mina'),0)}<div class="name">${role.name} · ${role.job}<small>Stage ${s.level} · ${s.wins} raids cleared</small></div>${button('guide','Guide')}</div>
      <div class="tabs">${button('inventory','Inventory')}${button('journal','Journal')}</div>
      ${row('Shift speed','speed',speed+'×')}${row('Sound effects','sound',sound?'On':'Off')}${fs}
      ${home?'':button('home','Home · switch shops','chunk')}
      <p class="sub">${store?'Saves in this browser.':'Storage unavailable. Session only.'} ${home?'Each shop has its own save.':'Paused while this menu is open.'} · v0.2.0</p>
      ${s.baked||s.progress?button('reset','Reset '+role.name+' only','danger'):''}`;
  }
  function guide(s){
    return `<p><b>One tap starts the shift.</b> Nine villagers arrive each day. Their orders stock the shop for the raid at every tenth stage. The character’s own level comes from XP, not stages.</p>
      <p><b>Watch the street.</b> A throw uses a real item. Every three throws, a burst does 4× damage and shields the next strike. ${g.craft(s).specialty} Near half health the boss summons an echo that catches throws. The shield stops damage, not the boss’s special effect. At low health it attacks faster.</p>
      <p><b>No babysitting.</b> Lose and your stock returns with a rally bonus. Win and leftover goods go to the village for outfit XP. Growth, perks and retries are automatic. Pick favorites in Inventory, or allies and perks in Journal.</p>
      <p><b>While you work.</b> Leave this tab open. Returning catches up to 8 hours of hidden play. Menus, Home and closing the page pause the shift. Use I for Inventory, J for Journal or Esc for Menu.</p>`+button('menu','Back to menu');
  }
  return {perks,button,at,icon,sprite,journal,menu,guide,inventory};
})(bakery);
