// Deterministic compositing for the public poster, rushes and video master.
const {GlobalFonts,createCanvas,loadImage}=require('@napi-rs/canvas');
const {once}=require('node:events');
const fs=require('node:fs');
const {makeFilm,paintings,smallCaps,setText}=require('./src/film.js');
const wasm=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('build/tide.wasm'))).exports;
GlobalFonts.registerFromPath('art/cormorant.woff2','Cormorant');
GlobalFonts.registerFromPath('art/plex.woff2','Plex');
const video=process.argv.includes('--video');
const units=video ? 90:80;
const output=createCanvas(16*units,9*units),ctx=output.getContext('2d');
const photo=createCanvas(1664,936).getContext('2d');
const images=[];
async function main(){
 for(const name of paintings)images.push(await loadImage(`art/${name}.webp`));
 const frame=makeFilm(wasm,ctx,createCanvas,(id,target)=>{
   photo.drawImage(images[id],0,0);target.set(photo.getImageData(0,0,1664,936).data);
 });
 if(video){
  for(let f=0;f<wasm.duration()*24;++f){
   frame(f/24,units);
   if(!process.stdout.write(output.data()))await once(process.stdout,'drain');
   if(f%240===0)console.error('second',f/24);
  }
  console.error('frames written:',wasm.duration()*24);
  return;
 }
 fs.mkdirSync('dist',{recursive:true});
 for(const t of [2,9,15,21,29,36,40,47,54,57,62,69,79,86,91,97,106,113,123]){
  frame(t,units);fs.writeFileSync(`build/${t}.jpg`,output.toBuffer('image/jpeg',92));
 }
 frame(0,units,false,false,true);
 ctx.fillStyle='#ffad7e';smallCaps(ctx,'EARTH    2027 — 2200',126,291,20,4);
 ctx.fillStyle='#fff6e3';setText(ctx,160,'Cormorant');ctx.fillText('A Little',115,463);ctx.fillText('Higher',115,598);
 const card=createCanvas(1200,630);card.getContext('2d').drawImage(output,0,-23,1200,675);
 fs.writeFileSync('dist/preview.jpg',card.toBuffer('image/jpeg',93));
}
main().catch(e=>{console.error(e);process.exitCode=1});
