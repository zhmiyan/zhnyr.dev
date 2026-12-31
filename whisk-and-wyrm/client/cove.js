// A view of the running shift. Only core/tide records rescues and earns unlocks.
function coveView(g,ledger,stage,reduced){
  const t=g.tide,$=id=>document.getElementById(id),{button,at}=ledger;
  const view=$('tank'),canvas=$('aquarium'),ctx=canvas.getContext('2d',{alpha:false});
  const sprite=id=>`<i class="fin" aria-hidden="true" style="${at(id,6,3)}"></i>`;
  const prop=id=>id===-1?'':`<i class="treasure" aria-hidden="true" style="${at(id,4,3)}"></i>`;
  const check=(yes,lock=false)=>`aria-pressed="${yes}" ${lock?'disabled':''}`;
  const zones=(s,cmd,zone)=>'<div class="dive-tabs">'+t.waters.map((p,i)=>button(cmd,p,'plain',i,
    check(i===zone,cmd==='water'&&!t.open(s,i)))).join('')+'</div>';
  const locked=['','Win a raid to explore Rose Ruins.','Win six raids to explore Star Deep.'];
  const clue=['Hatch a wyrmling','Meet a passenger on each regular train line','Win the Wishlight Festival'];
  const hint=i=>`${clue[i]} and meet all five smaller residents here.`;
  function guide(s,id){
    const v=s.tide,p=t.creatures[id],i=p.zone,seen=v.seen[id],open=t.open(s,i),pinned=v.pins.includes(id);
    const line=t.creatures.slice(i*6,i*6+6).map(({id:n,name})=>button('species',sprite(n),
      'specimen'+(!v.seen[n]?' mystery':''),n,check(id===n)+` aria-label="${v.seen[n]?name:'Unknown seat '+(n%6+1)}"`)).join('');
    const focus=v.route===i,full=v.pins.length===8&&!pinned;
    const tip=!open?locked[i]:seen?p.note:p.giant?hint(i):`Let the crew explore ${t.waters[i]} to find this swimmer.`;
    return zones(s,'zone',i)+`<div class="water-art portrait-fin${seen?'':' mystery'}" data-water="${i}">
      ${sprite(id)}<div><b>${seen?p.name:p.giant?'Guardian':'Unseen'}</b><span>${seen?p.kind:t.waters[i]}</span></div></div>
      <div class="six-fins">${line}</div><div class="reef-stat"><b>${seen?`${seen} ${seen===1?'rescue':'rescues'}`:'Not yet found'}</b>
      <span>${seen>=3?'Pearl glow':`${seen}/3 · Pearl glow`}</span></div>
      <p>${tip}</p><div class="dive-tabs">
      ${button('favourite',pinned?'Unpin':full?'Pins full':'Pin in tank','plain',id,check(pinned,!seen||full))}
      ${button('diver',focus?'Explore all':'Search here','plain',focus?-1:i,check(focus,!open))}</div>
      <p class="sub">Search: ${t.waters[v.route]||'All open waters'} · ${v.pins.length}/8 pinned. Recent rescues fill the free places. Your first order brings a swimmer, then every third order brings another. Three rescues give that species a glow.</p>`;
  }
  function design(s,slot){
    const a=s.tide;
    const floor=a.bed.map((id,k)=>button('floor',prop(id)+`<b>${['Left','Middle','Right'][k]}</b>`,
      'tank-slot',k,check(k===slot)+` aria-label="${['Left','Middle','Right'][k]} · ${t.treasures[id]||'Empty'}"`)).join('');
    const choices=t.treasures.map((name,k)=>button('place',prop(k)+`<span>${t.owned(s,k)?name:t.costs[k]+' species'}</span>`,
      'trinket',k,check(k===a.bed[slot],!t.owned(s,k))+` aria-label="${name} · ${t.costs[k]} species"`)).join('');
    return zones(s,'water',a.water)+`<div class="water-art positions" data-water="${a.water}">${floor}</div>
      <p>Tap a spot, then a treasure. Placed pieces swap spots. The view won’t change your search.</p>
      <div class="curios">${choices}</div><div class="dive-tabs">${button('emptySpot','Clear spot')}${button('resetBed','Auto design')}</div>`;
  }
  function wardens(s){
    const cards=t.guardians.map((id,i)=>{
      const found=s.tide.seen[id],selected=id===s.tide.guard;
      return button('guardian',`<span class="guardian-pic water-art${found?'':' mystery'}" data-water="${i}">${sprite(id)}</span>
        <span><b>${t.creatures[id].name} ${selected?'✓':''}</b><small>${found?t.gifts[i]:hint(i)}</small></span>`,
        'warden',id,check(selected,!found||s.mode==='fight'));
    }).join('');
    return `<p>One guardian helps at the start of the final rush if the boss is still standing. Your first guardian joins automatically.</p>${cards}
      <p class="sub">${s.mode==='fight'?'Finish this battle before switching.':'Choose any rescued guardian before battle.'} The call never spends your stock.</p>`;
  }
  function page(s,home,tab,id,slot){
    const tabs=['Guide','Design','Guardians'].map((label,i)=>{
      const key=['guide','design','guardian'][i];return button('coveTab',label,'plain',key,check(tab===key));
    }).join('');
    return `<section class="cove-page"><div class="reef-stat"><b>${t.known(s)}/18 found</b><span>${g.total(s.tide.seen)} rescues</span></div>
      ${button('dive',home?'Play & dive':active?'Back to tank':'Visit tank','chunk primary')}
      <nav aria-label="Cove guide" class="dive-tabs">${tabs}</nav>
      ${tab==='guide'?guide(s,id):tab==='design'?design(s,slot):wardens(s)}</section>`;
  }
  // Use the same textures in the guide and the live, pixel-exact PNG export.
  let active=false,loaded=false,latest=null,food=null,frame=-1,group=[],previous='';
  const paths=new Map();
  const art=[];
  async function load(){
    const css=getComputedStyle(stage);
    for(const name of ['shoal','trinkets','sunreef','ruins','stardeep']){
      const img=new Image();img.src=css.getPropertyValue('--'+name).match(/url\(["']?(data:image\/[^"')]+)/)[1];art.push(img);
    }
    await Promise.all(art.map(img=>img.decode()));loaded=true;canvas.dataset.ready='yes';redraw();
  }
  function toggle(value){
    if(value===active)return;
    paths.clear();active=value;frame=-1;food=null;previous='';latest=null;
    view.hidden=!value;view.classList.remove('glass');stage.classList.toggle('diving',value);$('shift').inert=value;
    if(value){
      if(!art.length)load().catch(()=>{$('rescue-status').textContent='Unable to load the reef. Return to the shop and reload.';});
      $('sea-back').focus({preventScroll:true});
    }
  }
  function quiet(){
    if(!active)return;
    const hidden=view.classList.toggle('glass');
    (hidden?canvas:$('hide-tank')).focus({preventScroll:true});
  }
  function sprinkle(x,y){
    if(view.classList.contains('glass')){quiet();return;}
    if(!active||!latest||view.hidden||$('panel').open)return;
    food={x:Math.max(.14,Math.min(.86,x)),y:Math.max(.23,Math.min(.68,y)),start:latest.time};redraw();
  }
  canvas.addEventListener('click',e=>{
    const box=canvas.getBoundingClientRect();sprinkle((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height);
  });
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();sprinkle(.5,.41);}
  });
  function stamp(layer,id,x,y,size,flip=false){
    const cols=layer===0?6:4,src=art[layer],w=src.width/cols;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));if(flip)ctx.scale(-1,1);
    ctx.drawImage(src,id%cols*w,Math.floor(id/cols)*w,w,w,-size/2,-size/2,size,size);ctx.restore();
  }
  function paint(s,time){
    const a=s.tide,w=canvas.width,h=canvas.height,u=Math.min(w,h),t0=reduced.matches?0:time/1000;
    const bg=art[2+a.water],scale=Math.max(w/bg.width,h/bg.height);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(bg,(w-bg.width*scale)/2,(h-bg.height*scale)/2,bg.width*scale,bg.height*scale);
    // Small air columns, deliberately behind the swimming layer.
    ctx.lineWidth=Math.max(1,u*.002);ctx.strokeStyle='#ccffff77';
    for(let j=0;j<26;j++){
      const y=1-(j*.391+t0*(.043+j%5*.004))%1;
      ctx.beginPath();ctx.arc(w*(.06+(j%6)*.175)+Math.sin(t0+j)*u*.022,y*h,u*(.003+.002*(j%4)),0,Math.PI*2);ctx.stroke();
    }
    for(const [j,id] of a.bed.entries())if(id>=0){
      const size=u*(w<h?.25:.21);stamp(1,id,w*(.21+.29*j),h*(w<h?.82:.88)-size*.5,size);
    }
    const delta=food?(time-food.start)/1000:10;
    if(delta>=3.8)food=null;
    const gather=food?Math.max(0,Math.min(1,(delta+.05)*1.15,(3.8-delta)*.7)):0;
    canvas.dataset.school=food?'gather':'swim';
    if(food){
      ctx.fillStyle='#ffce68';
      for(let i=0;i<9;i++){
        const d=u*.014*(1-delta/4);
        ctx.fillRect(food.x*w+Math.sin(i*13)*u*.054,food.y*h+((i%4)*.011+delta*.022)*u,d,d);
      }
    }
    const portrait=h>w;
    group.forEach((id,j)=>{
      const giant=t.creatures[id].giant,glow=a.seen[id]>=3;
      const length=group.length,cols=length<3?1:portrait?2:Math.min(4,Math.ceil(length/2));
      const rows=Math.ceil(length/cols),row=Math.floor(j/cols),lastRow=Math.min(cols,length-row*cols);
      const step=t0*(.46+id%5*.056)+id*2.41+j*1.38;
      const dx=Math.sin(step)*.225;
      // Separate cruising depths. Keep each resident moving continuously when
      // the school gains a new member or a returning fish changes its spot.
      const x0=.5+((j%cols+.5+dx)/lastRow-.5)*.85;
      const offset=Math.sin(j*2.19+id*.31+t0*.47)*(portrait?.027:.069);
      const y0=.435+((row+.5)/rows-.5)*.53+offset+.021*Math.sin(step*1.67);
      const angle=Math.PI*2*j/length+.27*t0,radius=u*(length<4?.125:.2);
      const destX=x0*(1-gather)+gather*((food?.x||0)+Math.cos(angle)*radius/w);
      const destY=y0*(1-gather)+gather*((food?.y||0)+Math.sin(angle)*radius*.76/h+delta*u*.02/h);
      const prev=paths.get(id),dt=prev?time-prev.time:0;
      const ease=!prev||reduced.matches||dt<0||dt>900?1:1-Math.exp(-dt/(food?100:310));
      const px=prev?prev.x+(destX-prev.x)*ease:destX,py=prev?prev.y+(destY-prev.y)*ease:destY;
      const x=px*w,y=py*h;
      const flip=prev&&Math.abs(px-prev.x)>.0001?px<prev.x:prev?.flip??Math.cos(step)<0;
      paths.set(id,{x:px,y:py,time,flip});
      const dim=giant?.294:length<3?.245:.147+id%4*.011;
      const size=Math.round(u*dim*(1+.026*Math.sin(step*3)));
      if(glow){ctx.shadowColor='#fff1a7';ctx.shadowBlur=u*.009;}
      stamp(0,id,x,y,size,flip);ctx.shadowBlur=0;
      if(glow){
        const star=Math.round(u*(.005+.004*Math.abs(Math.sin(step*1.7))));
        ctx.fillStyle='#fff7cd';ctx.fillRect(x-size*.38-star*1.5,y-size*.34,3*star,star);
        ctx.fillRect(x-size*.38-star*.5,y-size*.34-star,star,3*star);
      }
    });
  }
  function redraw(){if(latest&&active&&!view.hidden){frame=-1;draw(latest.s,false,latest.time);}}
  function draw(s,home,time){
    if(home&&active)toggle(false);
    if(!active)return;
    view.hidden=s.mode==='won'&&s.star.active;$('shift').inert=true;
    latest={s,time};if(view.hidden)return;
    const k=[s.level,s.mode,s.tide.water,s.tide.pins.join(','),s.tide.bed.join(','),s.tide.route].join('/');
    const changed=k!==previous;
    if(changed){
      previous=k;group=t.school(s);canvas.dataset.fish=group.join(',');canvas.dataset.water=s.tide.water;
      $('reef-name').textContent=t.waters[s.tide.water];$('found').textContent=`${t.known(s)}/18 found`;
      const last=t.creatures[s.tide.recent[0]],wait=t.left(s);
      $('rescue-status').textContent=last?`${last.name} · ${s.tide.seen[last.id]>=3?'Pearl glow':last.kind}`:'First rescue in 1 order';
      const job=s.mode==='work'?`Order ${s.level%10}/9`:s.mode==='fight'?'Raiding':s.mode==='won'?'Victory':s.mode==='lost'?'Retry':'At the gate';
      $('reef-shift').textContent=`${job} · ${last?`Next in ${wait} ${wait===1?'order':'orders'}`:'Shop open'}`;
      $('reef-progress').dataset.phase=s.mode;
    }
    const fraction=s.mode==='work'?s.progress/g.work(s).length:s.mode==='fight'?1-s.fight.hp/s.fight.max:1;
    $('reef-progress').dataset.progress=Math.floor(100*fraction);
    $('reef-progress').firstChild.style.transform=`scaleX(${fraction})`;
    if(!loaded)return;
    const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
    const scale=Math.min(1600/Math.max(w,h),Math.max(1,960/Math.max(w,h)));
    const width=Math.round(w*scale),height=Math.round(h*scale);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;frame=-1;}
    if(!changed&&frame>=0&&(reduced.matches&&!food||time-frame<38))return;
    frame=time;paint(s,time);
  }
  window.addEventListener('resize',redraw);
  function photo(s){
    if(!loaded)return '<p>The glass is clearing. Try again in a moment.</p>';
    const name=`Tideglass-${g.craft(s).name}-${t.waters[s.tide.water].replace(' ','-')}.png`;
    return `<img id="reef-photo" src="${canvas.toDataURL('image/png')}" alt="${g.craft(s).name}’s aquarium in ${t.waters[s.tide.water]}">
      <a id="save-reef" class="plain" download="${name}">Save photo · PNG</a>`;
  }
  function call(id){
    const el=document.createElement('span');el.className='current-call';el.innerHTML=sprite(id);
    $('effects').append(el);setTimeout(()=>el.remove(),1500);
  }
  return {page,toggle,draw,quiet,photo,call,active:()=>active};
}