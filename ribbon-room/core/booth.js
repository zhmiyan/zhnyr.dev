import {catalog,decode} from './studio.js';

export const charms=catalog.bows.items.slice(24,30);
export const sets={pier:'Starlit pier',arcade:'Arcade',fireworks:'Fireworks',parlor:'Café',roof:'Rooftop',river:'Lanterns'};
export const costumes=['Festival','Coast','Stars','Café','Yukata'];
export const papers={rose:['Rose','#ffedea','#932847'],blue:['Marine','#e0f4ff','#23446a'],night:['Midnight','#211d42','#ffe5a0']};
export const blankShot=()=>({stage:'pier',style:4,paper:'rose',flip:false,caption:'',marks:[]});
const bounded=(n,min,max)=>Number.isInteger(n) && n>=min && n<=max;
const named=(entries,id)=>typeof id==='string' && Object.hasOwn(entries,id);
// All coordinates are in print space, not device pixels. Only the picture
// area is editable; keep the entire 176px stickers and caption in frame.
export function boothDraft(value){
  const {stage,style,paper,flip,caption,marks}=value||{};
  if(!named(sets,stage)||!named(papers,paper)||!bounded(style,0,costumes.length-1)||typeof flip!=='boolean')return null;
  if(typeof caption!=='string'||caption.length>24||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(caption))return null;
  if(!Array.isArray(marks)||marks.length>8)return null;
  const clean=[];
  for(const mark of marks){
    if(!Array.isArray(mark)||mark.length!==3)return null;
    const [id,x,y]=mark;
    if(!charms.some(c=>c.id===id)||!bounded(x,120,960)||!bounded(y,120,960))return null;
    clean.push([id,x,y]);
  }
  return {stage,style,paper,flip,caption,marks:clean};
}
export function editMark(frame,index,x,y){
  if(!bounded(index,0,frame.marks.length-1)||!Number.isFinite(x)||!Number.isFinite(y))return frame;
  const limit=n=>Math.min(950,Math.max(130,Math.round(n)));
  const marks=frame.marks.slice();marks[index]=[marks[index][0],limit(x),limit(y)];
  return {...frame,marks};
}
export function shot(value){
  const frame=boothDraft(value);
  return frame?.marks.length?'snap:'+JSON.stringify(frame):null;
}
export function parseShot(action){
  if(typeof action!=='string'||!action.startsWith('snap:')||action.length>620)return null;
  try {
    const frame=JSON.parse(action.slice(5));
    return shot(frame)===action?frame:null;
  } catch {return null;}
}
export const shotOf=run=>parseShot(run.path.find(v=>v.startsWith('snap:')));
// Explicit fields keep saved names, endings and other book data off links.
export function duoCode({partner,outfit,frame}){
  const token=shot(frame);
  if(!token||!decode(outfit)||(!['ren','leo'].includes(partner)&&!decode(partner)))return null;
  return 'duo.'+encodeURIComponent(JSON.stringify([partner,outfit,token]));
}
export function readDuo(code){
  if(typeof code!=='string'||!code.startsWith('duo.')||code.length>3500)return null;
  try {
    const [partner,outfit,token]=JSON.parse(decodeURIComponent(code.slice(4)));
    const card={partner,outfit,frame:parseShot(token)};
    return duoCode(card)===code?card:null;
  } catch {return null;}
}
