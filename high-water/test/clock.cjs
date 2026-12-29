const assert = require('node:assert/strict');
const fs = require('node:fs');
const file = 'build/tide.wasm';
assert.ok(fs.existsSync(file),'Build a Wasm cut of the film first');
const mod = new WebAssembly.Module(fs.readFileSync(file));
const film = new WebAssembly.Instance(mod,{}).exports;
assert.equal(film.duration(),126);
let last = -1;
for (let f = -5; f<=film.duration()*24+5; ++f) {
  const t=f/24, shot=film.shot(t), a=film.dissolve(t);
  assert.equal(film.year(t),t<25.5 ? 2027 : t<54.5 ? 2050 : t<87.5 ? 2100 : 2200);
  assert.ok(a>=0 && a<=1);
  assert.ok(shot===last || shot===last+1);
  assert.ok(film.plate(shot)>=0 && film.plate(shot)<13);
  last=shot;
}
assert.equal(last,14);
assert.ok(film.dissolve(54)>0.5); // damaged school becomes the reef
assert.equal(film.dissolve(126),0);
console.log('Wasm edit: four eras, all shots and dissolves at 24 fps OK');
