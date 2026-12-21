import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createService } from '../server/app.js';
import { serve } from './preview.mjs';
import { once } from 'node:events';
const target = process.env.BASE;
const out = process.env.SHOTS || 'qa';
mkdirSync(out, { recursive: true });
const local = !target && createService({ serve, dbPath: ':memory:' });
if (local) {
  local.listen(0, '127.0.0.1');
  await once(local, 'listening');
}
const url = target || `http://127.0.0.1:${local.address().port}/shellbound/`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
});
const errors = [];
async function open(width, height, touch = false) {
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: 'reduce',
  });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.setDefaultTimeout(40000);
  await p.goto(url);
  return p;
}
const shot = async (p, name) => {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(350);
  await p.screenshot({ path: `${out}/${name}.png`, timeout: 30000 });
  console.log(name, p.viewportSize());
};
const click = (p, sel) => p.locator(sel).first().click();
const act = (p, type) => click(p, `[data-act="${type}"]`);
const panel = (p, id) => click(p, `#hud [data-panel="${id}"]`);
const close = (p) => click(p, '#close');
async function solo() {
  const p = await open(960, 624);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  assert.equal(await p.title(), 'Shellbound');
  await shot(p, 'menu');
  await click(p, '#solo');
  await p.waitForSelector('#world canvas[data-paint]');
  await shot(p, 'vale');
  assert.equal(
    await p.evaluate(() => {
      const n = document.querySelector('canvas');
      return new Promise((resolve) => {
        const start = n.dataset.frames;
        setTimeout(() => resolve(start && start === n.dataset.frames), 400);
      });
    }),
    true,
  );
  if (process.env.QUICK) {
    await p.close();
    return;
  }
  await panel(p, 'garden');
  await act(p, 'harvest');
  await p.getByText('Bed 1 · Empty').waitFor();
  await shot(p, 'garden');
  await act(p, 'plant');
  await close(p);
  await panel(p, 'trail');
  await act(p, 'gather');
  await close(p);
  await panel(p, 'map');
  await click(p, '[data-act=travel][data-id=lake]');
  await p.locator('#place').getByText('Ripplemere').waitFor();
  await shot(p, 'lake');
  await panel(p, 'trail');
  await act(p, 'gather');
  await close(p);
  await panel(p, 'shop');
  await act(p, 'make');
  await act(p, 'toggle');
  await act(p, 'toggle');
  await close(p);
  await p.reload();
  await click(p, '#solo');
  await p.locator('#place').getByText('Ripplemere').waitFor();
  await panel(p, 'shop');
  await p.locator('[data-act=toggle]').first().waitFor();
  await close(p);
  assert.equal(sockets, 0);
  await p.close();
}
try {
  const mode = process.env.CHECK || 'all';
  if (mode === 'all' || mode === 'solo') await solo();
  if (mode === 'all' || mode === 'touch') await touch();
  if (mode === 'all' || mode === 'crew') await crew();
  assert.deepEqual(errors, []);
} finally {
  if (errors.length) console.log(errors);
  await browser.close();
  if (local) local.close();
}

