import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
const text=path=>read(new URL('../'+path,import.meta.url),'utf8');
test('offer headings distinguish forge from second recruit; hearts read differently from gold',()=>{
 const ui=text('client/main.js');assert.match(ui,/Forge[^,]+','Grow your brood/);assert.match(text('client/ink.js'),/kind==='heart'/);
});
test('clean menu, assets and version stamp match the new game and lockfile',()=>{
 const version=JSON.parse(text('package.json')).version;
 const ui=text('client/index.html');assert.match(ui,/<title>Born a Mob/);assert(ui.includes('v'+version));
 assert(ui.includes('game-0-4-0.js')&&ui.includes('game-0-4-0.css'));
 assert.equal(version,'0.4.0');assert.equal(JSON.parse(text('package-lock.json')).packages[''].version,version);
 for(const id of ['wilds','wanted','decoy','atlas','use','start','dash','slam','pause','stick','world','paint','guide','settings','continue','veil'])assert(ui.includes(`id="${id}"`),id);
 for(const item of ['wanted','mossgate','ring','bud','crown','thorn','ember','frost','bat','wisp','mushroom','squire','knight','archer','champion','mage','slam','dash','gem','royal'].filter(n=>n!=='knight'))assert.equal(text(`assets/${item}.webp`).slice(0,4),'RIFF');
});
