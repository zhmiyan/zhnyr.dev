import { gemCheck } from './gem.mjs';
import { reefCheck } from './reef.mjs';
import { nookCheck } from './nook.mjs';
import { skyCheck } from './sky.mjs';
import { cafeCheck } from './cafe.mjs';
import { moonCheck } from './moon.mjs';
import { version } from './version.mjs';
import { derbyCheck } from './derby.mjs';
import { havenCheck } from './haven.mjs';
import { fireside } from './fireside.mjs';
import { scouts, scoutTouch, allFamilies } from './scouts.mjs';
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
  args: [
    '--enable-unsafe-swiftshader',
    '--disable-dev-shm-usage',
    ...(process.env.FLAT ? ['--disable-webgl', '--disable-gpu'] : []),
  ],
});
const bend = [15, 16, 11, 12, 7, 8, 3, 4];
const errors = [];
async function open(width, height, touch = false) {
  const p = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: Number(process.env.QA_DPR || 1),
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: ['motion', 'derby-motion', 'moon-motion', 'sky-motion'].includes(
      process.env.CHECK,
    )
      ? 'no-preference'
      : 'reduce',
  });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.setDefaultTimeout(40000);
  await p.goto(url);
  assert.ok((await p.innerText('#title')).includes(version), `Expected ${version} on the title`);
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
async function ready(p) {
  await p.waitForSelector(process.env.FLAT ? '#world.paper' : '#world canvas[data-paint]');
}
async function solo() {
  const p = await open(960, 624);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  assert.equal(await p.title(), 'Shellbound');
  await shot(p, 'menu');
  await click(p, '#solo');
  await ready(p);
  await shot(p, 'vale');
  if (process.env.FLAT) assert.equal(await p.locator('canvas').count(), 0);
  else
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
  if (['gem', 'gem-fit', 'gem-tour', 'gem-pair'].includes(mode))
    await gemCheck({ open, ready, fit, shot, close, fieldFit, out }, mode);
  if (['reef', 'reef-pair', 'reef-fit', 'reef-tour'].includes(mode))
    await reefCheck({ open, ready, fit, shot, close, fieldFit, out }, mode);
  if (['nook', 'nook-pair', 'nook-fit'].includes(mode))
    await nookCheck({ open, ready, fit, shot, close, fieldFit, out }, mode);
  if (['sky', 'sky-pair', 'sky-tour', 'sky-fit', 'sky-motion', 'sky-mail'].includes(mode))
    await skyCheck({ open, ready, fit, fieldFit, shot, close }, mode);
  if (['cafe', 'cafe-pair'].includes(mode))
    await cafeCheck({ open, ready, shot, close, fit, fieldFit }, mode);
  if (['moon', 'moon-pair', 'moon-tour', 'moon-motion'].includes(mode))
    await moonCheck({ open, ready, shot, fit, fieldFit, close }, mode);
  if (mode === 'all' || mode === 'solo') await solo();
  if (mode === 'all' || mode === 'touch') await touch();
  if (mode === 'all' || mode === 'crew') await crew();
  if (mode === 'all' || mode === 'festival') await festival();
  if (mode === 'all' || mode === 'relay') await relay();
  if (['derby', 'derby-pair', 'derby-tour', 'derby-motion'].includes(mode))
    await derbyCheck({ open, ready, shot, panel, close, page, fit, fieldFit }, mode);
  for (const id of ['haven', 'haven-pair', 'dew'])
    if (mode === id) await havenCheck({ open, ready, shot, panel, close, fit, fieldFit, page }, id);
  if (mode === 'motion') await motion();
  if (mode === 'fit') await smallFit();
  if (mode === 'families') await allFamilies({ open, ready, panel, close, page, shot });
  if (mode === 'scout-touch') await scoutTouch({ open, ready, close, page });
  for (const id of ['scout', 'scout-pair'])
    if (mode === id || mode === 'all')
      await scouts({ open, ready, panel, close, page, fit, shot }, id === 'scout-pair');
  for (const id of ['camp', 'bake'])
    if (mode === id || mode === 'all')
      await fireside({ open, ready, shot, close, panel, act, page, fieldFit, fit }, id === 'bake');
  if (mode === 'bloom' || mode === 'all') await bloom();
  if (mode === 'duet' || mode === 'all') await duet();
  if (mode === 'deck' || mode === 'all') await deck();
  if (mode === 'tide' || mode === 'all') await tide();
  if (mode === 'post' || mode === 'all') await post();
  assert.ok(
    [
      'all',
      'solo',
      'touch',
      'crew',
      'festival',
      'relay',
      'motion',
      'tide',
      'post',
      'bloom',
      'duet',
      'deck',
      'fit',
      'scout',
      'scout-pair',
      'families',
      'derby',
      'derby-pair',
      'derby-tour',
      'derby-motion',
      'moon',
      'moon-tour',
      'moon-pair',
      'cafe',
      'cafe-pair',
      'sky',
      'sky-pair',
      'sky-tour',
      'gem',
      'gem-fit',
      'gem-tour',
      'gem-pair',
      'reef',
      'reef-pair',
      'reef-fit',
      'reef-tour',
      'nook',
      'nook-pair',
      'nook-fit',
      'sky-fit',
      'sky-motion',
      'sky-mail',
      'moon-motion',
      'haven',
      'haven-pair',
      'dew',
      'scout-touch',
      'camp',
      'bake',
    ].includes(mode),
  );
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
    await ready(p);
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
  await ready(a);
  await shot(a, 'bridge');
  await click(a, '#crew');
  await a.selectOption('[aria-label=Give]', 'potato');
  await a.selectOption('[aria-label=Receive]', 'potato');
  assert.ok(await a.isDisabled('[data-act=offer]'), 'cannot offer an equal swap');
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

function page(p, id) {
  return click(p, `#pages [data-panel="${id}"]`);
}
async function visitHollow(p) {
  await panel(p, 'garden');
  for (const slot of [0, 1]) await click(p, `[data-act=harvest][data-slot="${slot}"]`);
  await click(p, '[data-bed=\"0\"]');
  await click(p, '[data-act=plant][data-id=mint][data-slot=\"0\"]');
  await close(p);
  await panel(p, 'trail');
  await act(p, 'gather');
  await close(p);
  assert.ok(await p.locator('#festival').isVisible(), 'Lanternwake entry on HUD');
  await click(p, '#festival');
  await page(p, 'kitchen');
  await click(p, '[data-act=cook][data-id=pie]');
  await click(p, '[data-act=travel][data-id=hollow]');
  await p.locator('#place').getByText('Glowcap Hollow').waitFor();
  await panel(p, 'trail');
  await act(p, 'gather');
  if (process.env.CHECK === 'motion') {
    assert.equal(
      await p.locator('[data-act=tame]').evaluate(async (b) => {
        await new Promise((resolve) => setTimeout(resolve, 1250));
        return b.isConnected;
      }),
      true,
      'gather countdown must not replace the friend button',
    );
  }
  await act(p, 'tame');
  await p.getByText('With you', { exact: true }).waitFor();
  await close(p);
  await panel(p, 'garden');
  await click(p, '[data-act=harvest][data-slot="0"]');
  await close(p);
}
// Pick the best path with normal turns using only the five values visible on each row.
function route(rows) {
  let choices = [{ pos: 2, score: 0, steps: [] }];
  for (const row of rows)
    choices = row
      .map((v, pos) => {
        const best = choices
          .filter((c) => Math.abs(c.pos - pos) <= 1)
          .sort((a, b) => b.score - a.score)[0];
        return best && { pos, score: best.score + v, steps: [...best.steps, pos] };
      })
      .filter(Boolean);
  return choices.sort((a, b) => b.score - a.score)[0].steps;
}
async function flight(p, other) {
  await click(p, '#festival');
  await page(p, 'flight');
  await act(p, 'launch');
  if (other) {
    await click(other, '#festival');
    await page(other, 'flight');
  }
  await p.waitForSelector('.sky-board');
  const path = route(
    await p
      .locator('.sky-row')
      .evaluateAll((nodes) =>
        nodes.map((r) => [...r.children].map((b) => Number(b.dataset.val))).reverse(),
      ),
  );
  assert.equal(path.length, 7);
  await shot(p, other ? 'relay' : 'board');
  for (const [step, col] of path.entries()) {
    const pilot = other && step % 2 ? other : p;
    const sel = `.sky-board[data-step="${step}"] [data-act=steer][data-col="${col}"]:enabled`;
    await pilot.locator(sel).tap();
  }
  for (const pilot of other ? [p, other] : [p]) {
    const finish = pilot.locator(`[data-silk="${other ? 4 : 3}"]`);
    await finish.waitFor();
    await page(pilot, 'dyes');
    await click(pilot, '[data-act=dye][data-id=lagoon]');
    await pilot.locator('[data-id=lagoon]:disabled').waitFor();
    await close(pilot);
  }
}
async function moveBench(p) {
  await panel(p, 'map');
  await click(p, '[data-act=travel][data-id=lake]');
  await p.locator('#place').getByText('Ripplemere').waitFor();
  await panel(p, 'trail');
  await act(p, 'gather');
  await close(p);
  await panel(p, 'shop');
  await click(p, '[data-act=make][data-id=bench]');
  await page(p, 'arrange');
  await click(p, '[data-preview=bank]');
  await click(p, '[data-act=place][data-id=bench][data-slot=bank]');
  await p.locator('[data-slot=bank][aria-pressed=true]').waitFor();
  await close(p);
}
async function festival() {
  const p = await open(390, 844, true);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  await p.tap('#solo');
  await ready(p);
  await visitHollow(p);
  await fit(p);
  await p.tap('#festival');
  await shot(p, 'postcard');
  await close(p);
  await flight(p);
  await p.setViewportSize({ width: 980, height: 660 });
  await shot(p, 'hollow');
  await moveBench(p);
  await p.reload();
  await p.tap('#solo');
  await panel(p, 'shop');
  await page(p, 'arrange');
  await p.locator('[data-slot=bank][aria-pressed=true]').waitFor();
  await shot(p, 'arrange');
  await close(p);
  await p.tap('#festival');
  await page(p, 'dyes');
  await p.locator('[data-id=lagoon]:disabled').waitFor();
  assert.equal(sockets, 0);
  await p.close();
}
async function relay() {
  const a = await open(890, 530, true),
    b = await open(390, 800, true);
  const create = async (p) => {
    await p.tap('#online');
    await p.getByText('Create caravan').tap();
    await p.waitForSelector('#crew');
  };
  await create(a);
  await visitHollow(a);
  await a.tap('#crew');
  const id = (await a.locator('#pages .note').first().textContent()).split(' ')[1];
  assert.match(id, /^[a-f0-9]{8}$/);
  await close(a);
  await b.bringToFront();
  await b.tap('#online');
  await b.locator('.rooms .row').filter({ hasText: id }).getByText('Join').tap();
  await b.tap('#crew');
  await act(b, 'bridge');
  await act(b, 'cross');
  await b.locator('dialog').waitFor({ state: 'hidden' });
  await flight(a, b);
  await shot(a, 'lanterns');
  await moveBench(a);
  await b.tap('#crew');
  await b.getByText(/Picnic bench · Creek/).waitFor();
  await close(b);
  for (const p of [a, b]) {
    await p.reload();
    await create(p);
    await p.tap('#festival');
    await page(p, 'dyes');
    await p.locator('[data-id=lagoon]:disabled').waitFor();
    await p.getByText('3 Glimmer silk', { exact: true }).waitFor();
    await p.close();
  }
  console.log('two pilots, relay silk and dye retained, moved bench visible to visitor');
}
async function motion() {
  // Earn the Hollow in the same browser without competing with software WebGL on each click.
  const p = await open(640, 420, true);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.tap('#solo');
  await ready(p);
  await visitHollow(p);
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.reload();
  await p.tap('#solo');
  await p.waitForSelector('canvas[data-scene=hollow]');
  await p.waitForFunction(() => document.querySelector('canvas').dataset.motion === 'running');
  await shot(p, 'moving');
  await p.close();
}

async function cove(p) {
  assert.ok(await p.locator('#tide').isVisible(), 'Tidepost has a HUD entry');
  await panel(p, 'garden');
  await p.tap('[data-act=plant][data-id=corn]');
  await p.tap('[data-act=harvest][data-slot="0"]');
  await p.tap('[data-act=plant][data-id=berry][data-slot="0"]');
  await close(p);
  await panel(p, 'map');
  await p.tap('[data-act=travel][data-id=lake]');
  await p.locator('#place').getByText('Ripplemere').waitFor();
  await panel(p, 'garden');
  await p.tap('[data-act=harvest][data-slot="2"]');
  await p.tap('[data-act=harvest][data-slot="0"]');
  await close(p);
  await p.tap('#tide');
  await p.tap('[data-act=travel][data-id=cove]');
  await p.locator('#place').getByText('Saltbell Cove').waitFor();
  await panel(p, 'trail');
  await act(p, 'gather');
  await act(p, 'tame');
  await p.getByText('With you', { exact: true }).waitFor();
  await close(p);
  await p.tap('#tide');
  await page(p, 'post');
  await p.tap('[data-act=deliver][data-id=cove]');
  await p.locator('[data-sealed=cove]').waitFor();
  await close(p);
  await p.tap('#tide');
  await page(p, 'hats');
  await p.tap('[data-act=wear][data-id=sailor]');
  await p.locator('[data-id=sailor]:disabled').waitFor();
  await close(p);
}
async function tide() {
  const p = await open(390, 844, true);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  await p.tap('#solo');
  await ready(p);
  await fit(p);
  await cove(p);
  await p.tap('#tide');
  await shot(p, 'harbor');
  await page(p, 'post');
  await shot(p, 'postmarks');
  await close(p);
  await digByClues(p);
  await p.tap('#tide');
  await page(p, 'shoals');
  assert.equal(await p.locator('figure[data-species]').count(), 12);
  await p.tap('[data-act=bait]');
  await p.getByText('Bait set', { exact: true }).waitFor();
  await page(p, 'fish');
  await p.tap('[data-act=cast]');
  await p.getByText('Reel in!', { exact: true }).tap();
  await p.getByText('1 in your bag · 1 caught so far').waitFor();
  await page(p, 'shoals');
  await p.waitForSelector('figure.recorded[data-species=crown]');
  await shot(p, 'fish-book');
  await close(p);
  await p.setViewportSize({ width: 1000, height: 670 });
  await fit(p);
  if (process.env.FLAT) await p.waitForSelector('#world.paper[data-place=cove]');
  else await p.waitForSelector('canvas[data-scene=cove]');
  await shot(p, 'saltbell');
  await p.reload();
  await p.tap('#solo');
  await p.locator('#place').getByText('Saltbell Cove').waitFor();
  await p.tap('#tide');
  await page(p, 'hats');
  await p.locator('[data-id=sailor]:disabled').waitFor();
  await close(p);
  await p.tap('#tide');
  await page(p, 'shoals');
  await p.waitForSelector('figure.recorded[data-species=crown]');
  await close(p);
  assert.equal(sockets, 0);
  await p.close();
}
async function post() {
  const a = await open(860, 530, true),
    b = await open(390, 820, true);
  const create = async (p) => {
    await p.tap('#online');
    await p.getByText('Create caravan').tap();
    await p.waitForSelector('#crew');
  };
  await create(a);
  await cove(a);
  await a.tap('#crew');
  const id = (await a.locator('#pages .note').first().textContent()).split(' ')[1];
  assert.match(id, /^[a-f0-9]{8}$/);
  await close(a);
  await b.bringToFront();
  await b.tap('#online');
  await b.locator('.rooms .row').filter({ hasText: id }).getByText('Join').tap();
  await b.tap('#crew');
  await act(b, 'bridge');
  await act(b, 'cross');
  await b.locator('dialog').waitFor({ state: 'hidden' });
  await a.tap('#tide');
  await page(a, 'mail');
  await a.selectOption('[aria-label="Wish"]', 'race');
  await a.tap('[data-act=postcard][data-id=cove]');
  await b.tap('#tide');
  await page(b, 'mail');
  await b.getByText(/Race you to the lighthouse/).waitFor();
  await shot(b, 'postcard-inbox');
  await close(b);
  await close(a);
  await digByClues(a, b);
  await a.close();
  await b.reload();
  await create(b);
  await b.tap('#tide');
  await page(b, 'mail');
  await b.getByText(/Race you to the lighthouse/).waitFor();
  await b.close();
  console.log('Bridged postcard and wish persisted across a public room change');
}

// Use only public numbers on the sand. A first-hole win awards only that player.
async function digByClues(a, b) {
  await a.tap('#tide');
  await page(a, 'sandbar');
  await act(a, 'chart');
  await a.waitForSelector('.sandbar-grid[data-step="0"]');
  if (b) {
    await b.tap('#crew');
    await page(b, 'sandbar');
    await b.waitForSelector('.sandbar-grid[data-step="0"]');
  }
  const dig = async (p, i, n) => {
    await p.tap(`.sandbar-grid[data-step="${n}"] [data-act=dig][data-slot="${i}"]`);
    const seen = `.sandbar-grid [data-slot="${i}"][data-distance]`;
    await a.waitForSelector(seen);
    if (b) await b.waitForSelector(seen);
    return Number(await a.getAttribute(seen, 'data-distance'));
  };
  let left = await dig(a, 0, 0);
  if (b && !left) {
    await act(a, 'chart');
    await b.waitForSelector('.sandbar-grid[data-step="0"]');
    left = await dig(a, 0, 0);
  }
  if (left) {
    await a.tap('.sandbar-grid [data-slot="0"]');
    await a.waitForSelector('.sandbar-cell.ring');
    await shot(a, b ? 'shared-dig' : 'dig');
    const right = await dig(b || a, 4, 1);
    if (right) {
      const col = (left - right + 4) / 2;
      const row = left - col;
      assert.equal(await dig(a, 5 * row + col, 2), 0);
    }
  }
  for (const p of b ? [a, b] : [a]) {
    await p.waitForSelector('.sandbar-grid[data-end="won"]');
    await p.waitForSelector(`.sandbar-meter[data-pearls="${p === b && !left ? 0 : 2}"]`);
    await close(p);
  }
  console.log('Treasure found with visible clues; pilots:', b && left ? 2 : 1);
}

async function fieldFit(p) {
  const bad = await p.evaluate(() =>
    [...document.querySelectorAll('dialog[open] button,dialog[open] select')]
      .filter((n) => {
        const r = n.getBoundingClientRect();
        return (
          n.offsetWidth &&
          (r.x < -1 ||
            r.y < -1 ||
            r.right > innerWidth + 1 ||
            r.bottom > innerHeight + 1 ||
            r.width < 43.99 ||
            r.height < 43.99)
        );
      })
      .map((n) => [n.className, n.textContent.slice(0, 12), n.offsetWidth, n.offsetHeight]),
  );
  assert.deepEqual(bad, []);
}
async function bloom() {
  const p = await open(390, 844, true);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  await p.tap('#solo');
  await p.tap('#walk');
  if (!process.env.FLAT) await p.waitForSelector('canvas[data-clearing=meadow]');
  await p.waitForSelector('[data-act=stride][data-slot="15"]:enabled');
  if (process.env.FLAT) {
    await ready(p);
    await p.waitForSelector('.flat-symbol');
  }
  await fieldFit(p);
  await shot(p, 'buttercup');
  await p.tap('[data-hint]');
  await p.waitForSelector('.step.lit:enabled');
  await p.keyboard.press('ArrowUp');
  await p.waitForSelector('[data-turn="1"]');
  await p.tap('[data-act=retrace]');
  await p.waitForSelector('[data-turn="2"]');
  await p.setViewportSize({ width: 844, height: 390 });
  await fieldFit(p);
  for (const [i, k] of bend.entries()) {
    if (i === 4) {
      await p.setViewportSize({ width: 1000, height: 680 });
      await fieldFit(p);
      await shot(p, 'crossing');
    }
    await p.tap(`[data-act=stride][data-slot="${k}"]:enabled`);
  }
  await p.waitForSelector('[data-finish=gold]');
  await shot(p, 'flower');
  await page(p, 'album');
  await p.waitForSelector('[data-pressed=meadow]');
  await close(p);
  await p.reload();
  await p.tap('#solo');
  await p.tap('[aria-label="Field journal"]');
  await page(p, 'album');
  await p.waitForSelector('[data-pressed=meadow]');
  assert.equal(sockets, 0);
  await p.close();
  console.log('Touch, rotation, hints, undo, gold, press and solo restore passed');
}
async function duet() {
  const a = await open(880, 560, true),
    b = await open(390, 805, true);
  const make = async (p) => {
    await p.tap('#online');
    await p.getByText('Create caravan').tap();
    await p.waitForSelector('#crew');
  };
  await make(a);
  await a.tap('#crew');
  const id = (await a.locator('#pages .note').first().textContent()).split(' ')[1];
  assert.match(id, /^[a-f0-9]{8}$/);
  await close(a);
  await b.bringToFront();
  await b.tap('#online');
  await b.locator('.rooms .row').filter({ hasText: id }).getByText('Join').tap();
  await b.tap('#crew');
  await act(b, 'bridge');
  await b.waitForSelector('[data-act=cross]');
  await close(b);
  await a.tap('#walk');
  await b.waitForSelector('#walk.ping');
  await b.tap('#walk');
  for (const [i, k] of bend.entries())
    await (i % 2 ? a : b).tap(`[data-turn="${i}"] [data-act=stride][data-slot="${k}"]:enabled`);
  for (const p of [a, b]) {
    await p.waitForSelector('[data-finish=gold]');
    assert.match(await p.locator('.walk-result').innerText(), /\+1 pearl/i);
  }
  await shot(b, 'duet');
  await a.reload();
  await b.reload();
  for (const p of [a, b]) {
    await make(p);
    await p.tap('[aria-label="Field journal"]');
    for (const [item, n] of [
      ['Driftwood', '2'],
      ['Pearl', '1'],
    ])
      assert.equal(
        await p.locator('.bag .line').filter({ hasText: item }).locator('b').textContent(),
        n,
      );
    await page(p, 'album');
    await p.waitForSelector('[data-pressed=meadow]');
    await p.close();
  }
  console.log('Two independent profiles shared a route; both restored bloom, wood and pearl.');
}

async function deck() {
  const p = await open(390, 844, true);
  let ws = 0;
  p.on('websocket', () => ws++);
  await p.tap('#solo');
  await p.tap('#dock [data-panel=garden]');
  assert.equal(
    await p.locator('[data-lens=garden] [data-bed]').count(),
    3,
    'touch the actual three beds',
  );
  if (!process.env.FLAT) await p.waitForSelector('canvas[data-lens=garden]');
  await fieldFit(p);
  await shot(p, 'kitchen-garden');
  await p.tap('[data-bed="0"]');
  await p.getByText('Bed 1 · Empty', { exact: true }).waitFor();
  await p.tap('[data-bed="2"]');
  await p.tap('[data-act=plant][data-id=berry][data-slot="2"]');
  const planted = await p.locator('[data-bed="2"]').elementHandle();
  await p.waitForTimeout(1300);
  assert.ok(await planted.evaluate((n) => n.isConnected), 'countdown detached a crop');
  await p.tap('[data-bed="0"]');
  await p.tap('[data-act=plant][data-id=corn][data-slot="0"]');
  await p.setViewportSize({ width: 844, height: 390 });
  await fieldFit(p);
  await close(p);
  await panel(p, 'shop');
  await p.tap('[data-pin=bench]');
  await close(p);
  assert.match(await p.innerText('#quest'), /driftwood/i);
  await p.tap('#quest');
  await act(p, 'gather');
  await close(p);
  assert.match(await p.innerText('#quest'), /Ripplemere/);
  await p.tap('#quest');
  await p.tap('[data-act=travel][data-id=lake]');
  await p.tap('#quest');
  await p.tap('[data-act=gather]');
  await close(p);
  assert.match(await p.innerText('#quest'), /picnic bench/i);
  await p.tap('#quest');
  await p.tap('[data-act=make][data-id=bench]');
  await page(p, 'arrange');
  await fieldFit(p);
  await p.tap('[data-preview=bank]');
  await p.waitForSelector('[data-act=place][data-slot=bank]');
  const pos = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem('shellbound:solo')).positions.bench);
  assert.equal(await pos(), 'porch');
  await close(p);
  assert.equal(await pos(), 'porch');
  await p.setViewportSize({ width: 390, height: 844 });
  await panel(p, 'shop');
  await page(p, 'arrange');
  await p.tap('[data-preview=bank]');
  await fieldFit(p);
  if (!process.env.FLAT) await p.waitForSelector('canvas[data-preview="bench:bank"]');
  await shot(p, 'creek');
  await p.tap('[data-act=place][data-slot=bank]');
  assert.equal(await pos(), 'bank');
  await p.reload();
  await p.tap('#solo');
  await panel(p, 'garden');
  await p.waitForSelector('[data-act=harvest][data-slot="2"]');
  assert.match(await p.innerText('[data-bed="2"]'), /Sunberry/);
  assert.equal(await pos(), 'bank');
  await close(p);
  await p.setViewportSize({ width: 1024, height: 700 });
  await panel(p, 'garden');
  await fieldFit(p);
  await shot(p, 'ripe');
  assert.equal(ws, 0);
  await p.close();
  console.log(
    'Garden targeting, stable ticks, pinned journey, placement cancel, confirm, and reload passed.',
  );
}

