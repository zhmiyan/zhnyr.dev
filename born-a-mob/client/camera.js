import {PerspectiveCamera,Vector3} from 'three';
import {damp,clamp} from './feel.js';
// The 2D combat ink uses the same perspective transform as the stage.
export function rig(){
 const cam=new PerspectiveCamera(40,1,.12,110),v=new Vector3();let x,z,w,h,fov=40,force=0,phase=0;
 function project(px,y,pz){v.set(px,y,pz).project(cam);return {x:(1+v.x)*w*.5,y:(1-v.y)*h*.5}}
 return {cam,project,step(p,width,height,dt,calm,kick){
  w=width;h=height;const a=w/h,reach=Math.max(18.9,15.8/a),dist=reach/(2*Math.tan(Math.PI/9));
  const speed=clamp(Math.hypot(p.vx,p.vz)/11,0,1);phase+=dt;
  const tx=p.x*clamp(1.03-a*.38,.28,.86)+(calm?0:clamp(p.vx*.085,-.76,.76));
  const tz=p.z*(a<.82?.28:.68)+.45+(calm?0:clamp(p.vz*.085,-.76,.76));
  x=damp(x??tx,tx,10,dt);z=damp(z??tz,tz,10,dt);
  fov=calm?40:damp(fov,40+speed*3.1+(p.dashing>0?3.5:0),8,dt);
  force=calm?0:Math.max(force*Math.exp(-15*dt),kick);
  const dx=x+force*Math.sin(phase*121),dz=z+force*Math.cos(phase*91);
  cam.position.set(dx,dist*.8,dz+dist*.6);cam.lookAt(dx,0,dz);
  cam.aspect=a;cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  return {project,x,z,fov,speed,force,dist};
 }};
}
