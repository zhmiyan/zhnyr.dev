import * as T from 'three';
import {Batch,circle} from '../garden/kit.js';
import {warrants,range} from '../../core/wanted.js';
import {terrain} from '../../core/country.js';

const hues=['tile','rune','blossom'];
function bell(b,key){
 // A guild toll arch with pennants. Keep the area beneath the clapper open.
 for(const side of [-1,1]){
  const x=side*2.85;
  b.block(x,-.7,0,1.02,1.04,1.1,'stone');b.block(x,.18,0,.8,.32,.9,'cap');
  b.block(x,.5,0,.38,3.8,.4,'bark');b.block(x,3.71,0,.72,.5,.71,'brass');
  b.puff(x,4.82,0,.26,.47,.26,'gilt');
  b.block(x,3.38,0,2.18,.12,.24,'brass');
  b.block(x+side*.82,1.24,0,.94,2.17,.1,key);
  b.block(x+side*.82,1.3,0,1,.15,.14,'gilt');
  b.puff(x+side*.82,2.4,0,.23,.37,.16,'ivory');
 }
 b.block(0,4.02,0,7.2,.45,.67,'bark');b.block(0,4.42,0,7.4,.17,.79,key);
 b.block(0,3.57,0,.24,.48,.25,'grout');
 b.loft(circle(18),[[2.15,1.22,1.22,'brass',.57],[2.29,1.22,1.22,'gilt',1.08],[2.48,1,1,'brass',1],[3.37,.78,.78,'gilt',.93],[3.64,.33,.33,'gilt',1.3]]);
 b.puff(0,2.08,0,.26,.29,.26,'grout');
 for(const [x,z] of circle(9))b.puff(x*.91,2.9,z*.91,.126,.191,.13,key,1.32);
}
function trophy(b,i){
 if(i===0){for(const d of [-1,1])for(let k=0;k<3;k++)b.puff(d*(.23+k*.066),k*.12,.02,.23,.145,.095,k?'gilt':'ivory')}
 if(i===1){for(const [x,z] of circle(5))b.puff(x*.27,.03,z*.27,.09,.24,.106,'rune',1.3,0,4)}
 if(i===2){for(const d of [-1,1])b.puff(.11*d,.12,0,.19,.208,.13,'blossom',1.25);b.puff(0,-.05,0,.206,.26,.17,'tile')}
 b.puff(0,0,0,.14,.15,.154,'gilt',1.6);
}
function jelly(b){
 b.loft(circle(14),[[0,.64,.64,'well',.75],[.16,.69,.69,'magic',1],[.64,.61,.61,'rune',1.23],[1,.31,.31,'ivory',1.4]]);
 for(const d of [-1,1]){
  b.puff(.2*d,.58,.6,.085,.121,.042,'grout',.39);
  b.puff(.21*d,1.12,0,.22,.144,.108,'magic',1.6);
 }
 b.puff(0,.44,.68,.09,.046,.037,'grout');
}
export function regalia(root,mesh){
 function make(name,f){const b=new Batch(0);f(b);const group=mesh(b,name);root.add(group);return group}
 const camps=warrants.map((o,i)=>{
  const post=make('Bell '+o.id,b=>bell(b,hues[i]));
  post.position.set(o.x,terrain(o.x,o.z),o.z);
  const prize=make('Badge '+o.id,b=>trophy(b,i));
  const pennant=make('Den '+o.id,b=>{
   b.block(0,-.25,0,.093,2,.115,'bark');b.block(0,1.69,0,.76,.084,.16,'gilt');
   b.block(0,.77,0,.64,.9,.07,hues[i]);b.puff(0,1.23,0,.15,.16,.11,'gilt');
  });
  pennant.position.set(-10.4,0,7+i*1.06);
  return {o,post,prize,pennant};
 });
 const clone=make('Jelly double',jelly);
 const seals=Array.from({length:3},(_,i)=>{
  const group=new T.Group();group.name='Gold seal '+i;
  const outer=new T.RingGeometry(1.33,1.49,40);outer.rotateX(-Math.PI/2);
  const ring=new T.Mesh(outer,new T.MeshBasicMaterial({color:0xffd24a,side:T.DoubleSide}));
  const shard=new T.Mesh(new T.OctahedronGeometry(.31),new T.MeshBasicMaterial({color:0xffef90}));shard.scale.y=1.55;
  group.add(ring,shard);root.add(group);return {group,ring,shard};
 });
 return s=>{
  const p=s.player,w=s.land.wanted,t=s.time,yaw=s.land.yaw;
  for(const {o,post,prize,pennant} of camps){
   post.visible=range(p,o)<38&&!w.active;
   // Stow the toll arch underground during a fight; its centre becomes the first mark.
   pennant.visible=!!w.clears[o.id]&&range(p,pennant.position)<34;
   prize.visible=w.worn===o.id&&s.land.zoom>0;
   if(prize.visible){prize.rotation.y=-yaw;prize.position.set(p.x+Math.cos(yaw)*.93,terrain(p.x,p.z)+1.32+.105*Math.sin(t*3),p.z+Math.sin(yaw)*.93)}
  }
  const d=w.decoy;clone.visible=!!d;
  if(d){clone.position.set(d.x,terrain(d.x,d.z)+.045,d.z);clone.rotation.y=-yaw;clone.scale.y=.92+.14*Math.sin(t*14)}
  seals.forEach(({group,ring,shard},i)=>{
   const mark=w.active?.seals[i];group.visible=!!mark;if(!mark)return;
   if(group.userData.mark!==mark){
    group.userData.mark=mark;group.position.set(mark.x,terrain(mark.x,mark.z),mark.z);
    const a=ring.geometry.attributes.position;
    for(let j=0;j<a.count;j++)a.setY(j,terrain(mark.x+a.getX(j),mark.z+a.getZ(j))-group.position.y+.12);
    a.needsUpdate=true;ring.geometry.computeBoundingSphere();
   }
   shard.rotation.y=t*2.3;shard.position.y=1.05+Math.sin(t*4+i)*.15;
  });
 };
}
