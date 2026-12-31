// A seam extension on a real saved profile. Only the scratch catalog changes.
import assert from 'node:assert/strict';
import { cp, appendFile, mkdtemp, symlink, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { launch } from '../server/app.js';
import { trace } from '../core/quarry.js';
import { trip } from './trip.mjs';
assert.ok(!process.env.BASE, 'isolated room only');
const root = process.cwd(),
  dir = await mkdtemp(join(tmpdir(), 'jewel-book-')),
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
  const name = await p.evaluate(() => snap.me.name);
  await p.goto('about:blank');
  await room.close();
  room = null;
  const path = join(dir, 'content', 'vale.js');
  await appendFile(
    path,
    `
  vale.items.ironchip={...vale.items.sunrock,name:'Rust chip'};
  vale.items.agate={...vale.items.sunstone,name:'Fire agate'};
  vale.quarry.seams.iron={...vale.quarry.seams.dawn,rough:'ironchip',gem:'agate',gain:8,xp:11};
  vale.stations.push({...vale.stations.find(x=>x.id==='dawn'),id:'iron',name:'Rust seam',x:-4,z:45});
  vale.market.orders.agate={target:3,xp:9,price:17,note:'A bright stone for the clock.'};
  `,
  );
  const { vale: book } = await import(pathToFileURL(path));
  room = await launch({ port, file, book });
  await p.goto(base);
  await ready();
  assert.equal(await p.evaluate(() => snap.me.name), name);
  await tap('#satchel');
  await tap('#market-link');
  await tap('[data-stock=agate]');
  await tap('#track-order');
  await wait(() => document.querySelector('#following').innerText.includes('Mine Rust chip'));
  await move('z', 45);
  await move('x', -1.55);
  await action('iron');
  for (let t = 0; t < 44; t++) {
    const q = await p.evaluate(() => snap.quarry);
    if (q.until) break;
    const tile = trace(q).next;
    await tap(`[data-prism="${tile}"]`);
    await wait(
      (r) =>
        snap.quarry.rev > r &&
        document.querySelector('#prism-board').getAttribute('aria-busy') === 'false',
      q.rev,
    );
  }
  assert.equal(await p.evaluate(() => snap.me.xp.mining), 8);
  await tap('#close');
  await move('x', 0);
  await move('z', 39.4);
  await move('x', -4);
  await action('wheel');
  assert.equal(await p.locator('[data-seam=iron]').getAttribute('aria-pressed'), 'true');
  await tap('#quarry-act');
  await wait(() => snap.me.bag.agate === 1);
  await tap('#close');
  await move('x', 0);
  await move('z', -2.4);
  await move('x', -0.75);
  await action('nell');
  await tap('[data-market=bank]');
  await tap('[data-stock=agate]');
  await tap('#trade');
  await wait(() => snap.me.ledger?.banks.vale?.agate === 1);
  await p.reload();
  await ready();
  assert.equal(await p.evaluate(() => snap.me.ledger.banks.vale.agate), 1);
  await action('nell');
  await tap('[data-market=bank]');
  await tap('[data-stock=agate]');
  await tap('#trade');
  await wait(() => snap.me.bag.agate === 1);
  await tap('[data-market=orders]');
  await tap('[data-stock=agate]');
  await tap('#trade');
  await wait(() => snap.me.ledger.copper === 17);
  await p.reload();
  await ready();
  const me = await p.evaluate(() => snap.me);
  assert.equal(me.name, name);
  assert.equal(me.ledger.copper, 17);
  assert.equal(me.xp.refining, 11);
  assert.equal(me.minerals.cut.agate, 1);
  assert.equal(me.bag.sunberry, 1);
  assert.equal(me.bag.agate, undefined);
  assert.deepEqual(errors, []);
  console.log(
    'Only content/vale.js changed: prior profile → Rust seam → Fire agate → bank → reload → withdraw → 17 copper and 11 Refining XP persisted.',
  );
} finally {
  await browser?.close();
  await room?.close();
  process.chdir(root);
  await rm(dir, { recursive: true, force: true });
}
