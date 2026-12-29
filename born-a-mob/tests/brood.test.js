import test from 'node:test';
import assert from 'node:assert/strict';
import * as baby from '../core/brood.js';
import {hatch,roam,recall,act} from '../core/wild.js';
import {byId,points,distance,steer} from '../core/country.js';
const tick=(s,n=1)=>{for(let i=0;i<n;i++)roam(s,{},1/60)};
function reach(s,id){const o=byId[id];for(let i=0;i<1900&&distance(s.player,o)>1.34;i++)roam(s,steer(s.player,o,s.land.den),1/60);assert(distance(s.player,o)<=1.34,id)}
test('every snare is reversible with an optimal hint even after an arbitrary move',()=>{
 assert.equal(baby.lost.length,3);let old=0;
 for(const little of baby.lost){
  assert(baby.solution(little.lock).length>old);old=baby.solution(little.lock).length;
  assert.equal(baby.press(baby.press(little.lock,0),0),little.lock);
 }
 for(let mask=1;mask<512;mask++){
  const path=baby.solution(mask);assert(path.length<=9&&path.length>0);
  assert.equal(path.reduce((m,n)=>baby.press(m,n),mask),0);
  assert.equal(baby.solution(baby.press(mask,path[0])).length,path.length-1);
 }
});

function unlock(s,o){reach(s,o.id);for(const i of baby.solution(o.lock))assert(baby.tapSeal(s,o.id,i).ok)}
test('only a nearby closed lock can be changed; progress, undo and recall rules survive reload',()=>{
 let s=hatch();const o=baby.lost[0];assert.equal(points.filter(p=>p.kind==='plant').length,73);
 assert(!baby.tapSeal(s,o.id,1).ok);reach(s,o.id);assert(!baby.tapSeal(s,o.id,-1).ok);
 assert(baby.tapSeal(s,o.id,0).ok);s=JSON.parse(JSON.stringify(s));assert.equal(baby.maskAt(s,o),baby.press(o.lock,0));
 assert(baby.tapSeal(s,o.id,'undo').ok);assert.equal(baby.maskAt(s,o),o.lock);unlock(s,o);
 assert.equal(s.land.nest.lead.id,o.id);assert(!baby.tapSeal(s,o.id,3).ok);assert(!recall(s).ok);assert(!baby.welcome(s).ok);
 const coins=s.land.shells;reach(s,'nursery');tick(s,100);assert(baby.welcome(s).ok);assert(!baby.welcome(s).ok);assert.equal(s.land.shells-coins,4);
 assert.equal(s.land.nest.home.length,1);assert.equal(s.land.nest.lead,null);
});

test('a real picked berry grows once; a visit to the spring ripens it instead of wall time',()=>{
 const s=hatch();reach(s,'b0');act(s,'b0');assert.equal(s.land.bag.berry,1);
 assert(!baby.garden(s,0,'berry').ok);reach(s,'nursery');
 assert(!baby.garden(s,-1,'berry').ok);assert(!baby.garden(s,0,'soup').ok);
 assert(baby.garden(s,0,'berry').ok);assert(!baby.garden(s,0,'harvest').ok);assert.equal(s.land.bag.berry,0);
 const saved=JSON.parse(JSON.stringify(s));reach(saved,'spring');act(saved,'spring');reach(saved,'nursery');
 assert(baby.garden(saved,0,'harvest').ok);assert(!baby.garden(saved,0,'harvest').ok);assert.equal(saved.land.bag.berry,3);
 assert(baby.garden(saved,2,'berry').ok);tick(saved,1550);assert(baby.garden(saved,2,'harvest').ok);
 assert.equal(saved.land.bag.berry,5);
});
test('feed and recruit all three once, swap talents, light the village with no duplicate bonus',()=>{
 const s=hatch(),l=s.land;
 assert(!baby.parade(s).ok);assert(!baby.befriend(s,'pipkin').ok);
 for(const o of baby.lost){
  unlock(s,o);assert(!baby.feed(s,o.id).ok);reach(s,'nursery');tick(s,65);assert(baby.welcome(s).ok);
  if(!l.bag[o.food])assert(!baby.feed(s,o.id).ok);assert(!baby.befriend(s,o.id).ok);
  const node=points.find(b=>b.item===o.food);reach(s,node.id);assert(act(s,node.id).ok);reach(s,'nursery');
  assert(baby.feed(s,o.id).ok);assert.equal(l.nest.pal,o.id);
  for(const id of ['b2','b5']){reach(s,id);if(!act(s,id).ok){tick(s,2200);assert(act(s,id).ok)}}
  reach(s,'pot');assert(act(s,'pot','soup').ok);reach(s,'nursery');assert(baby.feed(s,o.id).ok);
  assert(!baby.feed(s,o.id).ok);assert.equal(l.nest.love[o.id],2);
 }
 const n=l.shells,xp=l.xp.Nurturing;assert(baby.parade(s).ok);assert(!baby.parade(s).ok);tick(s,850);assert(baby.parade(s).ok);
 assert.equal(l.shells,n);assert.equal(xp,l.xp.Nurturing);
 assert(baby.befriend(s,'nori').ok);l.mp=0;tick(s,60);assert(l.mp>4.9);
 assert(baby.befriend(s,'briar').ok);s.player.dashCd=1.6;tick(s,60);assert.equal(s.player.dashCd,0);
 assert(baby.befriend(s,'pipkin').ok);reach(s,'b0');const qty=l.bag.berry;assert(act(s,'b0').ok);assert.equal(l.bag.berry-qty,3);
 assert.equal(s.allies.length,0);assert(l.nest.home.length===3);
});

test('village, follower and locked cages are visible in their own spaces and survive returning',async()=>{
 const {valley}=await import('../client/wild/valley.js'),T=await import('three');
 const scene=new T.Scene(),view=valley(scene),s=hatch(),g=n=>scene.getObjectByName(n);
 view.update(s);assert(g('Lantern arch')?.visible);assert(!g('Lamp pipkin')?.visible);
 const o=baby.lost[0];reach(s,'pipkin');view.update(s);assert(g('Snare pipkin').visible);
 unlock(s,o);view.update(s);assert(!g('Snare pipkin').visible);const x=g('Little pipkin').position.x;
 reach(s,'nursery');tick(s,50);view.update(s);assert.notEqual(g('Little pipkin').position.x,x);
 assert(baby.welcome(s).ok);view.update(s);assert(g('Bed pipkin').visible);assert(g('Little pipkin').visible);
});

test('the finale projects real lanterns with the simulation clock in either view',async()=>{
 const {markers}=await import('../client/wild/markers.js');const s=hatch();s.land.nest.festival=12;
 const positions=[];const c={arc(...a){positions.push(a)},beginPath(){},stroke(){},fill(){},strokeText(){},fillText(){},clearRect(){},moveTo(){},lineTo(){},save(){},restore(){},translate(){},rotate(){},closePath(){}};
 const ink=markers({getContext:()=>c},{});const view={point:(x,h,z)=>({x:x/10,y:(z-h)/10,visible:true})};
 ink.draw(s,1/60,{clientWidth:640,clientHeight:400},view);const last=positions.at(-1);assert(positions.length>=27);
 s.time+=.3;ink.draw(s,1/60,{clientWidth:640,clientHeight:400},view);assert.notDeepEqual(last,positions.at(-1));
});
