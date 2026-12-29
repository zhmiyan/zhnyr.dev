// A species extension on a real saved profile. Only the scratch catalog changes.
import assert from 'node:assert/strict';
import { cp, appendFile, mkdtemp, symlink, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { launch } from '../server/app.js';
import { trip } from './trip.mjs';
assert.ok(!process.env.BASE, 'isolated room only');
const root = process.cwd(),
  dir = await mkdtemp(join(tmpdir(), 'fish-book-')),
  file = join(dir, 'journal.sqlite');
let browser, room;
try {
  for (const folder of ['index.html', 'client', 'core', 'content', 'world'])
    await cp(folder, join(dir, folder), { recursive: true });
  await symlink(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
  process.chdir(dir);
  room = await launch({ port: 0, file });
  const { port } = room;
  process.env.BASE = `http://127.0.0.1:${port}/farlands/`;
  const route = await trip();
  browser = route.browser;
  const { base, p, ready, move, tap, wait, action, errors } = route;
  await p.goto(base);
  await ready();
  await action('brook');
  await wait(() => snap.me.bag.sunberry === 1);
  await move('z', 5);
  await move('x', -13.5);
  const name = await p.evaluate(() => snap.me.name);
  await p.goto('about:blank');
  await room.close();
  room = null;
  const path = join(dir, 'content', 'vale.js');
  await appendFile(
    path,
    `
 vale.items.dace={...vale.items.sprat,name:'Rain dace',color:'#2476ad'};
 vale.fishing.species.dace={...vale.fishing.species.sprat,fly:'Rain thread',min:220,max:240,xp:9};
 vale.market.orders.dace={price:8,target:4,xp:10,note:'Fresh for the steamer.'};
 `,
  );
  const { vale: book } = await import(pathToFileURL(path));
  room = await launch({ port, file, book });
  await p.goto(base);
  await ready();
  await action('reed');
  await tap('[data-fly=dace]');
  await tap('#pace');
  await tap('#cast');
  for (const stage of [0, 1]) {
    await wait(
      (i) =>
        snap.activity?.stage === i &&
        snap.activity.ready &&
        !document.querySelector('#pick').disabled,
      stage,
    );
    await p.keyboard.press('e');
  }
  await wait(() => snap.me.bag.dace === 1);
  await p.reload();
  await ready();
  const me = await p.evaluate(() => snap.me);
  assert.equal(me.name, name);
  assert.equal(me.bag.sunberry, 1);
  assert.equal(me.angles.dace.count, 1);
  assert.equal(me.xp.fishing, 9);
  assert.ok(me.angles.dace.best >= 220 && me.angles.dace.best <= 240);
  await p.keyboard.press('f');
  await tap('[data-fly=dace]');
  assert.match(await p.locator('#fish-stats').innerText(), /1 landed/);
  await tap('#close');
  await tap('#satchel');
  await tap('#market-link');
  assert.match(await p.locator('[data-stock=dace]').innerText(), /Rain dace/);
  assert.deepEqual(errors, []);
  console.log(
    'Only content/vale.js changed: saved berry → Rain dace caught through the journal → 9 Fishing XP, record, fish and new order after reload.',
  );
} finally {
  await browser?.close();
  await room?.close();
  process.chdir(root);
  await rm(dir, { recursive: true, force: true });
}
