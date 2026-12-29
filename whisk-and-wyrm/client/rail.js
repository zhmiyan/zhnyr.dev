// The album never owns simulation time. The portrait and the exported PNG
// share a single rendering made from the actual, embedded game textures.
function railView(g,ledger){
  const {button,at}=ledger,r=g.rail;
  const piece=id=>`<i aria-hidden="true" class="rider" style="${at(id,4,4)}"></i>`;
  const count=a=>a.filter(Boolean).length;
  const skill=p=>[p.heal?`Heal ${p.heal} HP`:'',p.guard?'Block one hit':'',p.delay?`Delay ${p.delay/1000}s`:''].filter(Boolean).join(' + ');
  const caption=(s,n)=>s.rail.rides[n]?r.riders[n].name:`Seat ${n%4+1}`;
  function album(s,id){
    const a=s.rail,person=r.riders[id],line=r.lines[person.line];
    const first=a.first[id],visits=a.rides[id],power=r.power(s,id),gold=power.gold;
    const active=r.stop(s),booked=a.seat===id,ready=r.complete(s,line.id),lead=a.lead===id;
    const found=line.crew.filter(i=>a.rides[i]).length;
    const tabs=r.lines.map((l,i)=>button('route',['Peach','Sea','Pine','Aurora'][i],
      'route-tab',i,`aria-label="${l.name}" aria-pressed="${i===line.id}"`)).join('');
    const seats=line.crew.map(n=>{
      const v=a.rides[n];
      const tag=a.seat===n?'Booked':a.lead===n?'Lead':v>=3?'Gold':`${v}/3`;
      return button('pass',`${piece(n)}<span>${caption(s,n)}</span><small>${tag}</small>`,
        `seat${v?'':' unmet'}${v>=3?' gilded':''}`,n,`aria-pressed="${n===id}"`);
    }).join('');
    const express=line.id===3;
    const location=express?'All three stops on the day after a festival win.':`Order ${2+line.id*3} on a regular day.`;
    const which=booked?-1:id,allowed=r.canReserve(s,which);
    const action=booked?'Cancel seat':a.seat>=0?'Replace seat':'Reserve once';
    const reserved=a.seat>=0?`Reserved: ${r.lines[r.riders[a.seat].line].name} · ${caption(s,a.seat)}`:
      a.lead>=0?`Conductor: ${r.riders[a.lead].name}`:'Automatic boarding';
    const picture=first?`<img id="postcard" alt="${gold?'Gold card':'Postcard'} from ${person.name} to ${g.craft(s).name}. ${person.letter}" width="1200" height="820">`:
      `<div class="rail-hint">${piece(id)}<h3>${line.name}</h3><span>${location}</span></div>`;
    const lock=express&&!s.star.clears?'Win a festival':!allowed?'On board':action;
    const conductor=lead?'Conducting':!ready?`Meet ${found}/${line.crew.length}`:s.mode==='fight'?'In battle':'Make conductor';
    return `<section class="album" aria-label="Railway album">
      <div class="tally"><b>${count(a.rides)}/15 · ${count(a.rides.map(n=>n>=3))} gold</b><span>${reserved}</span></div>
      <nav class="lines" aria-label="Train lines">${tabs}</nav>
      <div class="rail-scene" data-line="${line.key}">${picture}</div>
      <div class="carriage">${seats}</div>
      <div class="rail-info"><b>${first?person.name:line.name} · ${visits} ${visits===1?'ride':'rides'}</b><span>${skill(power)}</span></div>
      <div class="rail-actions">${button('seat',lock,'plain',id,allowed?'':'disabled')}
        ${button('conduct',conductor,'plain',id,`aria-pressed="${lead}" ${!ready||s.mode==='fight'||lead?'disabled':''}`)}</div>
      ${first?`<a class="plain" id="print-card" aria-disabled="true">Preparing postcard…</a><p class="note">${person.letter} <b>— ${person.name}</b></p>`:''}
      <p class="sub">${first?location+' ':''}Orders 2, 5 and 8 bring passengers. The least frequent rider boards automatically. Reserve one seat to change who comes next on that line.</p>
      <p class="sub">Meet everyone on a line to choose its conductor. They help after the first hit you survive each raid. Three rides turn a passenger’s card gold and strengthen their skill.</p>
      ${express?button('festival','Wishlight Festival'):''}
    </section>`;
  }
  async function texture(el){
    const url=getComputedStyle(el).backgroundImage.match(/^url\(["']?(data:image\/[^"')]+)["']?\)$/);
    if(!url)throw Error('Missing embedded artwork');
    const img=new Image();img.src=url[1];await img.decode();return img;
  }
  function label(c,str,x,y,max,size,ink,font='Nunito'){
    c.fillStyle=ink;c.font=`${font==='Pixel'?700:900} ${size}px ${font}, sans-serif`;c.fillText(str,x,y,max);
  }
  function stamp(c,sheet,cols,rows,n,x,y,size){
    const w=sheet.width/cols,h=sheet.height/rows;
    c.drawImage(sheet,n%cols*w,Math.floor(n/cols)*h,w,h,x,y,size,size);
  }
  function compose(scene,actor,guests,s,id){
    const c=document.createElement('canvas');c.width=1200;c.height=820;
    const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
    const {name,line,letter}=r.riders[id],first=s.rail.first[id],gold=s.rail.rides[id]>=3;
    const maker=g.craft(s).name,item=g.order(first,s.role).name;
    const ink='#361e33',paper='#fff0c6',trim=gold?'#ffbf41':'#16645c';
    ctx.fillStyle=ink;ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle=trim;ctx.fillRect(8,8,1184,804);
    ctx.fillStyle=paper;ctx.fillRect(22,22,1156,776);
    ctx.drawImage(scene,30,30,1140,500);
    stamp(ctx,actor,3,2,3,299,152,336);stamp(ctx,guests,4,4,id,621,214,270);
    ctx.fillStyle=ink;ctx.fillRect(30,30,387,75);
    label(ctx,r.lines[line].name+'  /  '+String(id+1).padStart(2,'0'),51,83,347,48,paper,'Pixel');
    if(gold){ctx.fillStyle=trim;ctx.fillRect(910,30,260,73);label(ctx,'GOLD PASS',938,81,210,43,ink,'Pixel');}
    label(ctx,`To ${maker}, from ${name}`,55,601,689,60,ink,'Pixel');
    label(ctx,`Day ${g.chapter(first)+1}  ·  ${item}`,765,601,370,33,'#8a3832');
    // Balance the two lines, leaving the bottom right free for the postmark.
    ctx.font='900 39px Nunito, sans-serif';
    const words=letter.split(' '),target=ctx.measureText(letter).width*.53;
    let top=words.shift();
    while(words.length>1&&ctx.measureText(top).width<target)top+=' '+words.shift();
    label(ctx,top,55,664,1090,39,ink);label(ctx,words.join(' '),55,712,930,39,ink);
    label(ctx,'WHISK & WYRM    /    CLOUDRAIL EXPRESS',55,771,925,29,'#804232');
    stamp(ctx,guests,4,4,15,1020,686,105);
    return c.toDataURL('image/png');
  }
  async function print(s,id){
    const photo=document.getElementById('postcard'),a=document.getElementById('print-card');
    if(!photo||!a)return;
    try{
      const [scene,hero,riders]=await Promise.all([texture(photo.parentNode),texture(document.getElementById(s.role+'-art')),
        texture(document.querySelector('.carriage i')),document.fonts.load('700 60px Pixel'),document.fonts.load('900 39px Nunito')]);
      if(!photo.isConnected)return;
      photo.src=compose(scene,hero,riders,s,id);await photo.decode();
      if(!photo.isConnected)return;
      a.download=`Cloudrail-${g.craft(s).name}-${r.riders[id].name}${s.rail.rides[id]>=3?'-gold':''}.png`;
      a.href=photo.src;a.removeAttribute('aria-disabled');a.textContent='Save postcard · PNG';
    }catch{a.textContent='Postcard unavailable · reopen to retry';}
  }
  return {piece,skill,album,print};
}