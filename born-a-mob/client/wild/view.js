import * as T from 'three';
import {valley} from './valley.js';
import {aim} from './look.js';
import {sites,terrain,distance,byId} from '../../core/country.js';
import {rescued,near,ready} from '../../core/wild.js';
import {createActors} from '../actors.js';
import {bursts} from '../bursts.js';
import {Batch,combine,random} from '../garden/kit.js';

export const daylight=s=>Math.cos((s.time+(s.land.clock||0))*Math.PI/165);
export const skyName=s=>daylight(s)>.25?'Day':daylight(s)<-.25?'Night':'Twilight';
function cloudBank(scene){
 const b=new Batch(0),rnd=random(2301);
 for(let i=0;i<24;i++){
  const a=i*2.4;for(let j=0;j<5;j++)b.puff(65*Math.sin(a)+j*2,11+8*rnd()+Math.sin(i)*6,65*Math.cos(a)+j,5+rnd()*4,2+rnd()*3,6,'ivory',1);
 }
 const bank=new T.Mesh(combine(b).geometry,new T.MeshBasicMaterial({fog:false}));scene.add(bank);return bank;
}
export function locals(s){
 return sites.filter(o=>(o.kind==='elder'||o.kind==='trade'||o.kind==='trap'&&!rescued(s.land,o.id))&&distance(o,s.player)<26)
  .map(o=>({x:o.x,z:o.z+(o.kind==='trade'?-.95:0),kind:o.icon,id:-1-sites.indexOf(o),vx:0,vz:0,r:.65}));
}
export function createField(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(),temp=new T.Vector3();
 const landscape=valley(scene),cast=createActors(scene),particles=bursts(scene);
 const hemi=new T.HemisphereLight(0xfff5e6,0xc6cce0,1.64),sun=new T.DirectionalLight(0xffe4a1,2.08);
 const day=new T.Color(0x86def7),rose=new T.Color(0xffb277),night=new T.Color(0x273864);
 const clouds=cloudBank(scene),light=new T.Color(0xffefd8),dark=new T.Color(0x8f92e1);
 const halo=new T.Mesh(new T.SphereGeometry(3.5,20,16),new T.MeshBasicMaterial({color:0xfff7b1,fog:false}));
 const stars=new T.BufferGeometry(),rng=random(291155);const verts=[];
 for(let i=0;i<550;i++){const a=i*2.4;verts.push(Math.cos(a)*82,rng()*98,Math.sin(a)*82)}
 stars.setAttribute('position',new T.Float32BufferAttribute(verts,3));const dust=new T.Points(stars,new T.PointsMaterial({color:0xfff6ce,fog:false,transparent:true,size:.36}));
 const ring=new T.Mesh(new T.RingGeometry(.93,1.025,40),new T.MeshBasicMaterial({color:0xffe497,side:T.DoubleSide}));
 ring.name='Focus ring';ring.rotation.x=-Math.PI*.5;scene.add(ring);
 const g=new T.CircleGeometry(1,18);g.rotateX(-Math.PI/2);
 const shade=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0x062623,transparent:true,depthWrite:false,opacity:.39}),48);
 const m=new T.Matrix4();shade.frustumCulled=false;scene.add(hemi,sun,shade,halo,dust,clouds);
 scene.background=new T.Color();scene.fog=new T.Fog(0xf4f1d8,16,37);
 const point=(x,h,z)=>{
  temp.set(x,terrain(x,z)+h,z).project(cam);return {x:temp.x,y:temp.y,visible:temp.z>=-1&&temp.z<=1&&Math.abs(temp.x)<1.2&&Math.abs(temp.y)<1.35};
 };
 return {scene,cam,player:cast.player,point,update(s,dt,aspect,steady){
  const p=s.player,l=s.land,d=daylight(s),u=Math.max(0,Math.min(1,d*.78+.5));
  scene.background.copy(night).lerp(day,u).lerp(rose,.73*(1-Math.min(1,Math.abs(d)*2)));
  scene.fog.color.copy(scene.background).lerp(light,.25*u);
  clouds.position.set(p.x,0,p.z);clouds.rotation.y=s.time*.008;clouds.material.color.copy(night).lerp(light,u);
  dust.material.opacity=1-u;dust.position.copy(clouds.position);
  const cycle=(s.time+(l.clock||0))*Math.PI/165;
  sun.position.set(45*Math.sin(cycle),40+35*Math.abs(d),23);sun.intensity=1.02+u*.96;
  sun.color.copy(dark).lerp(light,u);hemi.intensity=1.15+u*.43;hemi.color.copy(dark).lerp(light,u);
  halo.position.set(p.x+Math.sin(cycle)*47,5+Math.abs(d)*29,p.z-49);halo.material.color.setHex(d>=0?0xfff3bd:0xdedffe);
  aim(cam,s,aspect);landscape.update(s,cam.position);
  const at=near(s)||byId[l.track];ring.visible=!l.wanted?.active&&!!at&&ready(s,at)&&!rescued(l,at.id)&&distance(at,p)<19;
  if(ring.visible){ring.position.set(at.x,terrain(at.x,at.z)+.081,at.z);ring.scale.setScalar(at.kind==='plant'?.65:1)}
  const allies=[...s.allies,...locals(s)];cast.update({...s,allies},dt);
  cast.player.visible=l.zoom>0;cast.player.position.y=terrain(p.x,p.z);cast.player.rotation.y=-l.yaw;
  let n=0;for(const a of [p,...allies,...s.enemies]){
   const h=terrain(a.x,a.z),root=cast.actor(a.id);
   if(root){root.position.y=h;if(a.id<0){root.rotation.y=Math.atan2(p.x-a.x,p.z-a.z);root.scale.setScalar(a.id===-1?1.72:1.25)}}
   if(a===p&&!l.zoom)continue;
   shade.setMatrixAt(n++,m.makeScale(a.r*1.13,1,a.r*.85).setPosition(a.x,h+.064,a.z));
  }
  shade.count=n;shade.instanceMatrix.needsUpdate=true;
  particles.update(s.events.map(e=>({...e,y:terrain(e.x,e.z)})),dt,steady);
  return {point};
 }};
}
