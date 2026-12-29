import * as T from 'three';
import {EffectComposer,EffectPass,RenderPass} from 'postprocessing';
import {createGarden} from './garden.js';
import {createActors} from './actors.js';
import {rig} from './camera.js';
import {bursts} from './bursts.js';
import {lens} from './lens.js';
import {createInk,loadArt} from './ink.js';
import {impact} from './feel.js';
import {createField} from './wild/view.js';
import {markers} from './wild/markers.js';

function shadows(scene){
 const g=new T.CircleGeometry(1,18);g.rotateX(-Math.PI/2);
 const mat=new T.MeshBasicMaterial({color:0x102026,transparent:true,opacity:.37,depthWrite:false});
 const mesh=new T.InstancedMesh(g,mat,64),m=new T.Matrix4();mesh.frustumCulled=false;scene.add(mesh);
 return s=>{let n=0;for(const a of [s.player,...s.allies,...s.enemies]){
  if(n===64)break;mesh.setMatrixAt(n++,m.makeScale(a.r*1.13,1,a.r*.83).setPosition(a.x+.08,.035,a.z+.05));
 }mesh.count=n;mesh.instanceMatrix.needsUpdate=true};
}
function make3D(canvas,cam){
 const opts={antialias:false,powerPreference:'high-performance',alpha:false,stencil:false};
 const context=canvas.getContext('webgl2',opts);if(!context)return null;
 const renderer=new T.WebGLRenderer({...opts,canvas,context});renderer.setPixelRatio(1);
 const scene=new T.Scene();scene.background=new T.Color(0x285450);scene.fog=new T.Fog(0x89bba1,30,50);
 const ambient=new T.HemisphereLight(0xfff7e5,0x98b3d7,1.72);
 const sun=new T.DirectionalLight(0xffedd1,2.02);sun.position.set(-8,14,5);
 const rim=new T.DirectionalLight(0xaaffef,1.15);rim.position.set(2,5,-9);scene.add(ambient,sun,rim);
 const garden=createGarden(scene),cast=createActors(scene),shade=shadows(scene),q=bursts(scene);
 let composer,post,zone=-1,outdoors;
 return {resize(w,h){renderer.setSize(w,h,false);composer?.setSize(w,h)},
  draw(s,dt,f,steady,rich){
   if(s.land){
    outdoors??=createField();
    const frame=outdoors.update(s,dt,f.aspect,steady);renderer.setRenderTarget(null);
    renderer.render(outdoors.scene,outdoors.cam);return frame;
   }
   const z=Math.floor((s.wave-1)/2);
   if(zone!==z){zone=z;
    scene.fog.color.setHex([0x8bc7b2,0xce745b,0x7773b3][z]);scene.background.copy(scene.fog.color);
    sun.color.setHex([0xffefd4,0xffd4a2,0xe1eeff][z]);rim.color.setHex([0xafffed,0xff8852,0xaaabff][z]);
   }
   scene.fog.near=f.dist+4;scene.fog.far=f.dist+19;
   garden.update(s.wave,s.time,dt);cast.update(s,dt);shade(s);q.update(s.events,dt,steady);
   if(rich){
    if(!composer){post=lens();composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,cam));composer.addPass(new EffectPass(cam,post.effect))}
    post.setSpeed(f.speed,steady);composer.render(Math.min(dt,.1));
   }else renderer.render(scene,cam);
   return renderer.info.render.calls;
  },get cast(){return cast}};
}
export async function makeStage(canvas,paint,field,user){
 const art=await loadArt(),ink=createInk(paint,art),survey=markers(paint,art),follow=rig();let gfx=null,failed=false,stamp='',mode='paper',ratio=1,slow=0,samples=0,frames=0;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;canvas.hidden=true;stamp=''});
 function resize(){
  const w=field.clientWidth,h=field.clientHeight;if(!w||!h)return;
  const paper=user.view==='paper'||failed||!gfx;const rich=!paper&&(user.view==='lush'||(user.view==='auto'&&ratio>.79));
  mode=paper?'paper':rich?'lush':'lite';canvas.hidden=paper;field.dataset.mode=mode;
  const cap=rich?1560000:850000;
  const dpr=Math.min(devicePixelRatio,rich?1.6:1.1,Math.sqrt(cap/(w*h)))*ratio;
  const key=`${w}:${h}:${dpr}:${mode}`;if(key===stamp)return;stamp=key;
  ink.resize(w,h,Math.min(devicePixelRatio,1.65,Math.sqrt(2150000/(w*h))));
  if(!paper)gfx.resize(Math.round(w*dpr),Math.round(h*dpr));
 }
 function prepare(){
  if(!gfx&&!failed&&user.view!=='paper'){
   try{gfx=make3D(canvas,follow.cam);failed=!gfx}catch(e){failed=true;console.warn('Switched to painted view:',e.message)}
  }
  if(user.view!=='auto')ratio=1;
  resize();
 }
 return {prepare,reset(){frames=0;survey.reset();ink.reset();stamp='';prepare()},
  draw(s,dt,raw){
   if(user.view==='auto'&&mode!=='paper'&&frames>8&&raw>0){
    slow=slow*.9+.1*Math.min(.12,raw);samples++;
    if(samples>=45&&slow>.034&&ratio>.62){ratio=Math.max(.6,ratio*.75);samples=0}
   }
   resize();const steady=user.calm;
   if(s.land){
    let frame;
    if(mode!=='paper')try{frame=gfx.draw(s,dt,{aspect:field.clientWidth/field.clientHeight},steady,false)}catch(e){console.warn('Valley fallback:',e.message);failed=true;resize()}
    survey.draw(s,dt,field,frame);field.dataset.frames=String(++frames);return;
   }
   const kick=s.events.reduce((v,e)=>Math.max(v,impact(e,steady).shake),0);
   const f=follow.step(s.player,field.clientWidth,field.clientHeight,dt,steady,kick);
   if(mode!=='paper'){
    try{gfx.draw(s,dt,f,steady,mode==='lush')}catch(e){console.warn('Painted view:',e.message);failed=true;resize()}
   }
   ink.render(s,dt,f,mode==='paper',steady);
   field.dataset.frames=String(++frames);
  }};
}
