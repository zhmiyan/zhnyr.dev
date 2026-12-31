import {contract,shielded} from '../../core/wanted.js';
import {byId,points,sites,distance,rim} from '../../core/country.js';
import {near,ready,rescued} from '../../core/wild.js';
import {placeLittle} from './lanterns.js';
import {lost,nursery,glowing} from '../../core/brood.js';
import {daylight} from './view.js';
import {clamp} from '../feel.js';

export function markers(canvas,art){
 const c=canvas.getContext('2d');let width,height,project,flat,effects=[];
 function disk(a,r,color,edge){if(!a.on)return;c.beginPath();c.arc(a.x,a.y,r,0,Math.PI*2);c.fillStyle=color;c.fill();if(edge){c.lineWidth=2;c.strokeStyle=edge;c.stroke()}}
 function sprite(a,id,r){if(!a.on)return;c.drawImage(art[id]||art.bud,a.x-r,a.y-1.4*r,2*r,2*r)}
 function label(a,str,fill='#fff8dc',size=15){if(!a.on)return;
  c.font=`${size}px Lilita,sans-serif`;c.strokeStyle='#0d2529';c.lineWidth=4;c.strokeText(str,a.x,a.y);c.fillStyle=fill;c.fillText(str,a.x,a.y)
 }
 function circle(x,z,r,line,fill){
  c.beginPath();let n=0;for(let i=0;i<=32;i++){
   const a=i*Math.PI/16,q=project(x+Math.cos(a)*r,.105,z+Math.sin(a)*r);
   if(!q.on){n=0;continue}if(!n)c.moveTo(q.x,q.y);else c.lineTo(q.x,q.y);n++;
  }
  if(fill&&n===33){c.fillStyle=fill;c.fill()}c.lineWidth=2.6;c.strokeStyle=line;c.stroke();
 }
 function painted(s,m){
  c.fillStyle='#203e49';c.fillRect(0,0,width,height);
  c.save();const home=project(0,0,0);
  c.translate(home.x,home.y);c.scale(m,m);c.beginPath();c.arc(0,0,rim,0,Math.PI*2);c.clip();
  c.fillStyle='#507c55';c.fillRect(-rim,-rim,rim*2,rim*2);
  for(const [x,z,col] of [[-58,-7,'#966047'],[12,-66,'#505485'],[62,18,'#75994e'],[0,68,'#957e4a']]){
   c.fillStyle=col;c.beginPath();c.arc(x,z,41,0,Math.PI*2);c.fill();
  }
  c.lineWidth=1.55;c.lineCap='round';c.strokeStyle='#dabe7c57';
  for(const o of sites){c.beginPath();c.moveTo(0,4);c.lineTo(o.x,o.z);c.stroke()}
  c.lineWidth=.13;c.strokeStyle='#edd9a388';c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.stroke();
  for(let i=0;i<230;i++){
   const x=Math.sin(i*13)*80,z=Math.cos(i*7)*80;if(Math.abs(x-s.player.x)>width/m||Math.abs(z-s.player.z)>height/m)continue;
   c.fillStyle=i%2?'#19433355':'#fff38644';c.beginPath();c.ellipse(x,z,.61,.35,.1,0,6.283);c.fill();
  }
  c.restore();c.globalAlpha=.26*(1-daylight(s));c.fillStyle='#12183e';c.fillRect(0,0,width,height);c.globalAlpha=1;
 }
 return {reset(){effects=[]},draw(s,dt,field,view){
  width=field.clientWidth;height=field.clientHeight;flat=!view;
  const m=Math.max(10,Math.min(width/18,height/15)),p=s.player,l=s.land;
  project=(x,y,z)=>{
   if(flat){const u=width*.5+(x-p.x)*m,v=height*.54+(z-p.z-y*.39)*m;return {x:u,y:v,on:u>-48&&u<width+48&&v>-48&&v<height+48}}
   const q=view.point(x,y,z);return {x:(1+q.x)*width/2,y:(1-q.y)*height/2,on:q.visible};
  };
  c.clearRect(0,0,width,height);c.lineJoin='round';c.textAlign='center';
  if(flat)painted(s,m);
  const current=near(s),placed=[],w=l.wanted,hunt=w?.active;
  if(hunt){
   const post=contract(hunt.id);
   circle(post.x,post.z,13,'#f29a6a');
   for(const [i,o] of hunt.seals.entries()){
    circle(o.x,o.z,1.45,'#fff4a8','#ffbd354f');
    const mark=project(o.x,.94,o.z);if(flat)disk(mark,8,'#ffd947','#693f16');
    if(i===0&&distance(o,p)>2.6)label(project(o.x,flat?4.9:1.72,o.z),'SEAL','#ffde65',15);
   }
   if(hunt.echo){const e=hunt.echo;circle(e.x,e.z,e.range,'#ffc1f7','#ff53b45f');circle(e.x,e.z,e.range*(1-e.wind/e.windMax),'#fff3cd')}
  }
  if(w?.decoy){const a=w.decoy,q=project(a.x,.35,a.z);
   if(flat){disk(q,m*.84,'#90e7f8aa','#abefff');sprite(q,'bud',m*.74)}
   circle(a.x,a.z,a.gear==='quill'?5.3:4,'#9bfaff9c');
  }
  for(const o of points){
   if(hunt)continue;
   const d=distance(o,p),key=o.id===l.track,close=current===o;
   if(d>(key?32:o.kind==='plant'?8:17)||!ready(s,o)||rescued(l,o.id))continue;
   const v=project(o.x,.15,o.z);if(flat&&o.kind!=='nursery'){disk(v,m*(o.kind==='plant'?.54:1.02),'#14373487','#f9db89');sprite(v,o.icon,m*(o.kind==='plant'?.49:1))}
   if(flat&&(close||key))circle(o.x,o.z,1.23,'#ffe785','#fff48421');
   const a=project(o.x,o.kind==='plant'?1.38:o.kind==='trap'?2.86:2.05,o.z);
   if(close||(!key&&d>11))continue;
   if(flat)a.y-=m*.89;
   const margin=8+o.name.length*(width<560?3.75:4.2);
   if(!a.on||a.y<(width<740?184:132)||a.y>height-95||a.x<margin||a.x>width-margin)continue;
   if(o.kind==='plant'&&!close&&!key){disk(a,3,'#9bffd4','#184038');continue}
   if(!key&&!close&&placed.some(q=>Math.abs(q.x-a.x)<130&&Math.abs(q.y-a.y)<23))continue;
   placed.push(a);label(a,o.name,key||close?'#ffe575':'#fff5ce',width<560?13:15);
  }
  const nest=l.nest,t=s.time;
  if(flat&&distance(p,nursery)<24){
   for(let i=0;i<3;i++){
    const crop=nest.beds[i],bed=project((i-1)*1.55,0,nursery.z+2.56);
    disk(bed,m*.61,'#563927','#dd9e52');
    if(crop)sprite(bed,{berry:'ember',cap:'mushroom',moss:'thorn'}[crop.kind],m*(s.time>=crop.at?.62:.32));
    if(nest.home.includes(lost[i].id))disk(project((i-1)*1.86,0,nursery.z+1.14),.86*m,'#503722','#e0ac4a');
   }
  }
  lost.forEach((o,i)=>{
   const child=placeLittle(s,o,i,flat),a=project(child.x,.52,child.z);
   if(child.kind==='lost'||distance(p,child)>21)return;
   if(flat){sprite(a,o.icon,m*.79);if(nest.love[o.id]===2)label({...a,y:a.y-m},'✦','#ffdc74',15)}
   if(child.kind==='lead')label(project(child.x,1.28,child.z),o.name,'#fff0a8',14);
  });
  if(nest.festival>0||flat&&glowing(nest)&&distance(p,nursery)<10){
   for(let j=0;j<27;j++){
    const a=j*2.4+t*.7,r=1.8+j%6;
    const at=project(p.x+Math.cos(a)*r,.9+((t*.78+j)%3),p.z+Math.sin(a)*r);
    disk(at,2+j%3,['#ffd456','#ff97b2','#83ffe7'][j%3]);
   }
  }
  for(const b of s.drops){const a=project(b.x,.36,b.z);if(b.kind==='heart')label(a,'♥','#ff8281',22);else sprite(a,'gem',10)}
  for(const e of s.enemies){
   const a=project(e.x,0,e.z),h=project(e.x,e.kind==='champion'?3.22:2.25,e.z);
   if(flat)sprite(a,art[e.kind]?e.kind:'squire',m*.91);
   if(e.wind>0){
    if(e.kind==='archer'){
     const end=project(e.tx,.35,e.tz);if(a.on&&end.on){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(end.x,end.y);c.strokeStyle='#ff9974';c.lineWidth=3;c.stroke()}
    }else circle(e.tx,e.tz,e.range,'#ff8d6c','#ec412b66');
   }
   if(h.on&&distance(p,e)<17){c.fillStyle='#35192d';c.fillRect(h.x-20,h.y,40,6);c.fillStyle='#ff7963';c.fillRect(h.x-19,h.y+1,38*e.hp/e.maxHp,4);
    if(e.captain)label({...h,y:h.y-5},shielded(s,e)?'WARD':e.wind?'!!':'Captain',shielded(s,e)?'#ffe37d':'#fff1c6',15);
    else if(e.wind)label({x:h.x,y:h.y-4,on:true},'!','#ffbb54',20);
    else if(e.kind==='champion')label({...h,y:h.y-5},'Guild captain','#ffd066');
   }
  }
  if(flat){for(const a of s.allies)sprite(project(a.x,0,a.z),a.kind,m*.73);sprite(project(p.x,0,p.z),p.form,m*1.14)}
  if(flat&&w?.worn)sprite(project(p.x+1.19,1,p.z),{quill:'dash',prism:'gem',crest:'royal'}[w.worn],Math.max(8,m*.49));
  for(const q of s.shots)disk(project(q.x,.63,q.z),q.bad?6:4,q.bad?'#fa5841':'#82ffea','#fff7c1');
  for(const e of s.events){if(['hit','hurt','slam','heal','perfect','seal','pop'].includes(e.type))effects.push({...e,life:.4})}
  effects=effects.filter(e=>{
   const u=1-e.life/.4;c.globalAlpha=1-u;
   if(e.type==='pop'||e.type==='seal')circle(e.x,e.z,(e.range||2)*u,e.type==='pop'?'#9bfcff':'#ffde6b');
   else if(e.type==='slam')circle(e.x,e.z,e.range*(.42+.58*u),'#ffe09a');
   else label(project(e.x,1.62+u,e.z),e.type==='perfect'?'Perfect!':e.heal?'+'+e.heal:'−'+e.damage,e.type==='hurt'?'#ff8470':e.heal?'#89ffc8':'#fffade',18);
   c.globalAlpha=1;e.life-=dt;return e.life>0;
  });
  const pointer=hunt?(hunt.seals[0]||s.enemies.find(e=>e.captain)||s.enemies.find(e=>e.contract)):byId[l.track];
  if(pointer&&distance(p,pointer)>3){
   const o=pointer,rot=Math.atan2(o.x-p.x,p.z-o.z)-(flat?0:l.yaw);
   c.save();c.translate(width*.5,height*.53);c.rotate(rot);c.translate(0,-clamp(height*.14,44,96));
   c.beginPath();c.moveTo(0,-9);c.lineTo(8,6);c.lineTo(0,3);c.lineTo(-8,6);c.closePath();c.lineWidth=3;c.strokeStyle='#423221';c.stroke();c.fillStyle='#ffd05a';c.fill();c.restore();
  }
 }};
}
