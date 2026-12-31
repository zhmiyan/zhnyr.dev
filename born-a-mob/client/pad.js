export function controller(){
 const keys=new Set();let id=null,u=0,v=0,dash=false,slam=false,decoy=false;
 const down=(a,b)=>+(keys.has(a)||keys.has(b));
 return {keys,
  get pointer(){return id},get thumb(){return [u,v]},
  drag(pid,x,z){if(id!==null&&id!==pid)return;id=pid;
   const length=Math.hypot(x,z);const r=Math.max(37,length);u=length>4?x/r:0;v=length>4?z/r:0},
  release(pid){if(pid===id){u=v=0;id=null}},
  press(name){if(name==='dash')dash=true;if(name==='slam')slam=true;if(name==='decoy')decoy=true},
  sample(){const x=u+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
   const z=v+down('KeyS','ArrowDown')-down('KeyW','ArrowUp');const mag=Math.max(1,Math.hypot(x,z));
   const out={x:x/mag,z:z/mag,dash,slam};if(decoy)out.decoy=true;dash=slam=decoy=false;return out},
  reset(){keys.clear();u=v=0;id=null;dash=slam=decoy=false}
 };
}
export function wire(playing,escape,wild=()=>false){
 const pad=controller(),$=id=>document.getElementById(id),stick=$('stick'),field=$('field');let anchor;
 const keyAction={Space:'dash',ShiftLeft:'dash',ShiftRight:'dash',KeyE:'slam',KeyJ:'slam'};
 function show(){const [x,y]=pad.thumb;stick.firstElementChild.style.transform=`translate(${x*31}px,${y*31}px)`}
 function end(e){pad.release(e.pointerId);show()}
 function move(e){if(pad.pointer!==e.pointerId||!playing())return;
  pad.drag(e.pointerId,e.clientX-anchor.x,e.clientY-anchor.y);show()}
 field.addEventListener('pointerdown',e=>{
  if(!playing()||e.target.closest('button')||pad.pointer!==null||e.button!==0)return;
  if(wild()&&field.dataset.mode!=='paper'&&!e.target.closest('#stick')&&(e.pointerType==='mouse'||e.clientX>innerWidth*.42))return;
  e.preventDefault();const b=stick.getBoundingClientRect();
  anchor=e.target.closest('#stick')?{x:b.x+b.width/2,y:b.y+b.height/2}:{x:e.clientX,y:e.clientY};
  field.setPointerCapture(e.pointerId);pad.drag(e.pointerId,0,0);move(e);
 });
 field.addEventListener('pointermove',move);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])field.addEventListener(event,end);
 for(const name of ['dash','slam','decoy']){
  const button=$(name);
  button.addEventListener('pointerdown',e=>{if(e.button!==0||!playing())return;e.preventDefault();pad.press(name)});
  button.addEventListener('click',e=>{if(!e.detail&&playing())pad.press(name)});
 }
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Escape'||(playing()&&e.code==='KeyP')){if(!e.repeat)escape();e.preventDefault();return}
  if(!playing())return;
  if(wild()&&e.code==='KeyE')return;
  if(wild()&&e.code==='KeyF'){e.preventDefault();if(!e.repeat)pad.press('decoy');return}
  if(keyAction[e.code]){e.preventDefault();if(!e.repeat)pad.press(keyAction[e.code])}
  else if(/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(e.code)){e.preventDefault();pad.keys.add(e.code)}
 });
 window.addEventListener('keyup',e=>pad.keys.delete(e.code));
 return {sample:pad.sample,reset(){pad.reset();show()}};
}
