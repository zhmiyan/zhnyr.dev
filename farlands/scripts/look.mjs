// Drive a real browser. Observe the rendered heading without adding runtime debug hooks.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { launch } from '../server/app.js';
const app = process.env.BASE ? null : await launch({ port: 0, file: ':memory:' });
const url = process.env.BASE || `http://127.0.0.1:${app.port}/farlands/`;
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
});
const errors = [];
async function open(mode) {
  const ctx = await browser.newContext({
    viewport: mode === 'touch' ? { width: 390, height: 844 } : { width: 1120, height: 660 },
    deviceScaleFactor: 0.52,
    isMobile: mode === 'touch',
    hasTouch: mode === 'touch',
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(35000);
  p.setDefaultNavigationTimeout(65000);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript((mode) => {
    window.probes = [];
    window.deltas = [];
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement)
        deltas.push([e.movementX, e.movementY, e.buttons, e.isTrusted]);
    });
    const request = HTMLCanvasElement.prototype.requestPointerLock;
    HTMLCanvasElement.prototype.requestPointerLock = function (...args) {
      probes.push(performance.now());
      if (mode === 'denied')
        return Promise.reject(new DOMException('Unavailable', 'NotAllowedError'));
      return request.apply(this, args);
    };
    window.WebSocket = class extends WebSocket {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (e) => {
          const m = JSON.parse(e.data);
          if (m.type === 'state') window.snap = m;
        });
      }
    };
  }, mode);
  // Only instrument local renders. Live checks exercise unchanged public bytes.
  if (app)
    await p.route('**/client/view.js', async (r) => {
      const source = await r.fetch();
      const body = (await source.text()).replace(
        'renderer.render(scene, cam);',
        `renderer.render(scene, cam);window.heading=cam.rotation.y;window.painted=(window.painted||0)+1;`,
      );
      await r.fulfill({ response: source, body });
    });
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => document.body.dataset.ready === 'yes' && window.snap);
  return p;
}
const read = (p) =>
  p.evaluate(() => ({
    native: document.pointerLockElement === document.querySelector('#field canvas'),
    cursor: getComputedStyle(document.querySelector('#field canvas')).cursor,
    heading: window.heading,
    probes: probes.length,
    delta: deltas.slice(-3),
    hint: document.querySelector('#keys').innerText,
    dialog: document.querySelector('#bag').open,
  }));
async function unlocked(p) {
  await p.waitForFunction(
    () =>
      !document.pointerLockElement &&
      getComputedStyle(document.querySelector('#field canvas')).cursor !== 'none',
    null,
    { timeout: 4000 },
  );
  const s = await read(p);
  assert.notEqual(s.cursor, 'none');
  assert.ok(!s.native);
}
async function locked(p) {
  await p.waitForFunction(
    () =>
      document.pointerLockElement === document.querySelector('#field canvas') &&
      getComputedStyle(document.pointerLockElement).cursor === 'none',
    null,
    { timeout: 5000 },
  );
}
try {
  const p = await open('desktop');
  const start = await read(p);
  if (process.env.QA_OUTPUT) await p.screenshot({ path: process.env.QA_OUTPUT + '/entry.png' });
  await p.locator('#help').click();
  await unlocked(p);
  await p.keyboard.press('Escape');
  assert.equal((await read(p)).probes, 0);
  await p.mouse.move(468, 322);
  await p.mouse.down();
  await p.mouse.move(470, 323);
  await p.mouse.up();
  await p.waitForTimeout(250);
  const s = await read(p);
  console.log('slight motion at click', s);
  assert.ok(s.native, 'a two-pixel wobble must not prevent native capture');
  await locked(p);
  assert.equal(s.probes, 1);
  assert.equal(s.cursor, 'none');
  if (app) assert.ok(Math.abs(s.heading - start.heading) < 0.02, 'no camera jump on entry');
  await p.mouse.move(544, 323);
  await p.waitForFunction(() => deltas.some((d) => !d[2] && d[3] && d[0] !== 0));
  if (app) {
    await p.waitForFunction((y) => Math.abs(window.heading - y) > 0.05, s.heading);
    const yaw = await p.evaluate(() => {
      document.dispatchEvent(
        new MouseEvent('mousemove', { movementX: 51, movementY: 0, buttons: 0 }),
      );
      return window.heading;
    });
    await p.waitForFunction((y) => Math.abs(window.heading - y) > 0.05, yaw);
  }
  console.log('relative look without holding', await read(p));
  if (process.env.QA_OUTPUT) await p.screenshot({ path: process.env.QA_OUTPUT + '/locked.png' });
  await p.keyboard.press('c');
  await p.waitForFunction(() => document.body.dataset.camera === 'first');
  await locked(p);
  await p.keyboard.press('b');
  await p.locator('#bag[open]').waitFor();
  await unlocked(p);
  await p.keyboard.press('Escape');
  await p.mouse.move(380, 210);
  await unlocked(p);
  await p.keyboard.press('l');
  await locked(p);
  await p.keyboard.press('l');
  await unlocked(p);
  await p.keyboard.press('l');
  await locked(p);
  await p.keyboard.press('Escape');
  await unlocked(p);
  await p.waitForTimeout(1350);
  await p.mouse.click(555, 325);
  await locked(p);
  await p.evaluate(() => dispatchEvent(new Event('blur')));
  await unlocked(p);
  await p.mouse.move(460, 333);
  await unlocked(p);
  assert.ok(await p.evaluate(() => Object.keys(snap.me.bag).length === 0), 'entry must not gather');
  console.log('first person, satchel, L, Esc, blur and no recapture OK');
  await p.context().close();
  if (app) {
    const d = await open('denied');
    const before = await read(d);
    await d.mouse.move(415, 305);
    await d.mouse.down();
    await d.mouse.move(510, 310, { steps: 4 });
    await d.mouse.up();
    await d.waitForFunction((y) => Math.abs(heading - y) > 0.1, before.heading);
    await unlocked(d);
    assert.equal((await read(d)).probes, 1);
    assert.match(await d.locator('#keys').textContent(), /drag/i);
    await d.context().close();
    const t = await open('touch');
    await t.touchscreen.tap(210, 383);
    await unlocked(t);
    assert.equal((await read(t)).probes, 0);
    await t.context().close();
    console.log('refused permission keeps drag, touchscreen never requests lock');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  if (app) await app.close();
}