async function fit(p) {
  const { bad, canvas } = await p.evaluate(() => {
    const visible = [...document.querySelectorAll('#hud button,#close,#solo,#online')].filter(
      (e) => e.offsetWidth,
    );
    const box = document.querySelector('canvas')?.getBoundingClientRect();
    return {
      bad: visible
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.left < 0 ||
            r.right > innerWidth + 1 ||
            r.bottom > innerHeight ||
            r.top < 0 ||
            r.height < 44 ||
            r.width < 44
          );
        })
        .map((e) => e.outerHTML.slice(0, 80)),
      canvas: !box || (box.width === innerWidth && box.height === innerHeight),
    };
  });
  assert.deepEqual(bad, []);
  assert.ok(canvas);
}
async function touch() {
  for (const [width, height] of [
    [390, 844],
    [820, 1080],
  ]) {
    const p = await open(width, height, true);
    await fit(p);
    if (width === 390) await shot(p, 'phone-menu');
    await p.tap('#solo');
    await p.waitForSelector('canvas[data-paint]');
    await fit(p);
    await shot(p, `touch-${width}`);
    await p.tap('#dock [data-panel=garden]');
    await p.tap('[data-act=harvest][data-slot="0"]');
    await p.tap('#close');
    await p.setViewportSize({ width: height, height: width });
    await p.waitForTimeout(450);
    await fit(p);
    await p.tap('[aria-label="Field journal"]');
    await p.getByText('Potato', { exact: true }).waitFor();
    await p.tap('#close');
    await p.tap('#dock [data-panel=fish]');
    await p.tap('[data-act=cast]');
    await p.getByText('Reel in!', { exact: true }).tap();
    await p.getByText('1 in your bag · 1 caught so far').waitFor();
    await p.close();
  }
}
async function crew() {
  const a = await open(884, 510),
    b = await open(390, 760, true);
  const start = async (p) => {
    await click(p, '#online');
    await p.getByText('Create caravan').click();
    await p.locator('#crew').waitFor();
  };
  const roomId = async (p) => {
    await click(p, '#crew');
    const title = await p.locator('#pages .note').first().textContent();
    await close(p);
    return title.split(' ')[1];
  };
  await start(a);
  const id = await roomId(a);
  assert.match(id, /^[a-f0-9]{8}$/);
  await b.tap('#online');
  await b.locator('.rooms .row').filter({ hasText: id }).getByText('Join').tap();
  await b.waitForSelector('#crew');
  await a.waitForSelector('#crew.ping');
  await fit(b);
  await panel(a, 'garden');
  await click(a, '[data-act=harvest][data-slot="0"]');
  await a.getByText('Bed 1 · Empty').waitFor();
  await close(a);
  await panel(b, 'garden');
  await click(b, '[data-act=harvest][data-slot="1"]');
  await b.getByText('Bed 2 · Empty').waitFor();
  await close(b);
  await click(b, '#crew');
  await act(b, 'bridge');
  await act(b, 'cross');
  await b.locator('dialog').waitFor({ state: 'hidden' });
  await a.waitForSelector('canvas[data-paint]');
  await shot(a, 'bridge');
  await click(a, '#crew');
  await a.selectOption('[aria-label=Give]', 'potato');
  await a.selectOption('[aria-label=Receive]', 'carrot');
  await act(a, 'offer');
  await click(b, '#crew');
  await act(b, 'accept');
  await Promise.all([a, b].map((p) => p.locator('[data-act=offer]').waitFor()));
  for (const p of [a, b]) {
    await close(p);
    await panel(p, 'ruin');
  }
  await act(a, 'enter');
  await b.waitForSelector('[data-act=flip]');
  await click(a, '[data-act=flip][data-slot="0"]');
  await b.waitForSelector('[data-slot="0"][data-symbol]:not([data-symbol=""])');
  await click(b, '[data-act=flip][data-slot="1"]');
  await a.waitForSelector('[data-slot="1"][data-symbol]:not([data-symbol=""])');
  await a.reload();
  await b.getByText(/Your neighbor left/).waitFor();
  await click(b, '[data-act=flip][data-slot="2"]');
  await b.waitForSelector('[data-slot="2"][data-symbol]:not([data-symbol=""])');
  await close(b);
  await click(b, '#crew');
  await b.getByText(/1 \/ 2/).waitFor();
  await close(b);
  const verify = async (p) => {
    await click(p, '[aria-label="Field journal"]');
    for (const name of ['Carrot', 'Potato'])
      assert.equal(
        await p.locator('.bag .line').filter({ hasText: name }).locator('b').textContent(),
        '1',
      );
    await close(p);
  };
  await verify(b);
  await b.reload();
  for (const p of [a, b]) {
    await start(p);
    await verify(p);
    await p.close();
  }
  const rooms = await (await fetch(new URL('rooms', url))).json();
  assert.ok(!rooms.some((r) => r.id === id));
  console.log('two journals restored, swap retained, departed caravan removed');
}
