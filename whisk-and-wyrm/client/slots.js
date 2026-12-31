// Never turn an unreadable, future-version or mismatched save into a writable
// empty slot. Preference errors are independent of every shop's disk guard.
function shopSlots(game,storage){
  const prefix='whisk-and-wyrm:', key=prefix+'v8:', cache=new Map();
  const protectedMessage='Unrecognized save protected. Session only.';
  const transient='Storage unavailable. Session only.';
  function preference(name){
    try{
      for(const v of [8,7,6,5,4,3,2,1]){
        const value=storage().getItem(`${prefix}v${v}:${name}`);
        if(value!==null)return value;
      }
    }catch{} // A blocked preference must never disable the per-slot guard.
    return null;
  }
  function setting(name,value){
    try{storage().setItem(key+name,String(value));}catch{} // keep session value
  }
  function load(role){
    const prev=cache.get(role);
    let raw,encoded,warning='',state,locked=false;
    try{
      const disk=storage();encoded=disk.getItem(key+role);
      if(prev&&prev.encoded===encoded)return prev.state;
      raw=encoded??disk.getItem(prefix+'v7:'+role)??disk.getItem(prefix+'v6:'+role)??disk.getItem(prefix+'v5:'+role)??disk.getItem(prefix+'v4:'+role)??disk.getItem(prefix+'v3:'+role)??disk.getItem(prefix+'v2:'+role)??
        (role==='baker'?disk.getItem(prefix+'v1'):null);
      if(raw!==null){
        state=game.decode(raw);
        if(!state||state.role!==role){warning=protectedMessage;locked=true;state=null;}
      }
    }catch{
      if(prev)return prev.state;
      locked=true;warning=transient;
    }
    const slot={state:state??game.fresh(role),encoded,locked,warning};
    cache.set(role,slot);return slot.state;
  }
  function save(s){
    const slot=cache.get(s.role);
    slot.state=s;
    if(slot.locked)return true;
    try{
      const disk=storage(),name=key+s.role;
      if(disk.getItem(name)!==slot.encoded)return false;
      const raw=JSON.stringify(s);
      if(raw!==slot.encoded){disk.setItem(name,raw);slot.encoded=raw;}
      slot.warning='';
    }catch{slot.warning=transient;}
    return true;
  }
  return {save,load,setting,preference,warning:s=>cache.get(s.role).warning};
}
if(typeof module!=='undefined')module.exports=shopSlots;