async function smallFit() {
  const p = await open(390, 844, true);
  await p.tap('#solo');
  await ready(p);
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [568, 320],
    [740, 360],
    [844, 390],
    [820, 1080],
    [1080, 820],
    [1280, 720],
  ]) {
    await p.setViewportSize({ width, height });
    await fit(p);
    for (const selector of [
      '#dock [data-panel=garden]',
      '#walk',
      '#camp',
      '#roam',
      '#drift',
      '#cafe',
    ]) {
      await p.tap(selector);
      await p.waitForSelector('[data-lens]');
      if (selector === '#roam') {
        assert.equal(
          await p.locator('button.bearing:enabled').count(),
          1,
          'compass can guide a player toward an off-screen snail',
        );
        await p.tap('#overview');
        await p.waitForSelector('[data-wide=true]');
        const covered = await p.locator('[data-waypoint]:visible').evaluateAll((nodes) =>
          nodes
            .filter((n) => {
              const r = n.getBoundingClientRect();
              return !n.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
            })
            .map((n) => n.dataset.waypoint),
        );
        assert.deepEqual(covered, [], `map markers behind controls ${width}x${height}`);
      }
      try {
        await fieldFit(p);
      } catch (e) {
        console.log('check', width, height, selector);
        throw e;
      }
      await close(p);
    }
    console.log('fit', width, height);
  }
  await p.close();
}
