// “Root trouble” — original generative score. One clock, eighth-note pulses;
// woodblock/bass in the garden, a flickering answer in the vault, drums at court.
const pool=[0,3,5,7,10,12,14,15,19];
const pitch=n=>146.832*2**(n/12);
export function arrange(i,wave,combo){
 const out=[],beat=i%8,bar=(i>>3)%8;
 const add=(hz,sec,volume,type='sine',end=hz)=>out.push({hz,sec,volume,type,end});
 const root=[0,0,-5,-2,0,3,-5,-2][bar];
 if(beat===0||beat===5)add(pitch(root-(beat?5:12)),.39,.082,'triangle');
 if([0,3,6].includes(beat)||wave>=4&&beat===2){
  const degree=(bar*3+beat+(beat===3?1:0))%6;
  add(pitch(12+pool[degree]),.22,.044,'triangle');
  add(pitch(24+pool[degree]),.082,.013);
 }
 if((wave>=3||combo>=5)&&[1,4,7].includes(beat))add(pitch(pool[8-((i*3+bar)%5)]),.145,.030);
 if(beat===0||wave>=3&&beat===4||wave===6&&[3,6].includes(beat))add(130,.17,.09,'sine',41);
 if(wave>=5&&beat%2)add(pitch(root+7),.12,.032,'triangle',pitch(root));
 if(wave===6&&beat%4===2)add(590,.07,.028,'triangle',198);
 return out;
}
export function makeSound(options){
 let ctx,bus,beat=0,next=0,lastHit=-1,lastShot=-1;
 function unlock(){
  try{
   if(!ctx){ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=.53;
    const limiter=ctx.createDynamicsCompressor();bus.connect(limiter);limiter.connect(ctx.destination)}
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }catch { /* a muted device should never stop a run */ }
 }
 function tone(hz,sec,volume,type='sine',end=hz,delay=0){
  if(!ctx||!bus)return;const t=ctx.currentTime+delay,voice=ctx.createOscillator(),env=ctx.createGain();
  voice.type=type;voice.frequency.setValueAtTime(hz,t);voice.frequency.exponentialRampToValueAtTime(end,t+sec);
  env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(volume,t+.008);env.gain.exponentialRampToValueAtTime(.0001,t+sec);
  voice.connect(env);env.connect(bus);voice.start(t);voice.stop(t+sec+.01);
 }
 function cue(e){
  if(!options.audio||!ctx)return;const t=ctx.currentTime,p=Math.min(1.7,e.power||1),v=.96+Math.random()*.08;
  switch(e.type){
   case 'trick':tone(185,.21,.10,'sine',845);tone(410,.18,.045,'triangle',885,.065);break;
   case 'pop':tone(425,.22,.11,'triangle',72);break;
   case 'seal':tone(1250,.16,.079,'sine',660);break;
   case 'writ':tone(360,.35,.082,'triangle',1250);break;
   case 'shot':if(t-lastShot>.13){lastShot=t;tone(490*v,.086,.042,'sine',825)}break;
   case 'hit':if(t-lastHit>.046){lastHit=t;tone(225*v,.094,.078*p,'triangle',64)}break;
   case 'hurt':tone(205,.22,.13,'triangle',44);tone(139,.115,.052,'square',48);break;
   case 'kill':tone(370*v,.18,.088,'triangle',108);tone(590*v,.12,.034,'sine',910,.05);break;
   case 'dash':tone(126*v,.13,.092,'triangle',847);break;
   case 'slam':tone(183,.34,.19,'sine',34);tone(91*v,.225,.12,'triangle',47);break;
   case 'pickup':tone(784*v,.165,.061,'sine',1160);break;
   case 'perfect':case 'evolve':case 'win':case 'pick':{
    const line=e.type==='win'?[0,5,10,15,19,26,24]:e.type==='pick'?[7,14]:[12,15,22,26];
    line.forEach((n,i)=>tone(pitch(n),.36,.084,'triangle',pitch(n),i*.074));break}
   case 'lose':[5,3,-2,-12].forEach((n,i)=>tone(pitch(n),.58,.11,'triangle',pitch(n-1),i*.16));break;
  }
 }
 return {unlock,cue,get ready(){return ctx?.state==='running'},
  quiet(){if(ctx&&bus){bus.gain.setTargetAtTime(0,ctx.currentTime,.022);next=0}},
  wake(){if(ctx&&bus)bus.gain.setTargetAtTime(.53,ctx.currentTime,.02)},
  tick(s){if(!ctx||!options.music||ctx.state!=='running')return;
   const now=ctx.currentTime;if(next<now-.04)next=now;
   while(next<now+.125){for(const n of arrange(beat++,s.wave,s.combo))tone(n.hz,n.sec,n.volume,n.type,n.end,Math.max(0,next-now));
    next+=30/(102+s.wave*4+Math.min(s.combo,10));}
  }};
}
