import { encode, find, maxLooks } from '../core/studio.js';
import { drawStrip } from './art.js';

export function makeBook({state,el,button,printLook,tryOn,write,sheet,chapter}) {
  const tagFor=look=>state.tags[encode(look)] ?? {love:false,name:''};
  const caption=look=>tagFor(look).name || (look.dresses ? find('dresses',look.dresses) : find('tops',look.tops)).label;
  const tab=(id,label,action)=>Object.assign(button(label,action,'pill'),{id});
  function renameLook(look,back) {
    const name=Object.assign(el('input'),{id:'look-name',maxLength:24,value:tagFor(look).name,placeholder:caption(look)});
    name.setAttribute('aria-label','Look name');
    const actions=el('div','actions');
    const save=()=>{
      state.tags[encode(look)]={...tagFor(look),name:name.value.trim()};
      write();back();
    };
    name.onkeydown=e=>{
      if(e.key==='Enter' && !e.isComposing){e.preventDefault();save();}
    };
    actions.append(button('Cancel',back,'pill'),button('Save name',save,'pill primary'));
    sheet('Name this look',printLook(look,410),name,actions);
    name.focus();name.select();
  }
  function confirmRemove(image,kind,back,remove) {
    const yes=button('Remove',()=>{remove();back();},'pill primary');
    yes.id='confirm';
    const actions=el('div','actions');actions.append(button('Keep',back,'pill'),yes);
    sheet(`Remove this ${kind}?`,image,actions);
  }
  function wardrobe(list,mode) {
    const back=()=>open(mode);
    state.book.forEach((look,i)=>{
      const tag=tagFor(look);
      if(mode==='favorites' && !tag.love)return;
      const id=encode(look), name=caption(look);
      const row=el('div','saved');
      const use=button('Wear',()=>tryOn(look),'try');
      use.setAttribute('aria-label',`Wear ${name} · ${find('scenes',look.scenes).label}`);
      use.prepend(printLook(look,300));
      const rename=button(name,()=>renameLook(look,back),'rename');
      rename.setAttribute('aria-label','Rename '+name);rename.title='Rename '+name;
      const love=button('',()=>{
        const before=tagFor(look);
        state.tags[id]={...before,love:!before.love};write();
        if(mode==='favorites')back();
        else love.setAttribute('aria-pressed',!before.love);
      },'love','heart');
      love.setAttribute('aria-pressed',tag.love);love.setAttribute('aria-label','Favorite '+name);
      const remove=button('',()=>confirmRemove(printLook(look,410),'look',back,()=>{
        state.book.splice(i,1);delete state.tags[id];write();
      }),'forget','trash-2');
      remove.setAttribute('aria-label','Remove '+name);
      row.append(rename,use,love,remove);list.append(row);
    });
  }
  function makeStrip(picks) {
    const print=drawStrip(picks,caption);
    const download=Object.assign(el('a','pill primary','Save PNG'),{
      id:'save-strip',href:print.toDataURL('image/png'),download:'ribbon-room-trio.png'
    });
    const actions=el('div','actions');
    actions.append(button('Pick again',chooseStrip,'pill'),download);
    sheet('Photo strip',print,actions);
  }
  function chooseStrip() {
    const picks=[];
    const list=el('div','album');
    const go=tab('make-strip','',()=>makeStrip(picks));
    const actions=el('div','actions stripTools');
    actions.append(button('Back',()=>open(),'pill'),go);
    const refresh=()=>{
      go.disabled=picks.length!==3;
      go.textContent=go.disabled ? `Choose ${3-picks.length} more` : 'Make strip';
      go.classList.toggle('primary',!go.disabled);
      [...list.children].forEach((b,i)=>{
        const pos=picks.indexOf(state.book[i]);
        b.setAttribute('aria-pressed',pos!==-1);
        b.disabled=pos===-1 && picks.length===3;
        b.lastChild.textContent=pos===-1?'':String(pos+1);
      });
    };
    for(const look of state.book) {
      const b=button('',()=>{
        const pos=picks.indexOf(look);
        if(pos!==-1)picks.splice(pos,1);else if(picks.length<3)picks.push(look);
        refresh();
      },'pickLook');
      b.append(printLook(look,284),el('span','',caption(look)),el('b'));
      list.append(b);
    }
    refresh();sheet('Photo strip',el('p','','Pick three looks in order. Tap again to undo a pick.'),actions,list);
  }
  function open(mode='looks') {
    const nav=el('div','bookTabs');
    const list=el('div','album');
    const nodes=[nav];
    for(const [key,label] of [['looks','Looks'],['favorites','Favorites'],['prints','Postcards']]) {
      const b=tab(key,label,()=>open(key));b.setAttribute('aria-pressed',key===mode);nav.append(b);
    }
    if(mode==='prints') {
      chapter.showPrints(list,confirmRemove,()=>open('prints'));
      nodes.push(el('p','',list.childElementCount?'Tap a photo to edit it or read the back.':'Finish a date, open Photo and tap Keep to save a postcard here.'));
    } else {
      wardrobe(list,mode);
      const hint=mode==='favorites'?'Heart a look to keep it here.':'Save a look in the dressing room to keep it here.';
      nodes.push(el('p','',list.childElementCount?`Tap a name to edit it. ${state.book.length}/${maxLooks} saved in this browser.`:hint));
      if(state.book.length>=3 && mode==='looks') {
        const strip=tab('strip','Make a photo strip',chooseStrip);strip.classList.add('primary');nodes.push(strip);
      }
    }
    sheet('Lookbook',...nodes,list);
  }
  return open;
}
