// Observe the actual camera/character after draw; hold inbound packets, never alter a server decision.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { launch } from '../server/app.js';
const app = await launch({ port: 0, file: ':memory:' });
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 620, height: 400 },
    deviceScaleFactor: 0.6,
    hasTouch: true,
  });
  page.setDefaultTimeout(50000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/client/view.js', async (r) => {
    const source = await r.fetch();
    const body = (await source.text()).replace(
      'renderer.render(scene, cam);',
      `renderer.render(scene, cam);
   if(window.cutAt!==undefined&&!document.querySelector('#connection').hidden)window.maxDrift=Math.max(window.maxDrift||0,Math.abs(window.cutAt-pivot.x));
   window.rendered={x:pivot.x,z:pivot.z,cam:cam.position.toArray(),moving:state.moving,frame:(window.rendered?.frame||0)+1};`,
    );
    await r.fulfill({ response: source, body });
  });
  await page.addInitScript(() => {
    window.wire = [];
    window.held = [];
    window.pause = false;
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyW') {
        window.pause = true;
        window.down = rendered.frame;
        window.pressed = performance.now();
      }
    });
    window.WebSocket = class extends WebSocket {
      constructor(...args) {
        super(...args);
        window.link = this;
        this.addEventListener('message', (e) => {
          if (window.pause) {
            e.stopImmediatePropagation();
            held.push(e.data);
            return;
          }
          const m = JSON.parse(e.data);
          if (m.type === 'state') window.accepted = m;
        });
      }
      send(raw) {
        wire.push(JSON.parse(raw));
        super.send(raw);
      }
    };
    window.resume = () => {
      window.pause = false;
      for (const data of held.splice(0)) link.dispatchEvent(new MessageEvent('message', { data }));
    };
  });
  await page.goto(`http://127.0.0.1:${app.port}/farlands/`);
  // Wait for the WebGL warm-up and first post-paint round trip before measuring inputs.
  await page.waitForFunction(
    () =>
      window.rendered?.frame > 8 && document.querySelector('#network').textContent.includes(' ms'),
  );

  const initial = await page.evaluate(() => rendered);
  await page.keyboard.down('w');
  await page.waitForFunction(
    () => rendered.frame > down && held.length > 0 && rendered.z < accepted.me.pos.z,
    null,
    { polling: 15, timeout: 5000 },
  );
  const first = await page.evaluate(() => ({
    rendered,
    serverZ: accepted.me.pos.z,
    held: held.length,
    down,
    elapsed: performance.now() - pressed,
    firstWalk: wire.find((m) => m.type === 'walk'),
  }));
  console.log('incoming snapshots withheld', initial, first);
  assert.ok(
    first.rendered.z < initial.z &&
      first.rendered.cam[2] < initial.cam[2] &&
      first.serverZ === initial.z,
    'must walk before a reply',
  );
  await page.keyboard.up('w');
  await page.waitForFunction(() => !rendered.moving);
  const stopped = await page.evaluate(() => rendered);
  await page.waitForFunction((f) => rendered.frame > f, stopped.frame);
  assert.equal(
    await page.evaluate(() => rendered.z),
    stopped.z,
    'release must stop the local camera immediately',
  );
  await page.evaluate(() => resume());
  await page.waitForFunction(
    () => accepted.ack > 0 && !accepted.moving && Math.abs(accepted.me.pos.z - rendered.z) < 0.001,
  );
  console.log('settled', await page.evaluate(() => [rendered.z, accepted.me.pos.z, accepted.ack]));
  await page.waitForFunction(() => document.querySelector('#network').textContent.includes(' ms'));
  // Drop a real socket while a key is held. A reconnect must not repeat held keys or old inputs.
  const cut = await page.evaluate(() => {
    const identity = accepted.me.name;
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' }));
    window.cutAt = rendered.x;
    window.beforeNumber = accepted.number;
    link.close();
    return identity;
  });
  await page.waitForFunction(
    () => accepted.number !== window.beforeNumber && document.querySelector('#connection').hidden,
  );
  const ghost = await page.evaluate(() => ({
    name: accepted.me.name,
    pos: accepted.me.pos,
    maxDrift: window.maxDrift || 0,
    ack: accepted.ack,
  }));
  console.log('mid-stride disconnect', ghost);
  assert.equal(cut, ghost.name);
  assert.ok(ghost.maxDrift < 0.2, 'camera continued through disconnection');
  assert.equal(ghost.ack, 0);
  // Simultaneous touch, turning and cancellation must affect the rendered pose with replies withheld.
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const pad = await page.locator('#stick').boundingBox();
  const center = { id: 1, x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 };
  const push = { ...center, x: center.x + 43 };
  const look = { id: 2, x: 370, y: 195 };
  await page.waitForFunction(() => Math.abs(accepted.me.pos.x - rendered.x) < 0.0001);
  const beforeTouch = await page.evaluate(() => {
    window.trace = [];
    for (const type of ['pointerdown', 'pointermove', 'pointercancel'])
      document.addEventListener(
        type,
        (e) => {
          window.trace.push([
            type,
            e.target.id || e.target.nodeName,
            e.clientX,
            e.clientY,
            Math.round(performance.now()),
          ]);
        },
        { capture: true },
      );
    // Arm the delay only when the stick leaves neutral. Sequential CDP setup can
    // outlast the deliberate 1.5s disconnect guard under software rendering.
    document.querySelector('#stick').addEventListener(
      'pointermove',
      () => {
        window.pause = true;
      },
      { capture: true, once: true },
    );
    return rendered;
  });
  await touch('touchStart', [center]);
  await touch('touchStart', [center, look]);
  await touch('touchMove', [push, { ...look, x: 445 }]);
  await page
    .waitForFunction(
      (x) => rendered.x > x + 0.02 && Math.abs(rendered.cam[0] - rendered.x) > 0.5,
      beforeTouch.x,
      { polling: 18, timeout: 5000 },
    )
    .catch(async (error) => {
      console.error(
        'touch diagnostics',
        await page.evaluate(() => ({
          trace,
          rendered,
          held: held.length,
          link: document.querySelector('#connection').textContent,
          tail: wire.slice(-2),
        })),
      );
      throw error;
    });
  await touch('touchCancel', []);
  const during = await page.evaluate(() => ({
    rendered,
    server: accepted.me.pos,
    withheld: window.pause,
    walks: wire.filter((w) => w.type === 'walk').slice(-2),
  }));
  assert.ok(during.withheld);
  assert.equal(during.server.x, beforeTouch.x);
  assert.ok(during.walks.at(-1).stop, 'touchCancel must flush a stop packet');
  await page.evaluate(() => resume());
  await page.waitForFunction(
    () => accepted.ack > 0 && !accepted.moving && Math.abs(accepted.me.pos.x - rendered.x) < 0.001,
  );
  console.log('thumbstick with second-finger look, stop packet, reconciliation OK');
  await page.keyboard.down('a');
  await page.waitForFunction(() => rendered.moving);
  await page.keyboard.press('b');
  await page.waitForFunction(() => !rendered.moving && document.querySelector('#bag').open);
  await page.keyboard.up('a');
  await page.keyboard.press('Escape');
  const stoppedAt = await page.evaluate(() => wire.filter((w) => w.type === 'walk').at(-1));
  assert.ok(stoppedAt.stop);
  await page.keyboard.down('d');
  await page.waitForFunction(() => rendered.moving);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.keyboard.up('d');
  await page.waitForFunction(
    () =>
      !rendered.moving &&
      !accepted.moving &&
      accepted.ack === wire.filter((w) => w.type === 'walk').at(-1).seq,
  );
  console.log('menu release and blur OK');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await app.close();
}
