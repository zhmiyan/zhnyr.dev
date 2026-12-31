import {initWanted} from '../core/wanted.js';
import {initNest} from '../core/brood.js';
const KEY='born-a-mob:v1', VALLEY='born-a-mob:mosswild:v1';
const clone=o=>JSON.parse(JSON.stringify(o));
const natural=n=>Number.isSafeInteger(n)&&n>0?n:0;
const valid=s=>s && ['fight','choice'].includes(s.phase) && natural(s.wave)>0 && s.wave<=6 &&
 ['x','z','hp','maxHp'].every(k=>Number.isFinite(s.player?.[k])) && s.player.hp>0 &&
 ['enemies','allies','shots','drops','choices'].every(k=>Array.isArray(s[k])) &&
 (s.phase!=='choice'||s.choices.length>0);
export function openBook(store,reduced=false) {
 let prev={},local=!!store;
 try {prev=JSON.parse(store.getItem(KEY))||{}} catch {local=false}
 const opts=prev.options||{};
 let valley;try{valley=JSON.parse(store.getItem(VALLEY))}catch{local=false}
 const known=valid(valley)&&valley.land?.bag&&valley.land?.down&&Array.isArray(valley.land?.freed)&&valley.player.outside;
 const data={record:natural(prev.record),runs:natural(prev.runs),wins:natural(prev.wins),
  seen:Array.isArray(prev.seen)?prev.seen.filter(v=>typeof v==='string'):[],
  active:valid(prev.active)&&!prev.active.land?prev.active:null,valley:known?initWanted(initNest(valley)):null,
  options:{audio:opts.audio!==false,music:opts.music!==false,calm:opts.calm??reduced,
   view:['auto','lush','paper','lite'].includes(opts.view)?opts.view:'auto'}};
 function write(key,value){try{store.setItem(key,JSON.stringify(value))}catch{local=false}}
 function save(){const {valley,...raid}=data;write(KEY,raid)}
 function discover(s){for (const id of [s.player.form,...s.allies.map(a=>a.kind)]) if(id&&!data.seen.includes(id))data.seen.push(id)}
 return {data,get local(){return local},save,
  keep(s){if(!valid(s)||!s.land)return;data.valley=clone({...s,events:[]});write(VALLEY,data.valley)},
  wild:()=>clone(data.valley),
  checkpoint(s){if(!valid(s)||s.land)return;discover(s);data.active=clone({...s,events:[]});save()},
  resume:()=>clone(data.active),
  finish(s){discover(s);data.record=Math.max(data.record,Math.floor(s.score));data.runs++;if(s.phase==='won')data.wins++;data.active=null;save()}
 };
}
