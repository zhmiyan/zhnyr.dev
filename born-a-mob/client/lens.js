import {Effect,EffectAttribute,BlendFunction} from 'postprocessing';
import {Uniform} from 'three';
// The travelling lens samples back toward the play centre. Keep HUD, hazards
// and the middle third of the frame completely sharp, even on a full dash.
export function lens(){
 const u=new Uniform(0);
 const effect=new Effect('JellyLens',`uniform float sprint;
 void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor) {
  vec2 ray=uv-0.5;
  float rim=smoothstep(0.035,0.54,dot(ray,ray));
  vec2 d=ray*rim*sprint;
  vec3 c=inputColor.rgb;
  if (sprint>0.0004) {
   c=c*0.46+texture2D(inputBuffer,uv-d).rgb*0.29+texture2D(inputBuffer,uv-2.0*d).rgb*0.17+texture2D(inputBuffer,uv-3.0*d).rgb*0.08;
  }
  c*=1.0-0.30*rim;
  outputColor=vec4(c,inputColor.a);
 }`,{blendFunction:BlendFunction.NORMAL,attributes:EffectAttribute.CONVOLUTION,uniforms:new Map([['sprint',u]])});
 return {effect,setSpeed(v,calm){u.value=calm?0:v*v*.018},amount:()=>u.value,dispose:()=>effect.dispose()};
}
