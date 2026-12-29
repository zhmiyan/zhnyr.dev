import test from 'node:test';
import assert from 'node:assert/strict';
import * as pad from '../client/pad.js';
import * as camera from '../client/camera.js';
test('one touch sticks, a second fires exactly once, reset clears keyboard & steering',()=>{
 const p=pad.controller();p.drag(2,30,40);p.drag(7,-10,8);p.press('dash');
 assert.deepEqual(p.sample(),{x:.6,z:.8,dash:true,slam:false});assert.equal(p.sample().dash,false);
 p.release(7);assert.equal(p.sample().x,.6);p.release(2);assert.equal(p.sample().x,0);
 p.keys.add('KeyS');p.keys.add('ArrowLeft');const i=p.sample();assert(Math.abs(Math.hypot(i.x,i.z)-1)<.0001);p.press('slam');p.reset();assert.equal(p.sample().slam,false);assert.equal(p.sample().z,0);
});
test('speed gives a wider view; portrait and landscape keep the avatar in the play area',()=>{
 for(const [w,h] of [[1180,700],[390,844],[740,360],[320,568],[1024,768]]){
  const follow=camera.rig();const p={x:8,z:5,vx:9,vz:3};let frame;
  for(let i=0;i<60;i++)frame=follow.step(p,w,h,.016,false,0);
  const still=camera.rig().step({...p,vx:0,vz:0},w,h,.016,false,0);
  assert(frame.fov>still.fov);const point=frame.project(p.x,0,p.z);
  assert(point.x>w*.08&&point.x<.92*w&&point.y>.17*h&&point.y<.79*h,JSON.stringify([w,h,point]));
 }
});
