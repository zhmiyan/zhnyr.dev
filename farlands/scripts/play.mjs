// UI-only actions; inspect the same snapshots available to the renderer (no save edits or teleporting).
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launch } from '../server/app.js';
const local = process.env.BASE ? null : await launch({ port: 0, file: ':memory:' });
const url = process.env.BASE || `http://127.0.0.1:${local.port}/farlands/`;
const out = process.env.QA_OUTPUT || 'qa-output';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-dev-shm-usage',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
});
const errors = [];
async function device(width, height, touch = false) {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
    deviceScaleFactor: Number(process.env.QA_DPR || 1),
  });
  const p = await context.newPage();
  p.setDefaultTimeout(30000);
  // Starting another software WebGL context may take longer than an in-game action.
  p.setDefaultNavigationTimeout(90000);
  p.on('requestfailed', (r) => console.warn('request failed', r.url(), r.failure()?.errorText));
  p.on('pageerror', (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text());
      errors.push(m.text());
    }
  });
  await p.addInitScript(() => {
    window.actions = [];
    const get = HTMLCanvasElement.prototype.getContext;
    const gl = new Set();
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      const result = get.call(this, type, ...args);
      if (type === 'webgl2' && result) {
        gl.add(result);
        window.glCount = gl.size;
      }
      return result;
    };
    window.WebSocket = class extends WebSocket {
      send(data) {
        const m = JSON.parse(data);
        if (m.type !== 'walk' && m.type !== 'ping') actions.push(m);
        super.send(data);
      }
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (e) => {
          const m = JSON.parse(e.data);
          if (m.type === 'state') window.snap = m;
          else actions.push(m);
        });
      }
    };
  });
  return p;
}
const ready = (p) =>
  p.waitForFunction(
    () => document.body.dataset.ready === 'yes' && window.snap,
    {},
    { timeout: 55000 },
  );
