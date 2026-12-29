// Real data-only change in a private copy. No test item is shipped to the live valley.
import { mkdtemp, cp, rm, symlink, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { launch } from '../server/app.js';
const root = process.cwd(),
  folder = await mkdtemp(join(tmpdir(), 'farlands-extend-'));
let app, browser;
try {
  for (const entry of ['client', 'index.html', 'world', 'content', 'core'])
    await cp(entry, join(folder, entry), { recursive: true });
  await symlink(join(root, 'node_modules'), join(folder, 'node_modules'), 'dir');
  process.chdir(folder);
  const file = join(folder, 'test.sqlite');
  app = await launch({ port: 0, file });
  const port = app.port;
  browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({
    viewport: { width: 640, height: 460 },
    deviceScaleFactor: 0.68,
    hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(45000);
  const url = `http://127.0.0.1:${port}/farlands/`;
  await page.goto(url);
  await page.locator('body[data-ready=yes] #field canvas').waitFor();
  assert.match(await page.locator('#pick').innerText(), /Sunberry/);
  const before = await page.locator('#player').textContent();
  await page.goto('about:blank');
  await app.close();
  app = null;
  const path = 'content/vale.js';
  const extra = {
    name: 'River fig',
    shape: 'plum',
    color: '#fc8b32',
    limit: 5,
    effects: [
      { stat: 'hunger', amount: 12 },
      { stat: 'thirst', amount: 18 },
    ],
  };
  await writeFile(
    path,
    (await readFile(path, 'utf8')) +
      `\nvale.items.riverfig=${JSON.stringify(extra)};\nvale.plants.briar.item='riverfig';\nvale.market.orders.riverfig={price:11,target:3,xp:9,note:'For tomorrow’s pies.'};\nvale.trail.push(['fig-a','briar',0.4,4.6],['fig-b','briar',1.3,4.9]);\nvale.collection.goal[0]='riverfig';\nvale.threads.fields.coat.options.moss={label:'Moss',color:'#537e48'};\n`,
  );
  const { vale: book } = await import('node:url').then(
    ({ pathToFileURL }) => import(pathToFileURL(join(folder, path))),
  );
  app = await launch({ port, file, book });
  await page.goto(url);
  await page.locator('body[data-ready=yes] #field canvas').waitFor();
  assert.equal(await page.locator('#player').textContent(), before);
  assert.match(await page.locator('#pick').innerText(), /River fig/);
  await page.locator('#pick').tap();
  await page.locator('#satchel').tap();
  await page.getByRole('button', { name: 'Eat River fig' }).tap();
  await page.waitForFunction(() =>
    ['hunger', 'thirst'].every(
      (stat, i) => +document.querySelector(`[data-stat=${stat}] b`).textContent > [55, 66][i],
    ),
  );
  await page.locator('#close').tap();
  await page.locator('#wardrobe').tap();
  await page.locator('[data-tab=dyes]').tap();
  await page.locator('[data-field=coat][data-choice=moss]').tap();
  await page.waitForFunction(() =>
    document.querySelector('#mirror').dataset.painted?.includes('moss'),
  );
  await page.locator('#wear').tap();
  await page.locator('#bag').waitFor({ state: 'hidden' });
  await page.reload();
  await page.locator('body[data-ready=yes] #field canvas').waitFor();
  assert.equal(await page.locator('#player').textContent(), before);
  assert.match(await page.locator('#contents').textContent(), /River fig × 0/);
  await page.locator('#wardrobe').tap();
  await page.locator('[data-tab=dyes]').tap();
  assert.equal(
    await page.locator('[data-field=coat][data-choice=moss]').getAttribute('aria-pressed'),
    'true',
  );
  await page.locator('#close').tap();
  // Two more fruit from the same data-only edit. Sell in one batch and
  // confirm the durable receipt and the partially funded order on reload.
  for (const n of [1, 2]) {
    await page.locator('#pick').tap();
    await page.waitForFunction((n) => +document.querySelector('#count').textContent === n, n);
    await page.waitForTimeout(225);
  }
  await page.locator('#satchel').tap();
  await page.locator('#market-link').tap();
  await page.locator('[data-stock=riverfig]').tap();
  await page.locator('#track-order').tap();
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const press = (type) => dispatchEvent(new KeyboardEvent(type, { code: 'KeyW' }));
        const tick = setInterval(() => {
          if (document.querySelector('#pick').dataset.target === 'nell') {
            clearInterval(tick);
            clearTimeout(timer);
            press('keyup');
            resolve();
          }
        }, 20);
        const timer = setTimeout(() => {
          clearInterval(tick);
          press('keyup');
          reject(Error('Nell not reached'));
        }, 5000);
        press('keydown');
      }),
  );
  await page.locator('#pick').tap();
  await page.locator('#all-units').tap();
  assert.equal(await page.locator('#units').textContent(), '2');
  await page.locator('#less').tap();
  assert.equal(await page.locator('#units').textContent(), '1');
  await page.locator('#more').tap();
  assert.match(await page.locator('#trade').textContent(), /22 copper/);
  await page.locator('#trade').tap();
  await page.waitForFunction(() => document.querySelector('#wallet').textContent === '22 copper');
  await page.reload();
  await page.locator('body[data-ready=yes] #field canvas').waitFor();
  assert.equal(await page.locator('#player').textContent(), before);
  await page.locator('#satchel').tap();
  await page.locator('#market-link').tap();
  assert.equal(await page.locator('#wallet').textContent(), '22 copper');
  assert.match(await page.locator('[data-stock=riverfig]').textContent(), /1 left/);
  assert.match(await page.locator('#receipt').textContent(), /18 Commerce XP/);
  assert.deepEqual(errors, []);
  console.log(
    'PASS: only content/vale.js changed. Existing save → River fig → tap, eat, both meters rise → reload with discovery, Moss dye, two-unit sale, 22 copper, 18 Commerce XP and 1 unit outstanding.',
  );
} finally {
  await browser?.close();
  if (app) await app.close();
  process.chdir(root);
  await rm(folder, { recursive: true, force: true });
}
