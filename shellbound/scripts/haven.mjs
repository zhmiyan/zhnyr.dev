import assert from 'node:assert/strict';
import { bring, openField } from './scouts.mjs';
const wait = (p, s) => p.waitForSelector(s);
async function rescue(p) {
  await openField(p);
  await p.tap('#overview');
  for (const [i, id] of ['pea', 'purl', 'rosie'].entries()) {
    await bring(p, id);
    await wait(p, i === 2 ? '[data-rescued=meadow]' : `[data-banked="${i + 1}"]`);
  }
}
async function puzzle(p, page, shot, first = false) {
  await page(p, 'dew');
  await wait(p, '#dew-board');
  if (first) {
    const tile = p.locator('[data-square]:enabled').first();
    const m = await tile.getAttribute('data-ports');
    await tile.tap();
    assert.notEqual(await tile.getAttribute('data-ports'), m);
    await p.tap('#dew-reset');
    assert.equal(await tile.getAttribute('data-ports'), m);
    await shot(p, 'waterworks');
  }
  for (let n = 0; n < 50; n++) {
    if (await p.locator('[data-act=irrigate]:enabled').count()) break;
    await p.tap('#dew-hint');
    await p.tap('[data-tip=yes]');
  }
  await p.tap('[data-act=irrigate]');
  await wait(p, '[data-watered=yes]');
  await page(p, 'haven');
}
async function make(p) {
  await p.tap('#online');
  await p.getByText('Create caravan').tap();
  await wait(p, '#crew');
}
async function checkTouch(p, fit) {
  await fit(p);
  const hits = await p.evaluate(() =>
    [...document.querySelectorAll('dialog[open] button,#hud .journeys>button')]
      .filter((b) => b.offsetWidth && !b.disabled && getComputedStyle(b).visibility !== 'hidden')
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      })
      .map((b) => b.outerHTML.slice(0, 110)),
  );
  assert.deepEqual(hits, []);
}
export async function havenCheck({ open, ready, shot, close, panel, fieldFit, page, fit }, mode) {
  const pair = mode === 'haven-pair',
    p = await open(pair ? 900 : 390, pair ? 620 : 844, true);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  assert.match(await p.innerText('#title'), /Pocket Derby · v1\.7\.0/);
  if (!pair) await shot(p, 'snailhaven-title');
  if (pair) await make(p);
  else await p.tap('#solo');
  await ready(p);
  p.setDefaultTimeout(15000);
  assert.equal(await p.locator('#haven:visible').count(), 1, 'Haven opens from the village');
  await checkTouch(p, fit);
  if (mode === 'dew') {
    await p.tap('#haven');
    await wait(p, '[data-lens=haven]');
    const plots = await p.locator('[data-plot]').evaluateAll((ns) => ns.map((n) => n.dataset.plot));
    assert.equal(new Set(plots).size, 6);
    for (const [j, id] of plots.entries()) {
      await p.tap(`[data-plot=${id}]`);
      await puzzle(p, page, shot, j === 0);
      await wait(p, `[data-plot=${id}][data-wet=true]`);
      console.log('Turned channels and watered', id);
    }
    await close(p);
    await p.reload();
    await p.tap('#solo');
    await p.tap('#haven');
    assert.equal(await p.locator('[data-plot][data-wet=true]').count(), 6);
    await page(p, 'dew');
    assert.equal(await p.locator('[data-act=irrigate]').count(), 0);
    await p.close();
    return;
  }
  await panel(p, 'garden');
  for (const slot of [0, 1]) await p.tap(`[data-act=harvest][data-slot="${slot}"]`);
  await close(p);
  if (!pair) {
    await panel(p, 'trail');
    await p.tap('[data-act=gather]');
    await close(p);
    await p.tap('#haven');
    await wait(p, '[data-lens=haven]');
    await checkTouch(p, fieldFit);
    await puzzle(p, page, shot, true);
    await close(p);
  }
  await rescue(p);
  await page(p, 'haven');
  await p.tap('[data-roof=cap]');
  await wait(p, '[data-plot=meadow][data-house=cap]');
  if (!process.env.FLAT) await wait(p, 'canvas[data-haven="meadow:cap:3"]');
  const give = async (t, id) => {
    await t.tap(`[data-child=${id}]`);
    await t.tap(`[data-act=wish][data-id=${id}]`);
    await wait(t, `[data-child=${id}][data-given]`);
  };
  if (pair) {
    await close(p);
    await p.tap('#crew');
    const room = (await p.locator('#pages .note').first().innerText()).split(' ')[1];
    assert.match(room, /^[a-f0-9]{8}$/);
    await close(p);
    await p.tap('#haven');
    const g = await open(390, 844, true);
    await g.bringToFront();
    await g.tap('#online');
    await g.locator('.rooms .row').filter({ hasText: room }).getByText('Join').tap();
    await ready(g);
    await panel(g, 'trail');
    await g.tap('[data-act=gather]');
    await close(g);
    await g.tap('#crew');
    await g.tap('[data-act=bridge]');
    await wait(g, '[data-act=cross]');
    await page(g, 'haven');
    await g.tap('[data-act=cross]');
    await wait(g, '[data-guest=true]');
    await wait(g, '[data-plot=meadow][data-house=cap]');
    assert.equal(await g.locator('[data-act=settle]').count(), 0);
    await give(g, 'purl');
    const clearance = await g.evaluate(() => {
      const bar = document.querySelector('.hv-nav').getBoundingClientRect();
      const toast = document.querySelector('#message').getBoundingClientRect();
      return toast.height ? toast.top - bar.bottom : 0;
    });
    assert.ok(clearance >= 0, `notice crosses navigation by ${-clearance}px`);
    await wait(p, '[data-child=purl][data-given=guest]');
    await shot(g, 'next-door');
    await g.tap('[data-act=cross]');
    await wait(g, '[data-guest=false]');
    await wait(g, '[data-plot=meadow][data-house=empty]');
    await g.reload();
    await make(g);
    await g.tap('[aria-label="Field journal"]');
    assert.match(await g.locator('.bag .line').filter({ hasText: 'Driftwood' }).innerText(), /1/);
    await g.close();
    await p.reload();
    await make(p);
    await p.tap('#haven');
    await wait(p, '[data-child=purl][data-given=guest]');
    await p.close();
    console.log(
      'Guest delivered one driftwood; own bag and neighbor garden independently restored.',
    );
    return;
  }
  for (const id of ['pea', 'purl', 'rosie']) await give(p, id);
  await wait(p, '[data-plot=meadow][data-lit=true]');
  assert.match(await p.innerText('#pages [data-panel=dyes]'), /Wear dye/);
  await p.tap('#haven-zoom');
  await wait(p, '[data-zoom=true]');
  await p.waitForTimeout(550);
  await shot(p, 'cottage');
  await p.tap('#haven-sky');
  await wait(p, '[data-night=true]');
  await p.setViewportSize({ width: 1050, height: 690 });
  await p.waitForTimeout(450);
  await shot(p, 'first-light');
  await p.tap('#haven-zoom');
  await p.tap('#remodel');
  await p.tap('[data-roof=bell]');
  await wait(p, '[data-plot=meadow][data-house=bell]');
  await shot(p, 'neighborhood');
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
    await p.waitForTimeout(140);
    try {
      await checkTouch(p, fieldFit);
      await p.tap('[data-plot=cove]');
      await wait(p, '[data-selected=cove]');
      await checkTouch(p, fieldFit);
      await p.tap('[data-plot=meadow]');
    } catch (e) {
      console.log(width, height);
      await shot(p, 'fit-error');
      throw e;
    }
  }
  await page(p, 'dyes');
  await p.tap('[data-act=dye][data-id=rosewater]');
  await wait(p, '[data-id=rosewater]:disabled');
  await p.reload();
  await p.tap('#solo');
  await ready(p);
  await p.tap('#haven');
  await wait(p, '[data-plot=meadow][data-lit=true][data-house=bell]');
  await page(p, 'dyes');
  await wait(p, '[data-id=rosewater]:disabled');
  assert.equal(sockets, 0);
  await p.close();
  console.log(
    'Irrigation, rescue, three wishes, lights, roof, nine sizes and Rosewater persisted.',
  );
}