async function enter(p) {
  const res = await p.goto(url, { waitUntil: 'domcontentloaded' });
  assert.equal(res.status(), 200, 'missing game entry');
  await ready(p);
  await p.evaluate(() => document.fonts.ready);
  console.log('scene ready ms', await p.evaluate(() => performance.now()));
  assert.equal(await p.evaluate(() => window.glCount), 1, 'one WebGL context per traveler');
  assert.ok(
    await p.evaluate(() => {
      const c = document.querySelector('#field canvas');
      return (
        c.clientWidth === innerWidth &&
        c.clientHeight === innerHeight &&
        document.documentElement.scrollWidth === innerWidth
      );
    }),
  );
}
const shot = (p, name) => p.screenshot({ path: `${out}/${name}.png`, timeout: 45000 });
async function run() {
  const a = await device(1280, 800);
  await enter(a);
  await shot(a, 'vale');
  console.log('landscape', await a.locator('body').innerText());
  if (process.env.SHOT_ONLY) return;
  const b = await device(390, 844, true);
  await enter(b);
  await b.waitForFunction(() => snap.others.length > 0);
  await a.bringToFront();
  await a.waitForFunction(() => snap.others.length > 0);
  await a.waitForFunction(() => window.snap.delays.brook === undefined, null, { timeout: 48000 });
  await a.keyboard.press('e');
  await a.waitForFunction(() => snap.me.bag.sunberry === 1);
  await b.waitForFunction(() => snap.delays.brook > snap.now);
  assert.ok(await b.evaluate(() => !snap.me.bag.sunberry));
  await a.keyboard.press('b');
  await a.locator('#bag[open]').waitFor();
  await shot(a, 'satchel');
  await a.locator('button[data-eat="sunberry"]').click();
  await a.waitForFunction(() => !snap.me.bag.sunberry && snap.me.stats.hunger > 60);
  await a.keyboard.press('Escape');
  await a.waitForFunction(() => !document.querySelector('dialog[open]'));
  await a.keyboard.press('c');
  await a.waitForFunction(() => document.body.dataset.camera === 'first');
  await shot(a, 'eyes');
  await a.mouse.wheel(0, 550);
  await a.waitForFunction(() => document.body.dataset.camera === 'third');
  await a.mouse.click(610, 370);
  await a.waitForFunction(() => document.pointerLockElement);
  await a.mouse.move(680, 360);
  await a.keyboard.press('b');
  await a.waitForFunction(
    () => !document.pointerLockElement && document.querySelector('#bag[open]'),
  );
  await a.keyboard.press('Escape');
  await a.reload({ waitUntil: 'domcontentloaded' });
  await ready(a);
  assert.ok(
    await a.evaluate(
      () =>
        snap.me.found.includes('sunberry') && !snap.me.bag.sunberry && snap.me.xp.gathering === 10,
    ),
  );
  console.log('two players, exclusive harvest, consume, camera, lock, reload OK');
  await a.keyboard.down('w');
  await a.waitForFunction(
    () =>
      !document.querySelector('#pick').hidden &&
      document.querySelector('#pick span').textContent === 'Pick Dewplum',
    null,
    { polling: 20 },
  );
  await a.keyboard.up('w');
  await a.waitForFunction(() => snap.me.pos.z < 0 && !snap.moving && snap.ack > 0);
  const aid = await a.evaluate(() => snap.number);
  await b.waitForFunction((id) => snap.others.some((o) => o.number === id && o.pos.z < 0), aid);
  await a.waitForFunction(() => document.querySelector('#field').dataset.chunk === '0:-1');
  console.log('crossed seam', await a.evaluate(() => snap.me.pos));
  assert.equal(
    await a.locator('#pick span').textContent(),
    'Pick Dewplum',
    'the predicted and settled positions must both expose the correct interaction',
  );
  await a.keyboard.press('e');
  await a.waitForFunction(() => snap.me.bag.dewplum === 1);
  assert.equal(
    await a.evaluate(() => actions.filter((m) => m.type === 'pick' && m.id === 'bend').length),
    1,
  );
  await a.keyboard.down('w');
  await a.waitForFunction(
    () =>
      !document.querySelector('#pick').hidden &&
      document.querySelector('#pick span').textContent === 'Pick Bellpear',
    null,
    { polling: 20 },
  );
  await a.keyboard.up('w');
  await a.keyboard.press('e');
  await a.waitForFunction(() => snap.me.found.length === 3);
  await a.waitForFunction(() => document.body.dataset.crown === 'yes');
  await shot(a, 'wreath');
  console.log('collection', await a.evaluate(() => [snap.me.found, snap.me.xp]));
  await a.keyboard.down('s');
  await a.waitForFunction(() => snap.me.pos.z > 0.25, null, { polling: 25 });
  await a.keyboard.up('s');
  await a.waitForFunction(
    () => !snap.moving && document.querySelector('#field').dataset.chunk === '0:0',
  );
  await b.waitForFunction(
    (id) => snap.others.some((o) => o.number === id && o.pos.z > 0 && !o.moving),
    aid,
  );
  console.log('outward and return seam visible to both players');
  const num = await a.evaluate(() => snap.number);
  await a.close();
  await b.bringToFront();
  await b.waitForFunction((n) => !snap.others.some((o) => o.number === n), num);
  await shot(b, 'portrait');
  await b.locator('#satchel').tap();
  await b.locator('#bag[open]').waitFor();
  await b.locator('#close').tap();
  await b.locator('#camera').tap();
  await b.waitForFunction(() => document.body.dataset.camera === 'first');
  const session = await b.context().newCDPSession(b);
  const box = await b.locator('#stick').boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  const touch = (type, touchPoints) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [{ x, y, id: 1 }]);
  await touch('touchMove', [{ x, y: y - 44, id: 1 }]);
  await b.waitForFunction(() => snap.me.pos.z < 5);
  await touch('touchCancel', []);
  await b.waitForFunction(() => !snap.moving);
  await b.setViewportSize({ width: 844, height: 390 });
  await b.locator('#camera').tap();
  await b.waitForFunction(() => document.body.dataset.camera === 'third');
  await shot(b, 'landscape');
  assert.ok(await b.evaluate(() => document.documentElement.scrollWidth === 844));
  console.log('touch move, cancel, rotate and disconnect OK');
}
try {
  await run();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  if (local) await local.close();
}
