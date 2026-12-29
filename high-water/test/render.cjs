const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createCanvas,loadImage } = require('@napi-rs/canvas');
const wasm = new WebAssembly.Instance(new WebAssembly.Module(readFileSync('build/tide.wasm'))).exports;
const art = 'earth bay heels mark storm tide ruin reef hill seed dawn tree echo'.split(' ');
const width=640,height=360;
assert.equal(typeof wasm.paint,'function','Wasm must paint the frames');
(async()=>{
 const ctx=createCanvas(1664,936).getContext('2d');
 for(const t of [2,8,14,19,27,36,47,58,68,78,91,97,104,113,122]){
   const shot=wasm.shot(t), plate=art[wasm.plate(shot)], img=await loadImage(`art/${plate}.webp`);
   assert.deepEqual([img.width,img.height],[1664,936]);
   ctx.drawImage(img,0,0);
   new Uint8Array(wasm.memory.buffer,wasm.input(0),1664*936*4).set(ctx.getImageData(0,0,1664,936).data);
   function capture(s){
     const ptr=wasm.paint(shot,s,width,height,0,0);
     const pix=Buffer.from(new Uint8Array(wasm.memory.buffer,ptr,width*height*4));
     assert.ok(wasm.count()>0 && wasm.count()<=2048);
     assert.ok(new Float32Array(wasm.memory.buffer,wasm.sprites(),wasm.count()*8).every(Number.isFinite));
     assert.ok(pix.filter((b,i)=>i%4===1 && b>20).length>600,'empty: '+plate);
     return pix;
   }
   const a=capture(t), b=capture(t+.7);assert.deepEqual(a,capture(t));
   const d=a.filter((v,i)=>Math.abs(v-b[i])>4).length;
   assert.ok(d>2000,'stalled shot: '+plate);
   const start=performance.now();for(let f=0;f<15;f++) wasm.paint(shot,t+f/24,1280,720,0,0);
   console.log(shot,plate,d,((performance.now()-start)/15).toFixed(1),'ms/frame 720p');
 }
})();
