// A real journey. Observe confirmed positions to release ordinary keys. No inventory or position writes.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { launch } from '../server/app.js';
import { speed } from '../world/terrain.js';
import { vale } from '../content/vale.js';
import pkg from '../package.json' with { type: 'json' };

// Check both labels against the current package, not the release in which a journey debuted.
export async function checkRelease(p, tap) {
  const version = `v${pkg.version}`;
  assert.equal(await p.locator('#loading small').textContent(), version);
  await tap('#help');
  const footer = p.locator('#bag footer');
  await footer.waitFor({ state: 'visible' });
  assert.equal((await footer.innerText()).trim().toLowerCase().split(/\s+/).at(-1), version);
  await tap('#close');
}

export async function trip() {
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
      // Let Skia composite the 2D map without blocking the software WebGL renderer.
      ...(process.env.QA_CPU
        ? ['--disable-gpu-compositing', '--disable-accelerated-2d-canvas']
        : []),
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
  p.setDefaultTimeout(45000);
  p.setDefaultNavigationTimeout(90000);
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
      await p.screenshot({ path: out + '/' + name + '.png', scale: 'css', timeout: 45000 });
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
      const sent = await p.evaluate(
        ({ code, axis, length }) =>
          new Promise((resolve, reject) => {
            const key = (type) => dispatchEvent(new KeyboardEvent(type, { code }));
            const initial = window.latest;
            const timeout = setTimeout(() => {
              window.leg = null;
              key('keyup');
              if (window.latest !== initial) resolve(false);
              else reject(Error('no movement sent'));
            }, 12000);
            window.leg = {
              axis,
              length,
              stop() {
                window.leg = null;
                clearTimeout(timeout);
                queueMicrotask(() => {
                  key('keyup');
                  resolve(true);
                });
              },
            };
            key('keydown');
          }),
        { code, axis, length: Math.abs(to - start) },
      );
      await wait(() => snap.ack >= window.latest && !snap.moving);
      if (!sent)
        console.log(
          'Interrupted input; resume from confirmed position',
          await p.evaluate(() => snap.me.pos),
        );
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
      (h) =>
        document.querySelector('#clock').textContent.includes(String(h).padStart(2, '0') + ':'),
      hour,
    );
    await p.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
  }
  const ready = () => p.locator('body[data-ready=yes] #field canvas').waitFor({ timeout: 60000 });

  return { app, browser, p, shot, move, wait, tap, ready, action, daylight, errors, base, mobile };
}
