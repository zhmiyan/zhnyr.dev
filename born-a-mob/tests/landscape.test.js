import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {hatch} from '../core/wild.js';
import * as scene from '../client/wild/valley.js';
import * as look from '../client/wild/look.js';
test('bounded local scenery updates as the player walks and raises a den',()=>{
 const s=hatch(),root=new T.Scene(),land=scene.valley(root);land.update(s);
 const base=root.getObjectByName('Den');assert(base);const initial=base.geometry.attributes.position.count;
 s.land.den=2;s.player.x=-54;land.update(s);
 assert.notEqual(root.getObjectByName('Den').geometry.attributes.position.count,initial);
 assert(land.count()<=49&&land.count()>8);assert(root.getObjectByName('Mossgate'));
});
test('the same forward key follows the mouse heading; near view is first person',()=>{
 const s=hatch();s.land.yaw=Math.PI/2;const move=look.relative(s.land,{x:0,z:-1,slam:true});
 assert(Math.abs(move.x-1)<.01&&move.slam);s.land.zoom=0;const cam=new T.PerspectiveCamera();look.aim(cam,s,1);
 assert.equal(cam.position.x,s.player.x);assert.equal(cam.position.z,s.player.z);
});

test('3D wilds use the village spawn in front of the player, and a moving sky',async()=>{
 const {createField}=await import('../client/wild/view.js');const s=hatch();const view=createField();
 const a=view.update(s,0,1.6,false),p=a.point(-1.2,1.1,2.7);assert(p.visible&&Math.abs(p.x)<.84&&Math.abs(p.y)<.8);
 const sky=view.scene.background.getHex();s.time+=150;view.update(s,.06,1.6,false);assert.notEqual(view.scene.background.getHex(),sky);
 s.land.zoom=0;view.update(s,.01,.5,false);assert.equal(view.player.visible,false);
});

test('a tracked object gets a depth-tested ring in the scene, not over the slime',async()=>{
 const {createField}=await import('../client/wild/view.js');const s=hatch(),field=createField();field.update(s,0,1.6,true);
 const ring=field.scene.getObjectByName('Focus ring');assert(ring?.material.depthTest&&ring.visible);
 assert.equal(ring.position.x,-1.2);
});

test('world chart places every named landmark and the moving slime inside the compass rose', async()=>{
 const {chartPosition}=await import('../client/wild/chart.js');const {sites}=await import('../core/country.js');
 for(const p of sites){const {x,y}=chartPosition(p);assert(x>0&&x<100&&y>0&&y<100)}
 assert.deepEqual(chartPosition({x:0,z:0}),{x:50,y:50});
 assert(chartPosition({x:0,z:-10}).y<50);
});
