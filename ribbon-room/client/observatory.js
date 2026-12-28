import {lights, plot, skyOf, starlight} from '../core/stars.js';
import {decode} from '../core/studio.js';

// The slide, projection and souvenir all use the same player-authored geometry.
export function drawSky(ctx,sky,tint,x,y,w,h,phase=1) {
  const points=sky.points.map(i=>[x+lights[i][0]*w/100,y+lights[i][1]*h/100]);
  if (!points.length) return;
  const path=sky.closed ? [...points,points[0]] : points;
  const reached=phase*(path.length-1);
  const unit=Math.min(w/1000,h/600);
  ctx.save();
  ctx.lineCap='round'; ctx.lineJoin='round';ctx.shadowColor=tint;
  ctx.lineWidth=4*unit; ctx.strokeStyle=tint; ctx.shadowBlur=10*unit;
  ctx.beginPath();ctx.moveTo(...path[0]);
  for (let i=1;i<path.length;i++) {
    const t=Math.min(1,reached-i+1);
    if(t<=0) break;
    const [a,b]=path[i-1];
    ctx.lineTo(a+(path[i][0]-a)*t,b+(path[i][1]-b)*t);
  }
  ctx.stroke();
  ctx.font=`${Math.round(60*unit)}px Button, sans-serif`;
  ctx.textAlign='center';ctx.textBaseline='middle';
  points.forEach(([px,py],index)=>{
    if(index>reached) return;
    ctx.shadowBlur=20*unit;ctx.fillStyle=tint;
    ctx.fillText('✦',px,py);ctx.fillText('✦',px,py);
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(px,py,6*unit,0,Math.PI*2);ctx.fill();
  });
  ctx.restore();
}

function chartCanvas(el,tint) {
  const canvas=Object.assign(el('canvas','skyMap'),{width:1200,height:720});
  canvas.dataset.tint=tint;
  return canvas;
}

export function traceSky({act,run,el,button,control,back,step,draft,save}) {
  const points=draft ? [...draft.points] : [];
  let closed=draft?.closed ?? false;
  const tint=starlight(decode(run.outfit));
  const maker=el('section','starDesk');
  maker.style.setProperty('--tint',tint);
  const board=el('div','starBoard');
  const canvas=chartCanvas(el,tint);
  const ctx=canvas.getContext('2d');
  board.append(canvas);
  const panel=el('div','starPanel');
  const count=el('p','starCount');
  count.setAttribute('aria-live','polite');
  const field=Object.assign(el('input'),{id:'chart-name',maxLength:24,placeholder:'Our little sky',autocomplete:'off'});
  field.value=draft?.name ?? '';
  const name=el('label','skyLabel','Name your constellation');
  name.htmlFor=field.id;
  const undo=control('erase-star','Undo',()=>{points.pop(); closed=false;redraw();},'ghost','undo-2');
  const clear=control('clear-chart','Clear',()=>{points.length=0;closed=false;redraw();},'ghost');
  const loop=control('loop','Close loop',()=>{closed=!closed;redraw();},'ghost');
  const give=control('project','Light the dome',()=>{
    const token=plot(points,field.value,closed);
    if(token) step(token);
  });
  const nodes=lights.map(([x,y],i)=>{
    const b=button('',()=>{
      const pos=points.indexOf(i);
      if(pos===0 && points.length>=3) closed=!closed;
      else if(pos!==-1){ points.splice(pos,1);closed=false; }
      else if(points.length<8) { points.push(i);closed=false; }
      redraw();
    },'skyNode');
    b.dataset.light=i;
    b.style.left=x+'%'; b.style.top=y+'%';
    board.append(b);
    return b;
  });
  function redraw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    drawSky(ctx,{points,closed},tint,0,0,canvas.width,canvas.height);
    nodes.forEach((b,i)=>{
      const pos=points.indexOf(i);
      b.textContent=pos===-1?'✦':String(pos+1);
      b.setAttribute('aria-pressed',pos!==-1);
      b.setAttribute('aria-label',`Star ${i+1}`+(pos===-1?'':`, point ${pos+1}`));
      b.disabled=pos===-1 && points.length>=8;
    });
    undo.disabled=clear.disabled=!points.length;
    loop.disabled=points.length<3;
    loop.setAttribute('aria-pressed',closed);
    loop.textContent=closed?'Open loop':'Close loop';
    count.textContent=points.length+' / 8 stars   ·   '+(points.length<3?'Choose at least 3':closed?'Loop closed':'Open path');
    give.disabled=!plot(points,field.value,closed);
    save({points:[...points],name:field.value,closed});
  }
  field.oninput=redraw;
  field.enterKeyHint='done';
  field.onkeydown=event=>{ if (event.key==='Enter' && !event.isComposing) field.blur(); };
  const tools=el('div','starTools');tools.append(undo,clear,loop);
  panel.append(el('h2','','Thread the stars'),el('p','skyTip','Tap stars in order. Join the ends to make a promise, or leave room for another night.'),
    count,tools,name,field,give);
  const exit=control('cancel-chart','Back',back,'ghost');
  maker.append(exit,board,panel);act.replaceChildren(maker);
  redraw();exit.focus({preventScroll:true});
}

export function revealSky({act,run,el,control,back,step}) {
  const sky=skyOf(run);
  const tint=starlight(decode(run.outfit));
  const canvas=chartCanvas(el,tint);
  canvas.dataset.points=sky.points.join(',');
  const ctx=canvas.getContext('2d');
  const stage=el('div');stage.id='projection';
  const label=el('h2','skyName',sky.name);
  const go=control('next','Continue',()=>step('next'),'storyAction');
  stage.append(canvas,el('div','eyebrow','Our constellation'),label,go,control('back-line','Redraw',back,'ghost'));
  act.replaceChildren(stage);
  const paint=p=>{
    ctx.clearRect(0,0,canvas.width,canvas.height);
    drawSky(ctx,sky,tint,0,0,canvas.width,canvas.height,p);
  };
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) paint(1);
  else {
    const started=performance.now();
    function tick(t) {
      if(!canvas.isConnected) return;
      const phase=Math.max(0,Math.min(1,(t-started)/1500));
      paint(phase);
      if(phase<1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
}
