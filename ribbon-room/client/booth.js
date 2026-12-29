import {charms,sets,papers,costumes,blankShot,boothDraft,editMark,shot,duoCode} from '../core/booth.js';
import {encode,decode,find} from '../core/studio.js';
import {boothPrint,thumbnail} from './art.js';

// Free prints and story prints have separate owners. Nothing here changes the
// fitting, the lookbook or a partner in the middle of a date.
export function openBooth({el,button,sheet,outfit,partner='ren',draft,looks=[],save,confirm}){
  let frame=boothDraft(draft) || blankShot();
  let selected=frame.marks.length-1,drag=null;
  const undo=[];
  const desk=el('div','boothDesk');
  const print=Object.assign(el('canvas'),{width:1080,height:1260,id:'duet',tabIndex:0});
  print.setAttribute('aria-describedby','booth-tip');
  const panel=el('div','boothPanel');
  const action=(id,text,go,primary=false)=>Object.assign(button(text,go,primary?'pill primary':'pill'),{id});
  const options=el('div','boothOptions');
  function picker(id,title,values,initial,change){
    const row=el('label','',title);
    const select=Object.assign(el('select'),{id});
    for(const [key,name] of values)select.add(new Option(name,key));
    select.value=String(initial);select.onchange=()=>change(select.value);
    row.append(select);options.append(row);return select;
  }
  const pairs=[['ren','Rina'],['leo','Lia']];
  if(!confirm){
    for(const [index,look] of looks.entries()){
      const slot=look.dresses?'dresses':'tops';
      pairs.push([encode(look),`Look ${index+1} · ${find(slot,look[slot]).label}`]);
    }
    if(!pairs.some(([id])=>id===partner))pairs.push([partner,'Shared look']);
  }
  const who=picker('companion','With',pairs,partner,id=>{partner=id;draw();});
  who.disabled=!!confirm;
  const outfitPicker=picker('costume','Her look',Object.entries(costumes),frame.style,id=>change({style:Number(id)}));
  const backdrop=picker('booth-scene','Backdrop',Object.entries(sets),frame.stage,stage=>change({stage}));
  const paper=picker('paper','Border',Object.entries(papers).map(([id,[label]])=>[id,label]),frame.paper,id=>change({paper:id}));
  const text=Object.assign(el('input'),{id:'inscription',placeholder:'Caption (optional)',maxLength:24,value:frame.caption});
  text.setAttribute('aria-label','Caption');
  text.oninput=()=>{frame={...frame,caption:text.value};draw();};
  text.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();text.blur();}};
  const tray=el('div','stampTray');
  const defaults=[[178,181],[896,187],[166,792],[914,792],[540,164],[546,630],[139,463],[934,463]];
  for(const {id,label} of charms){
    const b=button('',()=>{
      if(drag||frame.marks.length>=8)return;
      const pos=defaults.find(([x,y])=>!frame.marks.some(([,u,v])=>Math.abs(u-x)<82&&Math.abs(v-y)<82)) || defaults[0];
      change({marks:[...frame.marks,[id,...pos]]},frame.marks.length);
    });
    b.dataset.sticker=id;b.title=label;b.setAttribute('aria-label','Add '+label);b.append(thumbnail('bows',id));tray.append(b);
  }
  const tools=el('div','boothTools');
  const flip=action('snap-flip','Swap',()=>change({flip:!frame.flip}));
  const remove=action('snap-remove','Remove',()=>{
    const marks=frame.marks.filter((_,i)=>i!==selected);change({marks},marks.length-1);
  });
  const revert=action('snap-undo','Undo',()=>{
    const old=undo.pop();if(!old)return;
    selected=old.selected;frame={...old.frame,caption:text.value};draw();
  });
  const enlarge=action('enlarge','Zoom',()=>{
    if(drag)return;
    const big=desk.classList.toggle('bigPrint');
    enlarge.textContent=big?'Done':'Zoom';enlarge.setAttribute('aria-pressed',big);
    if(big)print.focus({preventScroll:true});
  });
  tools.append(flip,remove,revert,enlarge);
  const help=el('div','boothTip');help.id='booth-tip';help.setAttribute('aria-live','polite');
  const finish=el('div','boothFinish');
  const url=Object.assign(el('input'),{id:'remix',readOnly:true,hidden:true});
  url.setAttribute('aria-label','Link includes both looks, stickers and caption');url.onfocus=()=>url.select();
  const link=action('duo-link','Remix link',async()=>{
    if(!url.hidden){draw();return;}
    const code=duoCode({partner,outfit,frame});if(!code)return;
    url.value='https://zhnyr.dev/ribbon-room/#'+code;
    url.hidden=false;text.hidden=true;url.focus();url.select();
    help.textContent='This link includes both looks, stickers and caption. Tap the link button again to edit.';
    try{await navigator.clipboard.writeText(url.value);if(!url.hidden)link.textContent='Copied!';}catch{ /* Manual copy still works. */ }
  });
  const hideLink=()=>{url.hidden=true;text.hidden=false;link.textContent='Remix link';};
  const png=action('snap-save','Save PNG',()=>{
    const a=el('a');a.download='ribbon-room-duet.png';a.href=print.toDataURL();a.click();
  },!confirm);
  const done=action('snap-confirm','Print for two',()=>confirm(shot(frame)),true);
  if(confirm)finish.append(png,done);else finish.append(link,png);
  const remember=()=>{undo.push({frame,selected});if(undo.length>40)undo.shift();};
  function change(update,index=selected){
    remember();frame={...frame,...update};selected=index;draw();
  }
  function paintPrint(){boothPrint(print,{partner,outfit,frame,chapter:!!confirm});}
  function draw(){
    hideLink();paintPrint();save?.(frame);
    outfitPicker.disabled=!!decode(partner);
    outfitPicker.value=String(frame.style);backdrop.value=frame.stage;paper.value=frame.paper;
    const sticker=charms.find(c=>c.id===frame.marks[selected]?.[0]);
    const clip=charms.find(c=>c.id===decode(outfit).bows);
    const clue=confirm&&clip&&!frame.marks.some(([id])=>id===clip.id)?`Match your ${clip.label.toLowerCase()} for a secret reply.`:'Add a sticker, then drag or tap to move it.';
    help.textContent=sticker?`${sticker.label} · ${frame.marks.length}/8. Drag, tap or use arrow keys.`:clue;
    if(!boothDraft(frame))help.textContent='Please remove special control characters from your caption.';
    for(const b of tray.children)b.disabled=frame.marks.length===8;
    remove.disabled=selected<0;revert.disabled=!undo.length;flip.setAttribute('aria-pressed',frame.flip);
    link.disabled=done.disabled=png.disabled=!shot(frame);
    if(document.activeElement?.disabled)print.focus({preventScroll:true});
  }
  function point(event){
    const r=print.getBoundingClientRect();
    return [(event.clientX-r.left)*1080/r.width,(event.clientY-r.top)*1260/r.height];
  }
  print.onpointerdown=e=>{
    if(drag||e.button!==0||!frame.marks.length)return;
    const [x,y]=point(e);if(y>1048)return;
    const hit=frame.marks.findLastIndex(([,a,b])=>Math.hypot(a-x,b-y)<98);
    const old=selected;
    if(hit>=0)selected=hit;
    drag={id:e.pointerId,frame,old,hit,x,y};print.setPointerCapture(e.pointerId);
  };
  const moved=e=>{
    const [x,y]=point(e),[,a,b]=drag.frame.marks[selected];
    if(drag.hit>=0 && Math.hypot(x-drag.x,y-drag.y)<6)return drag.frame;
    return editMark(drag.frame,selected,drag.hit<0?x:a+x-drag.x,drag.hit<0?y:b+y-drag.y);
  };
  print.onpointermove=e=>{if(drag?.id===e.pointerId){frame=moved(e);paintPrint();}};
  print.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const next=moved(e);frame=drag.frame;drag=null;
    if(next!==frame)remember();frame=next;draw();
  };
  print.onpointercancel=print.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return;
    frame=drag.frame;selected=drag.old;drag=null;draw();
  };
  print.onkeydown=e=>{
    if(selected<0||drag)return;
    if(e.key==='Delete'){e.preventDefault();remove.click();return;}
    if(e.key==='Enter'){e.preventDefault();selected=(selected+1)%frame.marks.length;draw();return;}
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!delta)return;
    e.preventDefault();const [,x,y]=frame.marks[selected];remember();
    frame=editMark(frame,selected,x+delta[0]*24,y+delta[1]*24);draw();
  };
  panel.append(options,text,url,tray,tools,help,finish);desk.append(print,panel);
  sheet('Pocket Booth',desk);draw();
}
