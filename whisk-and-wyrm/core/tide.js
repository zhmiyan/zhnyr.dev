// Tideglass Cove shares the ticket ledger, not a second clock. The view never pays rewards.
const tide=(()=>{
  const waters=['Sunreef','Rose Ruins','Star Deep'];
  const creatures=[
    ['Marmalade','Clownfish','Calls the warmest anemone in the reef home.'],
    ['Waffle','Puffer','Puffs up whenever the kitchen bell rings.'],
    ['Petunia','Axolotl','Those frills turn pinker when a friend swims by.'],
    ['Pepper','Seahorse','Hitches a ride on a curl of coral.'],
    ['Bunting','Angelfish','Stitches blue and yellow stripes through the surf.'],
    ['Marigold','Garden turtle','An entire garden grew on her way home.'],
    ['Poppy','Koi','Swims upstream to the sunken reading room.'],
    ['Inkwell','Octopus','Eight arms and still too many books to carry.'],
    ['Custard','Boxfish','Has a talent for hiding among the yellow bricks.'],
    ['Roux','Ribbon shrimp','Keeps the old brass lamps spotless.'],
    ['Quill','Swordfish','Signs the guest book with the tip of his nose.'],
    ['Sonnet','Ribbon ray','Each loop of her tail turns a page in the sea.'],
    ['Wisp','Angler','Leaves a nightlight on for the last ferry.'],
    ['Lace','Moon jelly','Folds and unfolds like a parasol in the rain.'],
    ['Comet','Glass squid','Races its own reflection in the crystals.'],
    ['Saffron','Lionfish','All fins and fancy manners.'],
    ['Pillow','Cloud seal','Once slept through a whole meteor shower.'],
    ['Nocturne','Star whale','Carries a small, lost piece of the night sky.']
  ].map(([name,kind,note],id)=>({id,name,kind,note,zone:Math.floor(id/6),giant:id%6===5}));
  const init=(start=0)=>({start,seen:creatures.map(()=>0),recent:[],water:0,route:-1,guard:-1,pins:[],bed:[-1,-1,-1],custom:false});
  const left=s=>1+(3-(s.baked-s.tide.start)%3)%3;
  const known=s=>s.tide.seen.filter(Boolean).length;
  const open=(s,i)=>Number.isInteger(i)&&i>=0&&i<waters.length&&s.wins>=[0,1,6][i];
  const guardians=[5,11,17];
  function ready(s,zone){
    const crew=s.tide.seen.slice(zone*6,zone*6+5);
    if(!crew.every(Boolean))return false;
    if(zone===0)return s.nest.xp.some(x=>x>=3);
    if(zone===1)return [0,4,8].every(j=>s.rail.rides.slice(j,j+4).some(Boolean));
    return s.star.clears>0;
  }
  function choose(s,key,i){
    if(key==='guard'){
      if(s.mode==='fight'||!guardians.includes(i)||!s.tide.seen[i])return false;
    }else if(key==='route'){
      if(i!==-1&&!open(s,i))return false;
    }else if(key!=='water'||!open(s,i))return false;
    s.tide[key]=i;return true;
  }
  function next(s){
    const {seen,route}=s.tide;
    // Auto prefers discoveries, then the least encountered. A chosen water
    // affects future rescues only. No chance rolls, skipped or duplicated trips.
    const options=creatures.filter(p=>open(s,p.zone)&&(route===-1||route===p.zone)&&(!p.giant||ready(s,p.zone)));
    return options.reduce((a,b)=>seen[b.id]<seen[a.id]?b:a);
  }
  function rescue(s){
    if(left(s)!==1)return;
    const a=s.tide,{id}=next(s);
    a.seen[id]++;
    if(a.guard===-1&&guardians.includes(id))a.guard=id;
    a.recent=[id,...a.recent.filter(n=>n!==id)].slice(0,8);
    if(!a.custom)restoreBed(s);
  }
  const gifts=['Heal 20 HP','Block one hit','32 damage + 1.6s delay'];
  // The phase transition owns the call. Reloading a final rush cannot fire it twice.
  function rush(s,max){
    const f=s.fight,id=s.tide.guard;
    if(!f.hp||id===-1)return -1;
    if(id===5)f.hearts=Math.min(max,f.hearts+20);
    if(id===11)f.shield=1;
    if(id===17){f.attack+=1600;f.hp=Math.max(0,f.hp-32);}
    return id;
  }
  const treasures=['Rose coral','Pearl','Sea star','Sponges','Treasure','Sandcastle',
    'Anchor','Shipwreck','Lantern','Amethyst','Bridge','Sleeping wyrm'];
  const costs=[1,2,3,4,5,6,7,8,9,10,12,15];
  const school=s=>[...new Set([...s.tide.pins,...s.tide.recent])].slice(0,8);
  function pin(s,id){
    const a=s.tide;
    if(!Number.isInteger(id)||!a.seen[id])return false;
    if(a.pins.includes(id))a.pins=a.pins.filter(n=>n!==id);
    else if(a.pins.length>=8)return false;
    else a.pins.push(id);
    return true;
  }
  const owned=(s,id)=>Number.isInteger(id)&&known(s)>=costs[id];
  function arrange(s,slot,id){
    const a=s.tide;
    if(!Number.isInteger(slot)||slot<0||slot>2||(id!==-1&&!owned(s,id)))return false;
    const from=a.bed.indexOf(id);
    if(id>=0&&from>=0)a.bed[from]=a.bed[slot];
    a.bed[slot]=id;a.custom=true;return true;
  }
  function restoreBed(s){
    s.tide.bed=[0,1,2].map(i=>owned(s,i)?i:-1);s.tide.custom=false;return true;
  }
  function valid(s,count){
    const a=s.tide;
    if(!a||!count(a.start)||a.start>s.baked||!Array.isArray(a.seen)||a.seen.length!==creatures.length||
       !a.seen.every(count)||a.seen.reduce((n,x)=>n+x,0)!==Math.ceil((s.baked-a.start)/3)||
       !open(s,a.water)||(a.route!==-1&&!open(s,a.route))||typeof a.custom!=='boolean')return false;
    if(creatures.some(p=>a.seen[p.id]&&(!open(s,p.zone)||(p.giant&&!ready(s,p.zone)))))return false;
    if(a.guard===-1?guardians.some(i=>a.seen[i]):!guardians.includes(a.guard)||!a.seen[a.guard])return false;
    const list=ids=>Array.isArray(ids)&&ids.length<=8&&new Set(ids).size===ids.length&&ids.every(i=>count(i)&&a.seen[i]);
    if(!list(a.recent)||a.recent.length!==Math.min(8,known(s))||!list(a.pins))return false;
    if(!Array.isArray(a.bed)||a.bed.length!==3||!a.bed.every(i=>i===-1||owned(s,i)))return false;
    const placed=a.bed.filter(i=>i!==-1);
    return new Set(placed).size===placed.length&&(a.custom||a.bed.every((v,i)=>v===(owned(s,i)?i:-1)));
  }
  return {valid,waters,creatures,init,known,next,rescue,left,open,guardians,ready,choose,
    rush,gifts,treasures,costs,school,pin,owned,arrange,restoreBed};
})();
if(typeof module!=='undefined')module.exports=tide;