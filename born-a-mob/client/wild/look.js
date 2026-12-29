import {terrain} from '../../core/country.js';
import {clamp} from '../feel.js';
export function relative(l,keys){const c=Math.cos(l.yaw),s=Math.sin(l.yaw);return {...keys,x:keys.x*c-keys.z*s,z:keys.x*s+keys.z*c}}
export function aim(cam,s,aspect){
 const {zoom,yaw,pitch}=s.land,p=s.player,dx=Math.sin(yaw),dz=-Math.cos(yaw);
 const y=terrain(p.x,p.z),dist=zoom*Math.cos(pitch);
 cam.position.set(p.x-dx*dist,y+(zoom?1.4:1.02)+zoom*Math.sin(pitch),p.z-dz*dist);
 cam.position.y=Math.max(cam.position.y,terrain(cam.position.x,cam.position.z)+.8);
 const tilt=zoom?pitch-.06:pitch-.32;
 cam.rotation.order='YXZ';cam.rotation.set(-tilt,-yaw,0,'YXZ');
 cam.fov=aspect<.85?73:60;cam.near=.055;cam.far=240;cam.aspect=aspect;cam.updateProjectionMatrix();cam.updateMatrixWorld();
}
export function lookControls(field,state,refresh){
 let drag,pending=0,wanted=false,warp;
 const land=()=>state()?.land,can=()=>land()&&field.dataset.mode!=='paper';
 const turn=(dx,dy)=>{if(!can())return;const l=land();l.yaw+=dx*.0045;l.pitch=clamp(l.pitch+dy*.003,.12,1.03)};
 const lock=e=>{
  if(!can()||!field.requestPointerLock||document.pointerLockElement||pending)return;
  wanted=true;pending=1;warp=e?[e.clientX,e.clientY]:null;
  try{field.requestPointerLock()?.catch(()=>{pending=0})}catch{pending=0}
 };
 function release(){drag=null;wanted=false;warp=null;if(document.pointerLockElement===field)document.exitPointerLock()}
 document.addEventListener('pointerlockerror',()=>{pending=0});
 document.addEventListener('pointerlockchange',()=>{
  pending=0;drag=null;if(document.pointerLockElement===field&&(!wanted||!can()))release();
  if(!document.pointerLockElement)wanted=false;refresh();
 });
 field.addEventListener('pointerdown',e=>{
  if(!can()||e.target.closest('button,#stick')||drag||e.button!==0||document.pointerLockElement)return;
  if(e.pointerType!=='mouse'&&e.clientX<=innerWidth*.42)return;
  e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  field.setPointerCapture(e.pointerId);if(e.pointerType==='mouse')lock(e);
 });
 field.addEventListener('pointermove',e=>{
  if(document.pointerLockElement||drag?.id!==e.pointerId)return;
  turn(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
 });
 for(const key of ['pointerup','pointercancel','lostpointercapture'])field.addEventListener(key,e=>{if(e.pointerId===drag?.id)drag=null});
 document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement!==field)return;
  const a=warp;warp=null;if(a&&e.movementX===-a[0]&&e.movementY===-a[1])return;
  turn(e.movementX,e.movementY);
 });
 field.addEventListener('wheel',e=>{
  if(!can())return;e.preventDefault();const l=land();
  l.zoom=clamp(l.zoom+Math.sign(e.deltaY)*1.5,0,12);if(l.zoom<1)l.zoom=0;
 },{passive:false});
 return {release,lock,cycle(){if(can())land().zoom=land().zoom===0?7:0},turn};
}
