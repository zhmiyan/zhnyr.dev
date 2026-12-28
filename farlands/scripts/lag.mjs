// Local, ordered, bidirectional delay on a real Playwright WebSocket. No production test hooks.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { launch } from '../server/app.js';
const app = await launch({ port: 0, file: ':memory:' });
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
});
const jitter = [95, 160, 135, 85, 130, 150];
let cut = false,
  cutDone = false,
  connections = 0;
const picks = [],
  eats = [],
  errors = [];
const timers = new Set();
function pipe(target, inspect) {
  let n = 0,
    deadline = 0;
  return (raw) => {
    const packet = JSON.parse(raw);
    if (inspect(packet) === false) return;
    deadline = Math.max(deadline + 1, performance.now() + jitter[n++ % jitter.length]);
    const timer = setTimeout(
      () => {
        timers.delete(timer);
        target.send(raw);
      },
      Math.max(0, deadline - performance.now()),
    );
    timers.add(timer);
  };
}
try {
  const page = await browser.newPage({
    viewport: { width: 740, height: 490 },
    deviceScaleFactor: 0.53,
    hasTouch: true,
  });
  page.setDefaultTimeout(40000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.routeWebSocket('**/farlands/socket', (ws) => {
    connections++;
    const server = ws.connectToServer();
    ws.onMessage(
      pipe(server, (m) => {
        if (m.type === 'pick') picks.push(m.id);
        if (m.type === 'eat') eats.push(m.id);
      }),
    );
    let closed = false;
    server.onMessage(
      pipe(ws, (m) => {
        if (closed) return false;
        if (cut && m.type === 'state' && m.me.bag.dewplum) {
          cut = false;
          cutDone = closed = true;
          server.close();
          ws.close();
          return false;
        }
      }),
    );
  });
  await page.addInitScript(() => {
    window.WebSocket = class extends WebSocket {
      send(data) {
        if (JSON.parse(data).type === 'ping' && window.probeAt === undefined)
          window.probeAt = document.body.dataset.ready === 'yes';
        super.send(data);
      }
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (e) => {
          const m = JSON.parse(e.data);
          if (m.type === 'state') window.snapshot = m;
        });
      }
    };
    window.inputs = [];
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyE')
        queueMicrotask(() => {
          inputs.push([
            document.getElementById('pick').getAttribute('aria-busy'),
            snapshot.me.xp.gathering || 0,
            document.getElementById('count').hidden,
          ]);
        });
    });
  });
  await page.goto(`http://127.0.0.1:${app.port}/farlands/`);
  await page.waitForFunction(
    () =>
      document.body.dataset.ready === 'yes' &&
      document.querySelector('#network').textContent.includes(' ms'),
  );
  const ping = await page.locator('#network').textContent();
  console.log(ping, 'injected one-way jitter ms', jitter);
  assert.ok(parseInt(ping.split('·')[1]) >= 160);
  assert.ok(
    await page.evaluate(() => window.probeAt),
    'exclude first-scene construction from first ping',
  );
  await page.evaluate(() => {
    for (let i = 0; i < 2; i++) dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }));
  });
  assert.deepEqual(await page.evaluate(() => inputs[0]), ['true', 0, true]);
  await page.waitForFunction(
    () => snapshot.me.bag.sunberry === 1 && !document.getElementById('pick').disabled,
  );
  assert.deepEqual(picks, ['brook']);
  await page.keyboard.press('b');
  const pending = await page.evaluate(() => {
    const b = document.querySelector('[data-eat]');
    b.click();
    b.click();
    return [b.disabled, b.textContent, snapshot.me.bag.sunberry];
  });
  assert.deepEqual(pending, [true, 'Eating…', 1]);
  await page.waitForFunction(() => !snapshot.me.bag.sunberry && snapshot.me.stats.hunger > 55);
  assert.deepEqual(eats, ['sunberry']);
  await page.keyboard.press('Escape');
  console.log('no fabricated loot, no double spend, immediate pending state');
  // Use the browser's own prompt to stop on first entry to range, not a late server coordinate.
  cut = true;
  await page.evaluate(() => {
    window.before = snapshot.number;
    const pick = document.querySelector('#pick');
    const observer = new MutationObserver(() => {
      if (pick.hidden || !pick.textContent.includes('Dewplum')) return;
      observer.disconnect();
      window.latestZ = snapshot.me.pos.z;
      dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }));
      dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }));
    });
    observer.observe(pick, {
      subtree: true,
      attributes: true,
      childList: true,
      characterData: true,
    });
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
  });
  await page.waitForFunction(() => window.latestZ !== undefined);
  await page.waitForFunction(
    () =>
      snapshot.number !== before &&
      snapshot.me.bag.dewplum === 1 &&
      !document.querySelector('#pick').disabled,
  );
  const data = await page.evaluate(() => ({
    lastServerZ: latestZ,
    finalZ: snapshot.me.pos.z,
    xp: snapshot.me.xp.gathering,
    bag: snapshot.me.bag,
    found: snapshot.me.found,
    ack: snapshot.ack,
  }));
  console.log('lost pickup receipt, reconnected', data, { connections, picks });
  assert.ok(cutDone);
  assert.equal(connections, 2);
  assert.deepEqual(picks, ['brook', 'bend']);
  assert.equal(data.xp, 20);
  assert.deepEqual(data.bag, { dewplum: 1 });
  assert.equal(data.ack, 0);
  assert.ok(data.lastServerZ > data.finalZ);
  assert.deepEqual(errors, []);
} finally {
  for (const t of timers) clearTimeout(t);
  await browser.close();
  await app.close();
}
