// Transient feedback only. Combat timing and rewards come from core/bakery.js.
function feedback(stage,reduced){
  const byId=id=>document.getElementById(id);
  const layer=byId('effects');
  let audio, enabled=false,clearNotice,summary=false;
  function tone(hz, duration=.11){
    if(!enabled||!window.AudioContext||document.hidden)return;
    try{
      audio??=new AudioContext();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      const a=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
      a.type='triangle';a.frequency.value=hz;
      v.gain.setValueAtTime(.05,t);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
      a.connect(v).connect(audio.destination);a.start(t);a.stop(t+duration);
    }catch{enabled=false;}
  }
  function note(message,ms=1550,returned=false){
    if(summary&&!returned)return;
    summary=returned;
    const el=byId('notice');clearTimeout(clearNotice);
    el.textContent=message;el.hidden=false;
    clearNotice=setTimeout(()=>{el.hidden=true;summary=false;},ms);
  }
  function reset(keep=false){
    layer.replaceChildren();
    if(!keep||!summary){summary=false;byId('notice').hidden=true;clearTimeout(clearNotice);}
    for(const el of stage.querySelectorAll('.impact,.strike'))el.classList.remove('impact','strike');
  }
  function flash(id,cls='impact'){
    const el=byId(id);el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
    setTimeout(()=>el.classList.remove(cls),340);
  }
  function pop(label,x){
    const el=document.createElement('b');el.className='pop';el.style.left=x+'%';el.textContent=label;
    layer.append(el);setTimeout(()=>el.remove(),800);
  }
  function flight(index,role,name){
    if(reduced.matches)return;
    const item=document.createElement('i');item.className=`icon ${role==='wood'?'crafts':role} ${name}`;
    item.style.cssText=ledger.at(index,4,4);layer.append(item);setTimeout(()=>item.remove(),600);
  }
  function effect(s,e,oldRank){
    if(e?.type==='open'&&s.receipts[0]?.finished.length){
      note('Built: '+s.receipts[0].finished.map(i=>bakery.projects[i].name).join(', '),2650,true);
    }
    if(!e)return;
    if(e.type==='gather')flight(bakery.craft(s).supplies.indexOf(e.id),s.role,'collect');
    if(e.type==='bake'){
      const rank=bakery.rank(s.xp).level;
      if(s.mode==='work') note((rank>oldRank?`Level ${rank}!  ·  `:'')+`+${e.count} ${bakery.craft(s).goods[e.id].name}  ·  +${e.visit.xp+(bakery.built(s,1)?2:0)} XP`);
      tone(rank>oldRank?840:610);
    }
    if(s.mode==='fight'&&(e.type==='burst'||e.type==='throw')){
      const burst=e.type==='burst',target=e.target==='echo'?'echo':'foe';
      const fight=s.fight;
      flight(8+e.id,s.role,`bolt ${burst?'big':''} ${target==='echo'?'near':''}`);
      if(e.owl){
        flight(12,'wood','owl');
        note(`Owl strike · −${e.owl} direct`,850);
      }
      tone(burst?800:415);
      setTimeout(()=>{
        if(stage.dataset.scene!=='fight'||s.fight!==fight||document.hidden)return;
        flash(target);pop(`${burst?'Burst! ':e.weak?'Weak! ':''}−${e.damage}`,target==='echo'?55:71);
        if(burst) for(let i=0;i<9&&!reduced.matches;i++){
          const spark=document.createElement('i');spark.className='splinter';
          spark.style.cssText=`left:${target==='echo'?55:71}%;--angle:${i*40}deg`;
          layer.append(spark);setTimeout(()=>spark.remove(),490);
        }
      },reduced.matches?0:280);
    }
    if(e.support)note(`${bakery.craft({role:e.support}).name} · ${bakery.help[e.support][0]}!`,1800);
    if(e.chorus)note('Wishlight chorus! −105 · Full heal',1900,true);
    if(e.pulse){flight(12,'coder','bolt pulse');pop('−9',71);}
    if(e.type==='hit'){
      flash('foe','strike');flash('hero');
      if(e.trait&&s.mode==='fight')note(e.trait,850);
      pop(e.blocked?'Blocked!':`−${e.damage}`,27);tone(e.blocked?550:145);
    }
    if(e.type==='raid')tone(180,.35);
    if(s.mode==='won')tone(990,.35);
  }
  function whistle(piece,message){
    note(message,2100);
    const car=document.createElement('span');car.className='rescue';
    car.innerHTML=piece+'<i class="rider loco"></i>';layer.append(car);
    setTimeout(()=>car.remove(),1650);
  }
  return {note,reset,tone,effect,whistle,setSound(value){enabled=value;}};
}