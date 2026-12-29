// The nursery has no wall clock, feeding timer, currency or claim action.
const nest=(()=>{
  const brood=[
    ['Brioche','Honey curl',0,0,'Sleeps in the warmest basket. Smells faintly of butter.'],
    ['Petal','Blossom',1,1,'Sheds tiny pink petals whenever someone sneezes.'],
    ['Orbit','Starwing',3,2,'Counts the stars twice, just in case one went missing.'],
    ['Ripple','Pearlshell',6,0,'Keeps a tiny ocean curled inside each horn.'],
    ['Cider','Maple flame',12,1,'Lands upside down in the leaf pile. On purpose.'],
    ['Nimbus','Cloud crown',null,2,'A last wish from the clock tower, wrapped in lilac clouds.']
  ].map(([name,kind,wins,home,bio],id)=>({id,name,kind,wins,home,bio}));
  const opened=(s,i)=>Number.isInteger(i)&&!!brood[i]&&(brood[i].wins===null?s.star.clears>0:s.wins>=brood[i].wins);
  const form=(s,i)=>s.nest.xp[i]>=18?2:s.nest.xp[i]>=3?1:0;
  const courses=['Millwind','Maple Pass','Moonkeep'];
  const leg=6000,finish=leg*3,period=finish+4000;
  const pairs=()=>brood.map(()=>courses.map(()=>0));
  function init(start=0){
    return {start,xp:brood.map(()=>0),priority:-1,race:null,runs:0,
      names:brood.map(()=>''),trail:-1,pilot:-1,track:-1,move:0,medals:[0,0,0],best:pairs(),gold:pairs()};
  }
  function focus(s){
    const {priority,xp}=s.nest;
    if(priority!==-1)return priority;
    const first=cap=>brood.findIndex(({id})=>opened(s,id)&&xp[id]<cap);
    const egg=first(3);return egg<0?first(18):egg;
  }
  function train(s,i){
    if(i!==-1&&(!opened(s,i)||form(s,i)===2))return false;
    s.nest.priority=i;return true;
  }
  function gain(s,id){
    const a=s.nest;
    if(a.xp[id]<18)a.xp[id]++;
    if(a.xp[id]===18&&a.priority===id)a.priority=-1;
  }
  function warm(s){
    const id=focus(s);if(id<0)return;
    gain(s,id);
    if(!s.nest.race&&form(s,id))launch(s);
  }
  // An 18s distance race: three 6s legs. Lock stats on takeoff so a hatch,
  // training choice or promotion during flight never changes a previous split.
  const trails=['Feathers','Suns','Stardust','Crownflight'];
  const crowns=s=>s.nest.gold.flat().filter(Boolean).length;
  const proper=text=>typeof text==='string'&&text.length<=12&&text===text.trim()&&/^[A-Za-z0-9 -]*$/.test(text);
  const label=(s,i)=>s.nest.names[i]||brood[i].name;
  function rename(s,i,text){
    if(!opened(s,i)||!form(s,i)||typeof text!=='string'||!proper(text.trim()))return false;
    s.nest.names[i]=text.trim();return true;
  }
  function choice(s,key,i){
    if(!Number.isInteger(i))return false;
    if(key==='trail')return i===-1||(i===3?crowns(s)===brood.length*courses.length:i>=0&&i<3&&s.nest.gold.some(row=>row[i]>0));
    if(key==='pilot')return i===-1||(opened(s,i)&&form(s,i)>0);
    if(key==='track')return i>=-1&&i<courses.length;
    return key==='move'&&(i===0||i===1);
  }
  function plan(s,key,i){
    if(!choice(s,key,i))return false;
    s.nest[key]=i;return true;
  }
  function launch(s){
    const a=s.nest,seq=a.runs,course=a.track<0?seq%3:a.track;
    const fly=brood.filter(p=>form(s,p.id));
    const id=a.pilot<0?fly[Math.floor(seq/3)%fly.length].id:a.pilot;
    a.race={seq,course,id,xp:a.xp[id],move:a.move,ms:0};
    a.race.boost=a.move?2:wind(a.race);
  }
  const wind=r=>(r.seq+Math.floor(r.seq/3)+r.course)%3;
  // Distance at any instant is a pure function of the frozen start and elapsed time.
  function board(s){
    const r=s.nest.race;if(!r)return [];
    const {seq,id,course,boost,xp}=r;
    const skill=84+xp+Number(xp===18)*4+Number(brood[id].home===course)*6;
    const a=(id+1+seq%5)%6,b=(id+1+(seq+2)%5)%6;
    const weather=Math.floor(seq/3)%4;
    const rows=[
      {id,pace:[skill,skill,skill]},
      {id:a,pace:[135+weather*3,104+course*2,81+weather*4]},
      {id:b,pace:[79+course*3,101+weather*4,138+weather*3]}
    ];
    // Two independent rival training cycles. Neither divides the three-track
    // circuit, so a given pairing gets both gentle and fiercely contested runs.
    if(seq>=5){
      const rivals=[(seq*3%7)*4,(seq*7%11)*2];
      for(let i=0;i<2;i++)rows[i+1].pace=rows[i+1].pace.map(v=>v+rivals[i]);
    }
    rows[0].pace[brood[id].home]+=6;
    const split=p=>p.pace[0]+p.pace[1];
    const behind=rows.slice(1).filter(p=>split(p)>split(rows[0])).length;
    rows[0].kick=r.move?[18,38,68][behind]:48;
    rows[0].pace[boost]+=rows[0].kick;
    for(const row of rows){
      row.metres=Math.floor(row.pace.reduce((n,v,i)=>n+v*Math.min(leg,Math.max(0,r.ms-leg*i)),0)/leg);
    }
    // The centre-lane home team takes a tie. Always return in stable team order.
    [...rows].sort((p,q)=>q.metres-p.metres).forEach((p,i)=>p.place=i+1);
    return rows;
  }
  function tick(s,dt){
    const a=s.nest;
    if(!a.race)return;
    while(dt>0){
      const r=a.race,step=Math.min(period-r.ms,dt),before=r.ms;
      r.ms+=step;dt-=step;
      if(before<finish&&r.ms>=finish){
        const {id,course}=r,{place,metres}=board(s)[0];
        a.runs++;a.medals[place-1]++;
        a.best[id][course]=Math.max(a.best[id][course],metres);
        if(place===1)a.gold[id][course]++;
        gain(s,id);
      }
      if(r.ms===period)launch(s);
    }
  }
  function valid(s,count){
    const a=s.nest;
    const array=(arr,length,test)=>Array.isArray(arr)&&arr.length===length&&arr.every(test);
    const sum=v=>v.reduce((a,b)=>a+b,0);
    if(!a||!count(a.start)||a.start>s.baked||!count(a.runs)||
       !array(a.xp,brood.length,(v,i)=>count(v)&&v<=18&&(!v||opened(s,i)))||
       sum(a.xp)>s.baked-a.start+a.runs||
       !array(a.names,brood.length,(v,i)=>proper(v)&&(!v||form(s,i)))||
       (a.priority!==-1&&(!opened(s,a.priority)||form(s,a.priority)===2))||
       !array(a.medals,3,count)||sum(a.medals)!==a.runs||
       !array(a.best,brood.length,(row,i)=>array(row,3,v=>count(v)&&(!v||(form(s,i)&&v<=410))))||
       !array(a.gold,brood.length,(row,i)=>array(row,3,(v,j)=>count(v)&&(!v||a.best[i][j]>0)))||
       sum(a.gold.flat())!==a.medals[0]||a.best.flat().filter(Boolean).length>a.runs||
       !['pilot','track','move','trail'].every(k=>choice(s,k,a[k])))return false;
    const r=a.race;
    if(!a.xp.some(x=>x>=3))return r===null&&!a.runs;
    if(!r||!opened(s,r.id)||!count(r.xp)||r.xp<3||r.xp>a.xp[r.id]||
       !count(r.ms)||r.ms>=period||!count(r.course)||r.course>=courses.length||
       !count(r.seq)||a.runs!==r.seq+Number(r.ms>=finish)||!choice(s,'move',r.move)||
       r.boost!==(r.move?2:wind(r)))return false;
    if(r.ms<finish)return true;
    const {place,metres}=board(s)[0];
    return a.medals[place-1]>0&&a.best[r.id][r.course]>=metres&&(place!==1||a.gold[r.id][r.course]>0);
  }
  return {brood,opened,init,focus,train,form,warm,courses,leg,finish,period,wind,board,tick,plan,choice,trails,crowns,label,rename,valid};
})();
if(typeof module!=='undefined')module.exports=nest;