// A crop extension on a real saved profile. Only the scratch catalog changes.
import assert from 'node:assert/strict';
import { cp, appendFile, mkdtemp, symlink, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { launch } from '../server/app.js';
import { trip } from './trip.mjs';
assert.ok(!process.env.BASE, 'isolated room only');
const root = process.cwd(),
  dir = await mkdtemp(join(tmpdir(), 'seed-book-')),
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
  await move('z', -2.3);
  await move('x', -0.7);
  await action('nell');
  await tap('[data-stock=sunberry]');
  await tap('#trade');
  await wait(() => snap.me.ledger?.copper === 5);
  await tap('#close');
  await move('z', 2.5);
  await move('x', 12);
  await move('z', 1.16);
  await action('alder');
  const commit = async (n) => {
    await tap('#commit-piece');
    await wait(
      (rev) =>
        snap.plots.alder.rev === rev &&
        document.querySelector('#shop-plan').getAttribute('aria-busy') === 'false',
      n,
    );
  };
  await commit(1);
  await tap('[data-cell="3"]');
  await commit(2);
  await p.locator('#pick-part').selectOption('box');
  await commit(3);
  await tap('#close');
  await move('z', -2.1);
  const name = await p.evaluate(() => snap.me.name);
  await p.goto('about:blank');
  await room.close();
  room = null;
  const path = join(dir, 'content', 'vale.js');
  await appendFile(
    path,
    `
  vale.items.turnip={...vale.items.radish,name:'Pearl turnip',color:'#dfa4ce'};
  vale.garden.seeds.turnip={...vale.garden.seeds.radish,ms:7500,xp:8};
  vale.market.orders.turnip={target:4,xp:7,price:5,note:'Pearl turnips for the cook.'};
  `,
  );
  const { vale: book } = await import(pathToFileURL(path));
  room = await launch({ port, file, book });
  await p.goto(base);
  await ready();
  await wait(() => document.querySelector('#pick').dataset.target);
  if ((await p.locator('#pick').getAttribute('data-target')) === 'alder') await tap('#switch');
  await action('work:alder:3:3');
  await tap('[data-seed=turnip]');
  assert.match(await p.locator('#farm-eyebrow').textContent(), /Home planter/);
  await tap('#garden-act');
  await wait(() => snap.me.farm?.beds[0]?.seed === 'turnip');
  await tap('#close');
  await move('z', 2.5);
  await move('x', 0);
  await move('z', 16.87);
  await move('x', 5.56);
  await action('honeyfield');
  await tap('button[data-bed="0"]');
  await wait(() => document.querySelector('#garden-act').dataset.op === 'harvest');
  await tap('#garden-act');
  await wait(() => snap.me.bag.turnip === 2);
  await p.reload();
  await ready();
  const me = await p.evaluate(() => snap.me);
  assert.equal(me.name, name);
  assert.equal(me.ledger.copper, 1);
  assert.equal(me.xp.farming, 8);
  assert.equal(me.farm.picked.turnip, 1);
  await tap('#satchel');
  assert.equal(await p.locator('[data-eat=turnip]').count(), 1);
  await tap('#market-link');
  assert.match(await p.locator('[data-stock=turnip]').innerText(), /Pearl turnip/);
  assert.equal(
    await p.locator('[data-stock=turnip] .seed-art').count(),
    1,
    'Use the seed illustration in the market',
  );
  assert.deepEqual(errors, []);
  console.log(
    'Only content/vale.js changed: old owned planter → Pearl turnip → harvested at Honeyfield → 8 Farming XP, 2 roots and new order persisted.',
  );
} finally {
  await browser?.close();
  await room?.close();
  process.chdir(root);
  await rm(dir, { recursive: true, force: true });
}
