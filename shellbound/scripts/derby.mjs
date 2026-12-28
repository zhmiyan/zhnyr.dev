import assert from 'node:assert/strict';
import { openField, bring } from './scouts.mjs';
const wait = (p, s) => p.waitForSelector(s),
  tap = (p, s) => p.tap(s);
// Recorded player inputs, not private host state. The race still goes through every button and acknowledgement.
const plans = {
  meadow: 'gsdggdd',
  lake: 'dsgggdd',
  grove: 'dsdgdgg',
  peak: 'ggddsgd',
  hollow: 'gdgdgsd',
  cove: 'dsdsdgd',
};
const byLeg = (k) => `[data-lens=derby][data-leg="${k}"]`;
async function openTent(p) {
  assert.equal(
    await p.locator('#derby:visible').count(),
    1,
    'Derby is reachable directly from this village',
  );
  await tap(p, '#derby');
  await wait(p, '#dr-course');
}
async function start(p, mode = 'solo') {
  await tap(p, `[data-start=${mode}]`);
  if (mode !== 'duel') await wait(p, byLeg(0));
}
async function move(p, k, m) {
  await wait(p, byLeg(k));
  await tap(p, `[data-move=${m}]`);
  await wait(p, byLeg(k + 1));
}
async function visible(p, check) {
  await check(p);
  const blocked = await p.evaluate(() =>
    [...document.querySelectorAll('dialog[open] button, #hud button')]
      .filter((b) => b.offsetWidth && !b.disabled && getComputedStyle(b).visibility !== 'hidden')
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return !b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      })
      .map((b) => b.outerHTML.slice(0, 80)),
  );
  assert.deepEqual(blocked, []);
}
async function make(p) {
  await p.tap('#online');
  await p.getByText('Create caravan').tap();
  await wait(p, '#crew');
}
async function couple(a, { open, page, close, ready, shot }) {
  await make(a);
  await ready(a);
  await tap(a, '#crew');
  const id = (await a.locator('#pages .note').first().innerText()).split(' ')[1];
  assert.match(id, /^[a-f0-9]{8}$/);
  await close(a);
  const b = await open(390, 844, true);
  await b.bringToFront();
  await b.tap('#online');
  await b.locator('.rooms .row').filter({ hasText: id }).getByText('Join').tap();
  await ready(b);
  await tap(b, '#crew');
  await tap(b, '[data-act=bridge]');
  await wait(b, '[data-act=cross]');
  await close(b);
  await openTent(a);
  await start(a, 'duel');
  await wait(b, '#derby.ping');
  await tap(b, '#derby');
  await tap(b, '[data-act=joinDerby]');
  await wait(b, byLeg(0));
  await wait(a, byLeg(0));
  const guest = 'gsddgsd';
  for (let k = 0; k < 7; k++) {
    const order =
      k % 2
        ? [
            [a, plans.meadow],
            [b, guest],
          ]
        : [
            [b, guest],
            [a, plans.meadow],
          ];
    const [[first, f], [last, l]] = order;
    await first.tap(`[data-move=${f[k]}]`);
    await wait(first, '[data-locked=true]');
    await wait(last, '[data-ready=true]');
    assert.equal(await first.locator('[data-move]:enabled').count(), 0);
    if (k === 0) {
      assert.equal(await last.locator('[data-side=them]').getAttribute('data-distance'), '0');
      assert.match(await b.innerText('.dr-bottom'), /rival/i);
      assert.equal(await b.locator('.dr-tank svg').count(), 2);
      await shot(b, 'sealed');
    }
    await last.tap(`[data-move=${l[k]}]`);
    await Promise.all([wait(first, byLeg(k + 1)), wait(last, byLeg(k + 1))]);
  }
  const read = (p, side) => p.locator(`[data-side=${side}]`).getAttribute('data-distance');
  assert.equal(await read(a, 'you'), await read(b, 'them'));
  assert.equal(await read(a, 'them'), await read(b, 'you'));
  console.log('Compared results:', await read(a, 'you'), await read(b, 'you'));
  await shot(a, 'duel-result');
  await tap(b, '#dr-tent');
  await tap(a, '#dr-tent');
  await start(b, 'duel');
  await tap(a, '[data-act=joinDerby]');
  await wait(b, byLeg(0));
  await b.tap('[data-move=s]');
  await wait(b, '[data-locked=true]');
  await a.reload();
  await wait(b, '#dr-course');
  await make(a);
  await openTent(a);
  await b.reload();
  await make(b);
  await openTent(b);
  for (const p of [a, b]) {
    await page(p, 'cups');
    await wait(p, '[data-cup=meadow][data-medal=gold]');
    await p.close();
  }
  console.log(
    'Sealed alternating inputs, mirrored finish, loss of rival, both record books restored.',
  );
}
export async function derbyCheck(ctx, mode) {
  const { open, ready, shot, page, fit, fieldFit, close } = ctx;
  const solo = mode !== 'derby-pair';
  const p = await open(solo ? 390 : 968, solo ? 844 : 622, true);
  assert.match(await p.innerText('#title'), /Pocket Derby · v1\.7\.0/);
  if (!solo) return couple(p, ctx);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  await shot(p, 'pocket-derby');
  await p.tap('#solo');
  await ready(p);
  p.setDefaultTimeout(23000);
  if (mode === 'derby-tour') {
    await openField(p);
    await tap(p, '#overview');
    for (const [i, name] of ['pea', 'purl', 'rosie'].entries()) {
      await bring(p, name);
      await wait(p, i === 2 ? '[data-rescued=meadow]' : `[data-banked="${i + 1}"]`);
    }
    await close(p);
    await openTent(p);
    await p.selectOption('#dr-racer', 'purl');
    for (const [course, plan] of Object.entries(plans)) {
      await p.selectOption('#dr-course', course);
      await start(p);
      await wait(p, '[data-side=you][data-racer=purl]');
      for (const [j, m] of [...plan].entries()) await move(p, j, m);
      await wait(p, '[data-finish=gold]');
      console.log(course, await p.innerText('[data-side=you]'));
      await tap(p, '#dr-tent');
    }
    await page(p, 'cups');
    assert.equal(await p.locator('[data-medal=gold]').count(), 6);
    await tap(p, '[data-act=pennant][data-id=cove]');
    await wait(p, '[data-flying=cove]');
    await page(p, 'dyes');
    await tap(p, '[data-act=dye][data-id=victory]');
    await p.reload();
    await p.tap('#solo');
    await ready(p);
    await openTent(p);
    await page(p, 'cups');
    await wait(p, '[data-flying=cove]');
    await shot(p, 'flags');
    await page(p, 'dyes');
    await wait(p, '[data-id=victory]:disabled');
    console.log('All six gold with Purl, Victory lap dye and Cove flag restored');
  } else {
    await visible(p, fit);
    await openTent(p);
    await shot(p, 'tent');
    assert.equal(await p.locator('#dr-racer option').count(), 1);
    await start(p);
    if (!process.env.FLAT) await wait(p, 'canvas[data-derby="meadow:0"]');
    await visible(p, fieldFit);
    await shot(p, 'ready');
    await p.keyboard.press('1');
    await wait(p, byLeg(1));
    await move(p, 1, 's');
    await p.waitForTimeout(750);
    await shot(p, 'tailwind');
    await close(p);
    await p.tap('#derby');
    await wait(p, byLeg(2));
    if (mode === 'derby-motion') {
      const sample = () => p.locator('canvas').getAttribute('data-sprint');
      const old = await sample();
      await move(p, 2, 'd');
      await p.waitForFunction(
        (key) => document.querySelector('canvas').dataset.sprint !== key,
        old,
      );
      await wait(p, 'canvas[data-derby="meadow:3"]');
      console.log('Animated race changed rendered distance');
      await p.close();
      return;
    }
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [568, 320],
      [740, 360],
      [844, 390],
      [820, 1080],
      [1080, 820],
      [1280, 720],
      [944, 630],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(100);
      try {
        await visible(p, fieldFit);
      } catch (e) {
        console.log('bad layout', width, height);
        await shot(p, 'error');
        throw e;
      }
    }
    for (let i = 2; i < 7; i++) {
      await move(p, i, plans.meadow[i]);
      if (i === 4) await shot(p, 'sprint');
    }
    await wait(p, '[data-finish=gold]');
    assert.equal(await p.getAttribute('[data-side=you]', 'data-distance'), '36');
    await visible(p, fieldFit);
    await shot(p, 'winner');
    await tap(p, '#dr-review');
    await wait(p, '[data-review="1"]');
    await tap(p, '#dr-next');
    await wait(p, '[data-review="2"]');
    await tap(p, '#dr-results');
    await tap(p, '#dr-tent');
    await start(p, 'echo');
    await move(p, 0, 'd');
    assert.ok(await p.isDisabled('[data-move=d]'));
    await tap(p, '#dr-exit');
    await tap(p, '#dr-exit');
    await wait(p, '#dr-course');
    await p.reload();
    await tap(p, '#solo');
    await ready(p);
    if (!process.env.FLAT) await wait(p, 'canvas[data-pennant=meadow]');
    await shot(p, 'pennant');
    await openTent(p);
    await page(p, 'cups');
    await wait(p, '[data-cup=meadow][data-medal=gold]');
    await wait(p, '[data-flying=meadow]');
    console.log(
      'Solo: 36m, gold, keyboard, touch, rotation, review, echo, exhausted Dash, retire and flag after reload.',
    );
  }
  assert.equal(sockets, 0);
  await p.close();
}
