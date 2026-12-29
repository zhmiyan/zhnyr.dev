import {Vector3,Vector4,MeshBasicMaterial,Color,Matrix4,DoubleSide} from 'three';
import {ParticleSystem,BatchedRenderer,PointEmitter,IntervalValue,ConstantColor,ConstantValue,ApplyForce,RenderMode} from 'three.quarks';
import {impact} from './feel.js';

// A single world-space batch. Emit at multiple contacts in one simulation frame.
export function bursts(scene){
 const batch=new BatchedRenderer(), mat=new MeshBasicMaterial({transparent:true,side:DoubleSide,depthWrite:false});
 const ps=new ParticleSystem({duration:1,looping:true,worldSpace:true,shape:new PointEmitter(),
  startLife:new IntervalValue(.21,.48),startSpeed:new IntervalValue(2,6),startSize:new IntervalValue(.042,.14),
  startRotation:new IntervalValue(0,6.28),startColor:new ConstantColor(new Vector4(1,1,1,1)),
  emissionOverTime:new ConstantValue(0),material:mat,renderMode:RenderMode.BillBoard,
  behaviors:[new ApplyForce(new Vector3(0,-1,0),new ConstantValue(17))]});
 const m=new Matrix4(),tint=new Color();scene.add(batch,ps.emitter);batch.addSystem(ps);
 return {count:()=>ps.particleNum,
  update(events,dt,calm){
   for(const e of events){
    const {sparks,color}=impact(e,calm);if(!sparks||!Number.isFinite(e.x+e.z)||ps.particleNum>=320)continue;
    const before=ps.particleNum;
    ps.emissionState.waitEmiting=Math.min(sparks,320-before);
    ps.emit(0,ps.emissionState,m.makeTranslation(e.x,.53+(e.y||0),e.z));
    for(let n=before;n<ps.particleNum;n++){
     const p=ps.particles[n];p.velocity.y=Math.abs(p.velocity.y)+1.2;
     p.velocity.multiplyScalar(Math.min(1.55,.65+.35*(e.power||1)));
     tint.set(n%3?color:'#fffde4');p.color.set(tint.r,tint.g,tint.b,1);p.startColor.copy(p.color);
    }
   }
   batch.update(dt);
  },dispose(){ps.dispose();for(const b of batch.batches){b.geometry?.dispose();b.material?.dispose()}batch.removeFromParent();mat.dispose()}
 };
}
