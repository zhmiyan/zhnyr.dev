const $=s=>document.querySelector(s);
const body=document.body, state=body.dataset, canvas=$('canvas'), audio=$('audio');
const play=$('#play'),toggle=$('#toggle'),sound=$('#sound'),full=$('#full'),seek=$('#seek');
const portrait=matchMedia('(max-aspect-ratio:1/1)'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const surface=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a};
const timecode=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
let visible=0,frame,wasm,handle,timer,last=-1,detail=72,maxDetail=100,avg=0,samples=0;
let transport=false,silent=false,origin=0,position=0,dragging=false,prior=false;
function fail(error){
 cancelAnimationFrame(handle);audio.pause();state.state='error';
 $('#error').hidden=false;$('#error').textContent='This browser couldn’t open the live film. The video edition has the same pictures and sound.';
 console.error(error);
}
function wake(){
 clearTimeout(timer);body.classList.remove('cinema');
 if(transport&&!dragging)timer=setTimeout(()=>body.classList.add('cinema'),2050);
}
function resize(){
 const screenW=document.documentElement.clientWidth,screenH=document.documentElement.clientHeight;
 const windowW=Math.min(.94*screenW,.53*screenH)*16/9;
 visible=portrait.matches?Math.min(1,screenW/windowW):0;
 const w=visible?windowW:$('#picture').getBoundingClientRect().width;
 maxDetail=Math.min(104,Math.max(42,Math.ceil(w*devicePixelRatio/16)));
 const u=Math.max(80,maxDetail);canvas.width=u*16;canvas.height=u*9;
 detail=Math.min(maxDetail,detail);
 if(!frame)return;
 if(['ready','loading'].includes(state.state))frame(0,maxDetail,false,false,true);
 else present(position,true);
}
function present(t,hq=false){
 t=Math.min(wasm.duration(),Math.max(0,t));position=t;
 const start=performance.now();
 const data=frame(t,hq?maxDetail:detail,visible,reduce.matches);
 let ms=performance.now()-start;
 if(!hq&&wasm.dissolve(t)===0){
  avg=samples?avg*.84+ms*.16:ms;
  if(++samples>=12){
   if(avg>34)detail=Math.max(38,detail-9);
   else if(avg<19)detail=Math.min(maxDetail,detail+4);
   samples=0;
  }
 }
 const tc=timecode(t),year=wasm.year(t);
 if($('#line').textContent!==data.say)$('#line').textContent=data.say;
 $('#line').style.opacity=data.opacity;
 state.year=String(year);state.frame=t.toFixed(3);
 $('#era').textContent=year;$('#clock').textContent=tc;
 if(!dragging)seek.value=String(t);
 seek.setAttribute('aria-valuetext',`${tc}, Earth ${year}`);
 $('#rail').style.setProperty('--progress',100*t/wasm.duration()+'%');
}
function tick(){
 if(!transport)return;
 try{
  const t=silent?(performance.now()-origin)/1000:audio.currentTime;
  if(t>=wasm.duration()||(!silent&&audio.ended)){finish();return;}
  if(Math.floor(t*24)!==last){last=Math.floor(t*24);present(t);}
  handle=requestAnimationFrame(tick);
 }catch(e){fail(e)}
}
function setTransport(v){
 transport=v;state.state=v?'playing':'paused';
 toggle.setAttribute('aria-label',v?'Pause':'Resume');wake();
}
function run(){
 if(!wasm||state.state==='error'||state.state==='loading')return;
 if(state.state==='ended'||position>=wasm.duration()||state.state==='ready')position=0;
 if(transport)return;
 play.blur();last=-1;origin=performance.now()-position*1000;setTransport(true);
 if(!silent){
  if(Math.abs(audio.currentTime-position)>.04)audio.currentTime=position;
  audio.play().catch(e=>{
   if(!transport||e.name==='AbortError')return;
   silent=true;origin=performance.now()-position*1000;
   audio.muted=true;sound.setAttribute('aria-pressed','true');sound.setAttribute('aria-label','Retry sound');
  });
 }
 tick();
}
function pause(){
 if(!transport)return;
 setTransport(false);cancelAnimationFrame(handle);audio.pause();present(position,true);
}
function finish(){
 if(!transport)return;
 cancelAnimationFrame(handle);audio.pause();setTransport(false);
 state.state='ended';present(wasm.duration(),true);play.querySelector('strong').textContent='Replay';
}
function jump(t){
 t=Math.max(0,Math.min(wasm.duration(),t));last=-1;
 if(!silent)audio.currentTime=t;
 origin=performance.now()-t*1000;
 present(t,!transport&&!dragging);wake();
}
function flip(){if(transport)pause();else run()}
function mute(){
 if(silent){
  const resume=transport;if(resume)pause();silent=false;audio.muted=true;if(resume)run();
 }
 audio.muted=!audio.muted;sound.setAttribute('aria-pressed',String(audio.muted));sound.setAttribute('aria-label',audio.muted?'Unmute':'Mute');wake();
}
async function expand(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{full.hidden=true}
 wake();
}
function stopScrub(){if(!dragging)return;dragging=false;if(prior)run();else present(position,true);wake()}
async function init(){
 const media=JSON.parse($('#media').textContent);$('#media').remove();
 audio.src='data:audio/mpeg;base64,'+media.score;
 const code=Uint8Array.from(atob(media.wasm),ch=>ch.charCodeAt(0));
 const result=await WebAssembly.instantiate(code,{});
 wasm=result.instance.exports;
 const loaded=paintings.map(name=>{const image=new Image();image.src='data:image/webp;base64,'+media[name];return image});
 await Promise.all([loaded[0].decode(),document.fonts.load('600 72px Cormorant'),document.fonts.load('600 18px Plex')]);
 const reader=surface(1664,936).getContext('2d',{willReadFrequently:true});
 frame=makeFilm(wasm,canvas.getContext('2d',{alpha:false}),surface,(id,dest)=>{
  reader.drawImage(loaded[id],0,0);dest.set(reader.getImageData(0,0,1664,936).data);
 });
 resize();
 await Promise.all(loaded.slice(1).map(img=>img.decode()));
 for(const [i,at] of [[1,25.5],[2,54.5],[3,87.5]]){
  const tick=document.createElement('i');tick.style.left=at/wasm.duration()*100+'%';tick.title=String(dates[i][2]);$('#track').append(tick);
 }
 document.querySelectorAll('button').forEach(b=>b.addEventListener('click',e=>{if(e.detail)b.blur()}));
 play.onclick=run;toggle.onclick=flip;sound.onclick=mute;full.onclick=expand;full.hidden=!document.fullscreenEnabled;
 audio.onended=finish;
 canvas.addEventListener('click',e=>{
  if(state.state==='ready'||state.state==='ended')return;
  if(e.pointerType==='touch'||matchMedia('(pointer:coarse)').matches){wake();return;}
  flip();
 });
 seek.onpointerdown=()=>{dragging=true;prior=transport;if(transport)pause()};
 seek.oninput=()=>jump(+seek.value);
 seek.onchange=stopScrub;seek.onpointercancel=stopScrub;seek.onlostpointercapture=stopScrub;
 window.addEventListener('pointerup',e=>{if(dragging){stopScrub();seek.blur()}});
 document.addEventListener('fullscreenchange',()=>full.setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Fullscreen'));
 document.addEventListener('pointermove',wake,{passive:true});document.addEventListener('pointerdown',wake,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){prior=false;pause()}});
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Tab'){wake();return;}
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();flip();return;}
  if(e.key==='m'||e.key==='M')mute();
  if(e.key==='f'||e.key==='F')expand();
  if(['playing','paused'].includes(state.state)&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
   e.preventDefault();jump(e.key==='Home'?0:e.key==='End'?wasm.duration():position+(e.key==='ArrowRight'?5:-5));
  }
 });
 window.addEventListener('resize',resize);reduce.addEventListener('change',resize);
 state.state='ready';play.disabled=false;
}
init().catch(fail);
