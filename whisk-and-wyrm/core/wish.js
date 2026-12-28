// Progress belongs to the selected shop. Guests never open or mutate their own slot.
const wish=(()=>{
  const roles=['baker','dresser','wood','coder'];
  const help={
    baker:['Warm bread','Recover 20 HP','Recover 30 HP'],
    dresser:['Silk ward','Block and stall 1.5s','Block and stall 2.5s'],
    wood:['Woodpecker','Chip 22 echo HP','Chip 36 echo HP'],
    coder:['Dampen','Reduce hits by 4','Reduce hits by 7']
  };
  const init=()=>({choice:'auto',bonds:roles.map(()=>0),active:false,clears:0,due:0,flair:'off'});
  const boss={id:12,name:'Vesper',weak:4,move:'Falling star',ultimate:'Sky split',
    power:34,delay:3450,hp:860,trait:'Blackout',warning:'A shadow drinks the lantern light. Bursts relight it.',
    story:'Something has swallowed the light from every window.'};
  const square={name:'Wishlight',key:'festival'};
  const prizes={off:['No charm',0],pup:['Starling',1],lanterns:['Sky lanterns',2],stars:['Star shower',3]};
  const errands=[
    ['Lantern post','A letter addressed to the sky!'],['Paper petals','I picked the brightest blossoms.'],
    ['Wishing ink','A wish needs a little light.'],['Missing spark','I didn’t take the stars!'],
    ['Bell repair','The tower is ticking backwards.'],['Parade rush','Make room for the parade!'],
    ['First lights','Why did all the lights go out?'],['Star watch','I see a little broken halo.'],['Last wish','That shadow is shivering.']
  ];
  function festivalVisit(slot,v){
    const [title,line]=errands[slot];
    return {...v,title,line,xp:v.xp+8,bonus:v.bonus+Number(slot===5)*3};
  }
  function decorate(s,name){
    if(!Object.hasOwn(prizes,name)||prizes[name][1]>s.star.clears)return false;
    s.star.flair=name;return true;
  }
  function finish(s){
    const v=s.star;
    if(v.active){
      v.clears++;v.due=s.wins+1+4;
      if(v.clears===1)v.flair='pup';
    }else s.stamps[s.route]++;
  }
  // Festival nights never consume a stamp or a ferry booking. The ordinary
  // destination stays reserved until the celebration is over.
  function morning(s,destination,complete){
    const v=s.star;
    const enter=!v.active&&complete&&s.wins>=v.due&&!s.stamps.includes(0)&&s.booking===-1;
    if(!v.active||s.booking!==-1)s.route=destination;
    v.active=enter;s.booking=-1;
  }
  function partner(s){
    const clear=s.wins-Number(s.mode==='won');
    if(!clear)return null;
    if(s.star.choice!=='auto')return s.star.choice;
    const guests=roles.filter(r=>r!==s.role);
    return guests[(clear-1)%guests.length];
  }
  function invite(s,role){
    if(s.mode!=='work'||role===s.role||(!roles.includes(role)&&role!=='auto'))return false;
    s.star.choice=role;return true;
  }
  const trusted=(s,role)=>s.star.bonds[roles.indexOf(role)]>=3;
  function intervene(s,maxHP){
    const f=s.fight,role=partner(s);
    if(!role||f.helper)return '';
    f.helper=role;
    const strong=trusted(s,role);
    if(role==='baker')f.hearts=Math.min(maxHP,f.hearts+(strong?30:20));
    if(role==='dresser'){f.shield=1;f.attack+=strong?2500:1500;}
    if(role==='wood')f.echo=Math.max(0,f.echo-(strong?36:22));
    return role;
  }
  function valid(s,count){
    const v=s.star;
    if(!v||typeof v.active!=='boolean'||!count(v.clears)||v.clears>s.wins||!count(v.due)||v.due>s.wins+4||
       typeof v.flair!=='string'||!Object.hasOwn(prizes,v.flair)||prizes[v.flair][1]>v.clears||
       ((v.active||v.clears)&&(!Array.isArray(s.stamps)||s.stamps.includes(0)))||
       (v.active&&s.mode==='won'&&!v.clears)||!Array.isArray(v.bonds)||v.bonds.length!==roles.length||!v.bonds.every(count)||
       v.bonds[roles.indexOf(s.role)]!==0||v.bonds.reduce((a,b)=>a+b,0)>s.wins||
       (v.choice!=='auto'&&(!roles.includes(v.choice)||v.choice===s.role)))return false;
    return !s.fight||s.fight.helper===''||s.fight.helper===partner(s);
  }
  return {roles,help,init,invite,partner,intervene,trusted,valid,decorate,finish,morning,festivalVisit,boss,square,prizes};
})();
if(typeof module!=='undefined')module.exports=wish;