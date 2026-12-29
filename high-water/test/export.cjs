const assert=require('node:assert/strict');
const fs=require('node:fs');
const {loadImage,createCanvas}=require('@napi-rs/canvas');
const {lines,dates}=require('../src/film.js');
assert.equal(lines.length,14);
for(const [i,[a,b,text]] of lines.entries()){
 assert.ok(b-a>2 && text.length/(b-a)<17);
 if(i)assert.ok(a>=lines[i-1][1]);
}
assert.deepEqual(dates.map(d=>d[2]),[2027,2050,2100,2200]);
assert.ok(fs.existsSync('dist/preview.jpg'),'missing social preview');
(async()=>{
 for(const name of ['dist/preview.jpg','build/9.jpg','build/29.jpg','build/57.jpg','build/91.jpg','build/113.jpg']){
  const im=await loadImage(name);const ctx=createCanvas(160,90).getContext('2d');ctx.drawImage(im,0,0,160,90);
  assert.ok(ctx.getImageData(0,0,160,90).data.filter((v,i)=>i%4===1 && v>145).length>75);
  console.log(name,im.width,im.height,'OK');
 }
})();
