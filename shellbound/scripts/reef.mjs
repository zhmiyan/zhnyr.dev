import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const wait = (p, s) => p.waitForSelector(s, { timeout: 32000 }),
  tap = (p, s) => p.locator(s).first().tap(),
  lens = '[data-lens=reef]',
  done = '#reef-clear',
  tank = '[data-lens=nursery]';
const layouts = [
  [320, 568],
  [360, 640],
  [390, 844],
  [568, 320],
  [667, 375],
  [844, 390],
  [820, 1080],
  [1080, 820],
  [1180, 780],
];
async function check(p, test) {
  await test(p);
  const bad = await p.evaluate(() =>
    [...document.querySelectorAll('dialog[open] button:enabled')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.width && !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        );
      })
      .map((b) => b.id || b.textContent),
  );
  assert.deepEqual(bad, []);
}
async function sizes(p, ctx) {
  for (const [width, height] of layouts) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(130);
    try {
      await check(p, ctx.fieldFit);
    } catch (e) {
      console.log('Layout:', width, height);
      throw e;
    }
  }
}
async function start(p, key = 'bay', pair = false) {
  await tap(p, `[data-site=${key}][data-team=${pair ? 'yes' : 'no'}]`);
  if (!pair) {
    await wait(p, lens);
    if (!process.env.FLAT) await wait(p, `canvas[data-reef=${key}]`);
  }
}
// Only visible moves: ping, follow the gold outline and hand over when a rescue changes the captain.
async function rescue(a, b) {
  // The full tour follows only the current highlighted tile. The first journey, the touch
  // checks and both online profiles use real pointer events, including the turn exchange.
  if (!b && process.env.CHECK === 'reef-tour') {
    await a.evaluate(() => {
      for (let n = 0; n < 41; n++) {
        if (document.querySelector('#reef-clear')) return;
        const ping = document.querySelector('button[data-act=echo]:enabled');
        if (!ping) throw Error('Sonar not available');
        ping.click();
        const step = document.querySelector('button[data-guide=yes]:enabled');
        if (!step || !step.getBoundingClientRect().width) throw Error('No visible sonar route');
        step.click();
      }
      throw Error('Move cap exceeded');
    });
    return;
  }
  for (let i = 0; i < 41; i++) {
    await wait(a, `${lens},${done}`);
    if (await a.locator(done).count()) return;
    const pilot = (await a.locator(lens).getAttribute('data-mine')) === 'yes' ? a : b;
    assert.ok(pilot);
    const turn = Number(await a.locator(lens).getAttribute('data-turn'));
    await wait(pilot, `${lens}[data-mine=yes][data-turn="${turn}"]`);
    const echo = b && pilot === a ? b : a;
    await wait(echo, `${lens}[data-turn="${turn}"]`);
    await echo.locator('[data-act=echo]').click();
    await wait(pilot, 'button[data-guide=yes]');
    await pilot.locator('button[data-guide=yes]').click();
    await wait(a, `${lens}[data-turn="${turn + 2}"],${done}`);
    if (b) await wait(b, `${lens}[data-turn="${turn + 2}"],${done}`);
  }
  throw Error('No safe return');
}
async function create(p, ready) {
  await tap(p, '#online');
  await p.getByText('Create caravan').tap();
  await wait(p, '#crew');
  await ready(p);
}
async function pair(a, { open, ready, close, shot, fieldFit }) {
  await create(a, ready);
  await tap(a, '#crew');
  const code = (await a.locator('#pages .note').first().innerText()).split(' ')[1];
  assert.match(code, /^[a-f0-9]{8}$/);
  await close(a);
  const b = await open(390, 844, true);
  await tap(b, '#online');
  await b.locator('.rooms .row').filter({ hasText: code }).getByText('Join').tap();
  await ready(b);
  await tap(b, '#crew');
  await tap(b, '[data-act=bridge]');
  await wait(b, '[data-act=cross]');
  await close(b);
  await tap(b, '#reef');
  await start(b, 'bay', true);
  await wait(a, '#reef.ping');
  await tap(a, '#reef');
  await tap(a, '[data-act=boardSub]');
  await wait(b, `${lens}[data-mine=yes]`);
  await tap(b, '[data-act=passWheel]');
  await wait(a, `${lens}[data-mine=yes]`);
  await wait(b, `${lens}[data-mine=no]`);
  await check(b, fieldFit);
  await shot(b, 'duo');
  await rescue(a, b);
  for (const p of [a, b]) {
    await wait(p, `${done}[data-pearl="1"][data-silk="1"]`);
    await tap(p, '[data-act=surface]');
    await wait(p, '[data-site=ash]');
  }
  await start(a, 'ash', true);
  await tap(b, '[data-act=boardSub]');
  await wait(a, `${lens}[data-mine=yes]`);
  await tap(a, '[data-act=propel][data-to="9"]');
  await wait(b, `${lens}[data-steps="1"]`);
  await a.reload();
  await wait(b, `${lens}[data-mine=yes][data-pair=no]`);
  await rescue(b);
  await b.reload();
  for (const p of [a, b]) {
    await create(p, ready);
    await tap(p, '#reef');
    await wait(p, `[data-rescued="${p === a ? 3 : 6}"]`);
    await p.close();
  }
  console.log(
    'Two seats: shared sonar, relay, both receipts, captain left on dive two, survivor landed and both logs restored.',
  );
}
async function photo(p, out) {
  const [dl] = await Promise.all([p.waitForEvent('download'), tap(p, '#reef-photo')]);
  assert.match(dl.suggestedFilename(), /^shellbound-reef-.*\.png$/);
  await dl.saveAs(`${out}/aquarium.png`);
  const png = readFileSync(`${out}/aquarium.png`);
  assert.equal(png.readUInt32BE(16), 1250);
  assert.equal(png.readUInt32BE(20), 950);
  assert.ok(png.length > 25000);
}
export async function reefCheck(ctx, mode) {
  const { open, ready, close, shot, fit, fieldFit, out } = ctx,
    flat = !!process.env.FLAT,
    duo = mode === 'reef-pair',
    tour = mode === 'reef-tour',
    all = mode === 'reef-fit';
  const p = await open(duo ? 926 : 390, duo ? 626 : 844, true);
  if (duo) return pair(p, ctx);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  await shot(p, 'title');
  await tap(p, '#solo');
  await ready(p);
  await fit(p);
  if (all)
    for (const [width, height] of layouts) {
      await p.setViewportSize({ width, height });
      await fit(p);
      const overlaps = await p.evaluate(() => {
        const q = document.querySelector('#reef').getBoundingClientRect();
        return [...document.querySelectorAll('#hud button:not(#reef)')]
          .filter((e) => {
            const b = e.getBoundingClientRect();
            return b.left < q.right && b.right > q.left && b.top < q.bottom && b.bottom > q.top;
          })
          .map((x) => x.id);
      });
      assert.deepEqual(overlaps, [], `Reef covers ${overlaps} at ${width}`);
      await p.tap('#reef');
      await wait(p, '[data-site=bay]');
      await close(p);
    }
  await p.setViewportSize({ width: 390, height: 844 });
  await tap(p, '#reef');
  await shot(p, 'dock');
  await start(p);
  await check(p, fieldFit);
  await shot(p, 'first');
  const line = await p
    .locator('.br-cell[data-kind=clear]:not(button)')
    .first()
    .evaluate((x) => getComputedStyle(x).boxShadow);
  assert.ok(Number(line.match(/rgba\([^)]*,\s*([\d.]+)\)/)?.[1]) >= 0.28, `faint grid: ${line}`);
  if (all) await sizes(p, ctx);
  await p.keyboard.press('ArrowLeft');
  await wait(p, `${lens}[data-steps="1"]`);
  await tap(p, '[data-act=rewindSub]');
  await wait(p, `${lens}[data-steps="0"]`);
  await p.keyboard.press('h');
  await wait(p, 'button[data-guide=yes]');
  await tap(p, 'button[data-guide=yes]');
  await tap(p, '[data-act=retrySub]');
  await wait(p, `${lens}[data-steps="0"]`);
  await p.setViewportSize({ width: 968, height: 664 });
  await check(p, fieldFit);
  await shot(p, 'reef');
  await rescue(p);
  await wait(p, `${done}[data-pearl="1"][data-silk="1"]`);
  await shot(p, 'land');
  await tap(p, '[data-act=surface]');
  await wait(p, '[data-rescued="3"]');
  if (tour) {
    const keys = await p
      .locator('[data-site][data-team=no]')
      .evaluateAll((a) => a.map((b) => b.dataset.site));
    assert.equal(new Set(keys).size, 6);
    for (const k of keys.filter((k) => k !== 'bay')) {
      await start(p, k);
      await rescue(p);
      await wait(p, `${done}[data-silk="1"]`);
      await tap(p, '[data-act=surface]');
      console.log('Safe landing:', k);
    }
    await wait(p, '[data-rescued="18"]');
    await tap(p, '[data-act=subPaint][data-id=prism]');
    await wait(p, '[data-act=subPaint][data-id=prism]:disabled');
  }
  await tap(p, '#reef-tank');
  await wait(p, tank);
  if (!flat) await wait(p, 'canvas[data-aquarium]');
  if (all) await sizes(p, ctx);
  await tap(p, '#reef-feed');
  await wait(p, `${tank}[data-fed=yes]`);
  await tap(p, '#reef-list');
  await tap(p, '[data-act=spotlight][data-id=dot]');
  await wait(p, '[data-featured=dot]');
  if (tour) {
    await tap(p, '[data-act=tankMate][data-id=nori]');
    await tap(p, '[data-act=tankMate][data-id=polaris]');
    await tap(p, '[data-act=aquascape][data-id=moon]');
  }
  await tap(p, '#reef-watch');
  await p.setViewportSize({ width: 960, height: 660 });
  await wait(p, `${tank}[data-star=dot]`);
  await check(p, fieldFit);
  await shot(p, 'school');
  if (!flat) await photo(p, out);
  await p.reload();
  await tap(p, '#solo');
  await ready(p);
  await tap(p, '#reef');
  await wait(p, `[data-rescued="${tour ? 18 : 3}"]`);
  await tap(p, '#reef-tank');
  await wait(p, `${tank}[data-star=dot][data-water=${tour ? 'moon' : 'sun'}]`);
  if (tour) {
    await close(p);
    await tap(p, '#dock [data-panel=shop]');
    await tap(p, '#pages [data-panel=dyes]');
    for (const k of ['reef', 'abyss']) {
      await tap(p, `[data-act=dye][data-id=${k}]`);
      await wait(p, `[data-act=dye][data-id=${k}]:disabled`);
    }
  }
  assert.equal(sockets, 0);
  console.log('Rescue, relic, undo, restart, school, featured shark and reload OK.');
  await p.close();
}
