// A real journey. Observe confirmed positions to release ordinary keys. No inventory or position writes.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { launch } from '../server/app.js';
import { speed } from '../world/terrain.js';
import { vale } from '../content/vale.js';
const out = process.env.QA_OUTPUT || 'qa-output';
await mkdir(out, { recursive: true });
let hour = 12;
const app = process.env.BASE
  ? null
  : await launch({ port: 0, file: ':memory:', skyClock: () => (vale.cycleMs * hour) / 24 });
const base = process.env.BASE || `http://127.0.0.1:${app.port}/farlands/`;
const browser = await chromium.launch({
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-dev-shm-usage',
    '--disable-extensions',
    '--renderer-process-limit=2',
  ],
});
const errors = [];
const mobile = !!process.env.TOUCH;
const p = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1080, height: 675 },
  deviceScaleFactor: Number(process.env.QA_DPR || 0.73),
  isMobile: mobile,
  hasTouch: mobile,
});
p.setDefaultTimeout(31000);
p.setDefaultNavigationTimeout(65000);
p.on('pageerror', (e) => {
  console.log(e.message);
  errors.push(e.message);
});
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
await p.addInitScript((speed) => {
  window.speed = speed;
  window.WebSocket = class extends WebSocket {
    send(raw) {
      super.send(raw);
      const m = JSON.parse(raw);
      if (m.type !== 'walk') return;
      window.latest = m.seq;
      const leg = window.leg;
      if (!leg) return;
      for (const span of m.spans)
        leg.length -= Math.abs(span[leg.axis === 'x' ? 0 : 1]) * span[2] * window.speed * 0.001;
      if (leg.length <= 0.12) leg.stop();
    }
    constructor(...args) {
      super(...args);
      this.addEventListener('message', (e) => {
        const m = JSON.parse(e.data);
        if (m.type === 'state') window.snap = m;
        else if (m.type === 'error') window.refusal = m;
      });
    }
  };
}, speed);
const shot = async (name) => {
  if (!process.env.NO_SHOTS)
    await p.screenshot({ path: out + '/' + name + '.png', timeout: 45000 });
};
const tap = async (s) => {
  const el = p.locator(s);
  if (mobile) await el.tap();
  else await el.click();
};
const wait = (fn, args) => p.waitForFunction(fn, args, { polling: 45 });
async function move(axis, to) {
  // Release the key as soon as the outbound movement spans cover this leg. Server snapshots
  // can trail the player considerably, especially while the QA host is doing a software draw.
  for (let tries = 0; tries < 4; tries++) {
    const start = await p.evaluate((a) => snap.me.pos[a], axis);
    if (Math.abs(start - to) < 0.43) return;
    const sign = Math.sign(to - start);
    const code = axis === 'x' ? (sign > 0 ? 'KeyD' : 'KeyA') : sign > 0 ? 'KeyS' : 'KeyW';
    await p.evaluate(
      ({ code, axis, length }) =>
        new Promise((resolve, reject) => {
          const key = (type) => dispatchEvent(new KeyboardEvent(type, { code }));
          const timeout = setTimeout(() => {
            window.leg = null;
            key('keyup');
            reject(Error('no movement sent'));
          }, 12000);
          window.leg = {
            axis,
            length,
            stop() {
              window.leg = null;
              clearTimeout(timeout);
              queueMicrotask(() => {
                key('keyup');
                resolve();
              });
            },
          };
          key('keydown');
        }),
      { code, axis, length: Math.abs(to - start) },
    );
    await wait(() => snap.ack >= window.latest && !snap.moving);
  }
  const at = await p.evaluate((a) => snap.me.pos[a], axis);
  assert.ok(Math.abs(at - to) < 0.6, `stalled on ${axis} at ${at} heading to ${to}`);
}
async function action(id) {
  await wait(
    (id) =>
      document.querySelector('#pick').dataset.target === id &&
      !document.querySelector('#pick').disabled,
    id,
  );
  if (mobile) await tap('#pick');
  else await p.keyboard.press('e');
}
async function daylight(h) {
  if (!app) return;
  hour = h;
  await wait(
    (h) => document.querySelector('#clock').textContent.includes(String(h).padStart(2, '0') + ':'),
    hour,
  );
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
const ready = () => p.locator('body[data-ready=yes] #field canvas').waitFor({ timeout: 60000 });
async function route() {
  await p.goto(base);
  await ready();
  assert.equal(await p.locator('.vital').count(), 5, 'five vitals expected');
  await shot('arrival');
  await tap('#places');
  await tap('[data-pin="common"]');
  await action('brook');
  await wait(() => snap.me.bag.sunberry === 1);
  await move('z', -2);
  await action('bend');
  await wait(() => snap.me.bag.dewplum === 1);
  if (process.env.BATCH) {
    await move('z', -4);
    await move('x', 5);
    await action('brook-east');
    await wait(() => snap.me.bag.sunberry === 2);
    await move('x', 0);
  }
  await move('z', -9.5);
  await action('gate');
  await wait(() => snap.me.bag.bellpear === 1);
  await daylight(18);
  await shot('village');
  await move('z', -13.9);
  await action('lane');
  await wait(() => snap.me.bag.dewplum === 2);
  await move('x', -0.94);
  await action('common');
  await shot('recipes');
  if (process.env.BATCH) {
    await tap('[data-recipe=roast]');
    await tap('[aria-label="One more"]');
    assert.match(await p.locator('#make').textContent(), /× 2/);
    await tap('#make');
    await wait(() => snap.activity?.count === 2);
    // A GPU screenshot can outlast a whole short recipe. Stop it before doing any file I/O.
    await action('cancel');
    await wait(() => !snap.activity);
    assert.equal(await p.evaluate(() => snap.me.bag.sunberry), 2);
    assert.equal(await p.evaluate(() => snap.me.xp.cooking || 0), 0);
    console.log('Two-serving button and interruption verified');
    await action('common');
  }
  await tap('[data-recipe=tea]');
  await tap('#make');
  await wait(() => snap.activity?.action === 'cook');
  await wait(() => snap.me.bag.tea === 1 && !snap.activity);
  assert.equal(await p.evaluate(() => snap.me.xp.cooking), 15);
  await tap('#satchel');
  await tap('[data-eat=tea]');
  await wait(() => !snap.me.bag.tea && snap.me.stats.thirst > 85);
  await tap('#close');
  await daylight(0);
  await action('common');
  await tap('[data-do=rest]');
  await wait(() => snap.activity?.action === 'rest');
  await shot('rest');
  await wait(() => !snap.activity && snap.me.stats.sleep > 60);
  await move('x', 0);
  await move('z', -18.5);
  await action('pump');
  await wait(() => snap.me.stats.thirst > 98);
  await move('z', -16.22);
  await move('x', -7);
  await move('z', -19.65);
  await action('mara');
  await p.locator('[data-to=sleep]').waitFor();
  await shot('keeper');
  await tap('[data-to=sleep]');
  await tap('[data-to="@iris"]');
  await move('z', -21.18);
  await move('x', -5.25);
  await action('iris');
  await wait(() => snap.activity?.action === 'sleep');
  await shot('bed');
  await wait(() => !snap.activity && snap.me.stats.sleep > 98 && snap.me.stats.hp === 100);
  await daylight(12);
  await move('x', -7);
  await move('z', -10.2);
  await move('x', 9);
  await move('z', -14.5);
  await action('oven');
  assert.equal(await p.locator('[data-recipe=tart]').getAttribute('data-locked'), 'true');
  await tap('[data-recipe=stew]');
  await tap('#make');
  await wait(() => snap.me.bag.stew === 1);
  await wait(() => snap.me.xp.cooking === 30);
  await action('oven');
  assert.equal(await p.locator('[data-recipe=tart]').getAttribute('data-locked'), 'false');
  await shot('stove');
  await tap('#close');
  await p.reload();
  await ready();
  assert.ok(
    await p.evaluate(
      () => snap.me.bag.stew === 1 && snap.me.xp.cooking === 30 && snap.me.stats.sleep > 90,
    ),
  );
  console.log(
    'hearth route',
    await p.evaluate(() => [
      snap.me.xp,
      snap.me.bag,
      document.querySelector('#clock').textContent,
      snap.me.stats,
    ]),
  );
  if (mobile) {
    await p.setViewportSize({ width: 844, height: 390 });
    await tap('#places');
    await shot('routes-wide');
    await tap('#close');
  }
  assert.deepEqual(errors, []);
}
try {
  await route();
} catch (e) {
  console.error(
    await p
      .evaluate(() => [
        document.body.innerText,
        window.snap?.me,
        window.snap?.report,
        window.refusal,
      ])
      .catch(() => null),
  );
  await shot('issue');
  throw e;
} finally {
  await browser.close();
  await app?.close();
}
