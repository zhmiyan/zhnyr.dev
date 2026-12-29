import {menu,orders,readCounter,recipe,unpackRecipe,scoreOrder,ingredient,flavors,styleDish} from '../core/cafe.js';
import {sundae,sampleLayer,recipeCard,render} from './art.js';

const layerNames=['Base','Scoop','Top'];
const freshDish=()=>({parts:[null,null,null],name:''});

// One counter for the walk-in requests, freestyle and the date. It never owns
// a story run: the caller decides where to save a draft and how to serve it.
export function openCounter({el,button,sheet,background,draft,order,tip,save,serve,swap,count,heroine}) {
  const parts=[...draft.parts];
  let layer=Math.max(0,parts.indexOf(null));
  let retry='';
  const desk=el('div','counter');
  const display=el('div','dessertWindow');
  display.style.backgroundImage=`url("${background}")`;
  const model=sundae(parts);model.id='sundae';
  const special=el('strong','dishSign',order?.title||'Sugarbell Café');
  display.append(special,model);
  const tray=el('div','iceTray');
  const ticket=el('div','orderText');ticket.setAttribute('aria-live','polite');
  const tabs=el('div','orderTabs');
  const choices=el('div','iceChoices');
  const name=Object.assign(el('input'),{id:'dish-name',value:draft.name,maxLength:22,placeholder:'Name your sundae'});
  name.setAttribute('aria-label','Sundae name');
  const actions=el('div','counterActions');
  const give=button(heroine?'Serve to '+heroine:order?'Serve order':'Finish sundae',()=>{
    const token=recipe(parts,name.value);
    if(!token)return;
    if(order){
      const miss=scoreOrder(order,parts).indexOf(false);
      if(miss>=0){
        retry='Try another '+layerNames[miss].toLowerCase()+'. ';
        layer=miss;draw();tabs.children[layer].focus({preventScroll:true});return;
      }
    }
    serve(token);
  },'pill primary');give.id='serve';
  if(swap){
    const mode=button(order?'Freestyle':'Orders',swap,'pill');mode.id=order?'freestyle':'orders';actions.append(mode);
  }
  actions.append(give);
  function write(){
    give.disabled=!recipe(parts,name.value);
    if(!order)special.textContent=name.value.trim()||'Sugarbell Café';
    save({parts:[...parts],name:name.value});
  }
  function draw(){
    sundae(parts,model);
    model.hidden=parts.every(id=>!id);
    if(order)ticket.textContent=retry+order.hints.join(' · ');
    else ticket.textContent=tip||'Choose three layers. Your sundae becomes an outfit you can wear.';
    for(let i=0;i<3;i++){
      const b=tabs.children[i];b.setAttribute('aria-pressed',i===layer);
      b.replaceChildren(el('small','',layerNames[i]),el('span','',ingredient(i,parts[i])?.label||'Choose'));
    }
    choices.replaceChildren();
    for(const {id,label} of menu[layer]){
      const choice=button('',()=>{
        parts[layer]=id;retry='';
        const next=parts.indexOf(null);
        if(next!==-1)layer=next;
        write();draw();
        const focus=next===-1 ? (order?give:name) : choices.firstElementChild;
        if(focus!==name)focus.focus({preventScroll:true});
        else tabs.children[layer].focus({preventScroll:true});
      });
      choice.dataset.ingredient=id;choice.setAttribute('aria-pressed',id===parts[layer]);
      choice.append(sampleLayer(layer,id),el('span','',label));choices.append(choice);
    }
    give.disabled=!recipe(parts,name.value);
  }
  name.oninput=write;
  name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();give.focus();name.blur();}};
  name.hidden=Boolean(order);
  layerNames.forEach((label,i)=>{
    const tab=button(label,()=>{layer=i;retry='';draw();});tab.dataset.layer=i;tabs.append(tab);
  });
  tray.append(ticket,tabs,choices,name,actions);desk.append(display,tray);
  const title=heroine?'Two spoons':order?`Café · ${count}/${orders.length} served`:'Café · Freestyle';
  draw();write();sheet(title,desk);
}

export function cafeCounter({el,button,sheet,tryOn,current,background}) {
  const store='ribbon-room:counter:1';
  let state=readCounter(null),temporary=false;
  try{state=readCounter(localStorage.getItem(store));}catch{temporary=true;}
  const persist=()=>{
    try{localStorage.setItem(store,JSON.stringify(state));temporary=false;}catch{temporary=true;}
  };
  const nextOrder=()=>orders.find(o=>!state.served.includes(o.id))||orders[0];
  function open(order,draft){
    const start=draft||freshDish();
    if(order)start.name=order.title;
    openCounter({el,button,sheet,background,draft:start,order,count:state.served.length,
      swap:()=>open(order?null:nextOrder()),
      save:d=>{state.draft={...d,order:order?.id??null};persist();},
      serve:token=>{
        if(order && !state.served.includes(order.id))state.served.push(order.id);
        persist();receipt(order,unpackRecipe(token));
      }});
  }
  function receipt(order,dish){
    const look=styleDish(current(),dish.parts);
    const receipt=el('div','counter receipt');
    const stage=el('div','dessertWindow');stage.style.backgroundImage=`url("${background}")`;
    stage.append(el('strong','dishSign',dish.name),sundae(dish.parts));
    const tools=el('div','receiptTools');
    const all=state.served.length===orders.length;
    const headline=order?(all?'All six orders served!':`${state.served.length} of ${orders.length} served`):'Your house special';
    const preview=Object.assign(el('canvas'),{width:420,height:420});
    render(preview,look);
    const bar=el('div','counterActions');
    const action=(id,label,fn,primary=false)=>Object.assign(button(label,fn,primary?'pill primary':'pill'),{id});
    const match=action('wear-dish','Wear this look',()=>tryOn(look),true);
    const print=action('recipe-png','Save PNG',()=>{
      const canvas=Object.assign(el('canvas'),{width:1080,height:1260});
      recipeCard(canvas,dish);
      const link=el('a');link.download='sugarbell-recipe.png';link.href=canvas.toDataURL();link.click();
    });
    const next=action('next-order',order?(all?'Play again':'Next order'):'Orders',()=>open(all && order?orders[(orders.indexOf(order)+1)%orders.length]:nextOrder()));
    const free=action('freestyle',order?'Freestyle':'Edit recipe',()=>open(null,order?null:dish));
    bar.append(match,print,next,free);
    tools.append(el('div','orderText',flavors(dish.parts).join(' · ')),preview,bar);
    if(temporary)tools.append(el('small','','This visit only. Download the recipe to keep it.'));
    receipt.append(stage,tools);sheet(headline,receipt);
  }
  return ()=>{
    const draft=state.draft;
    const order=draft?orders.find(o=>o.id===draft.order):nextOrder();
    if(order && draft && state.served.includes(order.id) && scoreOrder(order,draft.parts).every(Boolean))receipt(order,draft);
    else open(order,draft);
  };
}
