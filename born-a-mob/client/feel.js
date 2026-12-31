export const clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
export const damp=(a,b,k,t)=>a+(b-a)*(1-Math.exp(-k*t));
const beats={
 trick:[0,0,7,'#66eaff'],pop:[.075,.009,12,'#9ffaff'],seal:[.06,.012,10,'#ffd45b'],writ:[.06,.02,14,'#ffcf47'],
 hit:[.024,.003,3,'#fff3b2'],hurt:[.14,.038,9,'#ff684b'],kill:[.08,.021,9,'#ffd251'],
 dash:[.025,0,4,'#58ffdd'],slam:[.18,.024,14,'#ffae30'],pickup:[0,0,3,'#95ff93'],
 perfect:[.08,.04,12,'#fffacc'],evolve:[.1,0,15,'#88faff'],win:[.07,0,15,'#ffed63']
};
export function impact(e,calm=false){
 const [kick,freeze,n,color]=beats[e.type]||[0,0,0,'#fff'];
 const v=clamp(e.power||1,.35,2);
 return {shake:calm?0:Math.min(.32,kick*v),freeze:calm?0:freeze*v,sparks:Math.round(n*v*(calm?.22:1)),color};
}
