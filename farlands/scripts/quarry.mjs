// Drive visible controls only. Loopback earns and wears the wings; public checks use a fresh profile and no shared stock.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { travelers } from './travelers.mjs';
import { trip, checkRelease } from './trip.mjs';
import { trace } from '../core/quarry.js';
assert.ok(
  (await readFile('index.html', 'utf8')).includes('id="prism-board"'),
  'missing light puzzle',
);
const { app, browser, base, p, mobile, ready, move, wait, action, tap, shot, errors } =
  await trip();
await p.addInitScript(() => {
  const get = HTMLCanvasElement.prototype.getContext;
  window.contexts = new Set();
  window.draws = 0;
  HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
    const c = get.call(this, kind, ...args);
    if (kind === 'webgl2' && c && !contexts.has(c)) {
      contexts.add(c);
      for (const name of ['drawElements', 'drawArrays']) {
        const orig = c[name];
        c[name] = function (...args) {
          draws++;
          return orig.apply(this, args);
        };
      }
    }
    return c;
  };
});
let neighbor;
const frame = () =>
  p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
const hit = async (sel) => {
  const fault = await p.locator(sel).evaluate((el) => {
    const r = el.getBoundingClientRect(),
      at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return r.width >= 43.9 &&
      r.height >= 43.9 &&
      r.x >= 0 &&
      r.y >= 0 &&
      r.right <= innerWidth + 1 &&
      r.bottom <= innerHeight + 1 &&
      el.contains(at)
      ? null
      : [r.x, r.y, r.width, r.height, at?.id, innerWidth, innerHeight];
  });
  assert.equal(fault, null, sel + ' not reachable: ' + JSON.stringify(fault));
};
async function fit(playing = false) {
  await frame();
  await hit('#close');
  for (const key of ['dawn', 'tide', 'gloam']) await hit(`[data-seam=${key}]`);
  await hit('#setting-tab');
  await hit('#quarry-act');
  if (playing) {
    for (const n of await p
      .locator('[data-prism]:visible')
      .evaluateAll((nodes) => nodes.map((e) => e.dataset.prism)))
      await hit(`[data-prism="${n}"]`);
  }
  assert.ok(
    await p.evaluate(() => {
      const q = document.querySelector('#bag');
      return q.scrollWidth <= q.clientWidth + 1 && q.scrollHeight <= q.clientHeight + 1;
    }),
    'quarry panel overflow',
  );
}
const menu = async () => {
  if (mobile) {
    await tap('#satchel');
    await tap('#quarry-book');
  } else await p.keyboard.press('k');
  await p.locator('#quarry').waitFor();
};
async function solve(id) {
  await action(id);
  await p.locator('#prism-board').waitFor();
  await wait((id) => snap.quarry?.id === id, id);
  await fit(true);
  if (id === 'dawn') {
    if (mobile) {
      for (const [width, height] of [
        [844, 390],
        [568, 320],
        [320, 568],
        [768, 1024],
        [1024, 768],
        [390, 844],
      ]) {
        await p.setViewportSize({ width, height });
        await fit(true);
        if (width === 844) await shot('wide');
      }
    }
    assert.equal(await p.locator('[data-prism].lit').count(), 0);
    await tap('#quarry-act');
    assert.match(await p.locator('#ore-message').innerText(), /outlined tile/i);
    assert.equal(await p.locator('.focus-turn').count(), 1);
    await tap('#quarry-act');
    await shot('start');
  }
  if (neighbor && id === 'tide') {
    await neighbor.wait((s) => s.quarry?.id === 'tide');
    for (let i = 0; i < 3 && !neighbor.state.quarry.team.length; i++) {
      const b = neighbor.state.quarry;
      await neighbor.action(
        { type: 'quarry', op: 'turn', id, rev: b.rev, round: b.round, tile: trace(b).next },
        'notice',
      );
    }
    await wait(
      (n) =>
        snap.quarry.team.includes(n) &&
        document.querySelector('#ore-context').innerText.toLowerCase().includes('contributing'),
      neighbor.state.number,
    );
  }
  let captured = false;
  for (let t = 0; t < 45; t++) {
    const q = await p.evaluate(() => snap.quarry);
    if (q.until) break;
    const beam = trace(q);
    const next = `[data-prism="${beam.next}"]`;
    if (id === 'dawn' && !captured && beam.lit.length >= 2) {
      await shot('light');
      captured = true;
    }
    assert.equal(await p.locator(next).getAttribute('aria-disabled'), 'false');
    await tap(next);
    await wait(
      (rev) =>
        snap.quarry.rev > rev &&
        !document.querySelector('#prism-board').matches('[aria-busy=true]'),
      q.rev,
    );
  }
  await wait(
    (id) =>
      snap.quarry.until > snap.now &&
      snap.quarry.team.includes(snap.number) &&
      snap.quarry.id === id,
    id,
  );
  await wait(() => document.querySelector('#prism-board').dataset.solved === 'true');
  assert.ok(await p.evaluate(() => snap.me.xp.mining >= 15));
  if (id === 'dawn') await shot('won');
  await tap('#close');
}
try {
  if (app) await p.goto(base);
  else {
    await p.goto(new URL('/', base).href);
    await tap('nav.shelf-games a[href="/farlands/"]');
    await p.waitForURL(base);
  }
  await ready();
  await checkRelease(p, tap);
  await menu();
  await fit();
  const counters = await p.evaluate(() => [draws, snap.now]);
  await p.waitForTimeout(1050);
  await wait((t) => snap.now >= t + 530, counters[1]);
  assert.equal(await p.evaluate(() => draws), counters[0], 'Obscured world should sleep');
  assert.equal(await p.evaluate(() => contexts.size), 1);
  await shot('guide');
  await tap('[data-seam=gloam]');
  assert.match(await p.locator('#quarry').innerText(), /Mining 2/i);
  await tap('[data-seam=dawn]');
  await tap('#quarry-act');
  await wait(() => document.querySelector('#hint').textContent.includes('Amber'));
  await tap('#places');
  await tap('[data-layer=quarry]');
  await wait(() => document.querySelectorAll('#sigils button:not([hidden])').length >= 4);
  await shot('map');
  await p.fill('#finder', 'sapphire');
  await tap('[data-result=tide]');
  assert.match(await p.locator('#spot-name').innerText(), /Sapphire/);
  await tap('#close');
  await move('z', 31.5);
  await move('x', -4);
  await frame();
  await shot('ledge');
  if (!app)
    assert.equal(
      await p.evaluate(() => snap.quarry.rev),
      0,
      'another miner is already working here',
    );
  await solve('dawn');
  await p.reload();
  await ready();
  assert.equal(await p.evaluate(() => snap.me.bag.sunrock), 2);
  assert.equal(await p.evaluate(() => snap.protocol), 10);
  await tap('#satchel');
  await tap('[data-sort=stone]');
  assert.ok(await p.locator('[data-stack=sunrock] .mineral').isVisible());
  assert.equal(await p.locator('[data-eat=sunrock]').count(), 0);
  assert.equal(await p.locator('[data-stack=sunberry]').isVisible(), false);
  await shot('bag');
  if (app) {
    await tap('#market-link');
    await tap('[data-stock=sapphire]');
    assert.match(await p.locator('#source').innerText(), /Facet House/);
    await tap('#track-order');
    await wait(() => document.querySelector('#following').innerText.includes('Mine'));
    if (!mobile) {
      neighbor = await travelers(app).connect();
      await neighbor.go('z', 31.5);
      await neighbor.go('x', -9.5);
    }
    await move('x', -9.5);
    await solve('tide');
    if (neighbor) {
      await neighbor.wait((s) => s.me.bag.surfrock === 3);
      assert.equal(await p.evaluate(() => snap.me.bag.surfrock), 3);
      neighbor.ws.close();
    }
    await wait(() => document.querySelector('#following').innerText.includes('Cut'));
    await move('x', -8);
    await move('z', 38.5);
    await solve('gloam');
    await move('z', 39.4);
    await move('x', -4);
    await frame();
    await shot('house');
    await action('wheel');
    await fit();
    assert.equal(await p.locator('[data-seam=tide]').getAttribute('aria-pressed'), 'true');
    await shot('cut');
    for (const [id, gem] of [
      ['tide', 'sapphire'],
      ['dawn', 'sunstone'],
      ['gloam', 'amethyst'],
    ]) {
      await tap(`[data-seam=${id}]`);
      await tap('#quarry-act');
      await wait((k) => snap.me.bag[k] === 1, gem);
    }
    await tap('#setting-tab');
    await fit();
    await shot('inlay');
    await tap('#quarry-act');
    await wait(() => snap.me.minerals.wings);
    assert.deepEqual(await p.evaluate(() => snap.me.bag), mobile ? {} : { surfrock: 1 });
    await shot('wings-earned');
    await tap('#quarry-act');
    await p.locator('#studio').waitFor();
    const painted = async () =>
      wait(
        () =>
          JSON.parse(document.querySelector('#mirror').dataset.painted ?? '{}').back ===
          'starwings',
      );
    assert.equal(
      await p.locator('[data-choice=starwings]').getAttribute('aria-pressed'),
      'true',
      'the wing reward should open a private fitting',
    );
    await painted();
    assert.notEqual(await p.evaluate(() => snap.me.look?.back), 'starwings');
    const clearance = await p.locator('#mirror').evaluate((c) => {
      const { width: w, height: h } = c,
        data = c.getContext('2d').getImageData(0, 0, w, h).data;
      let lo = w,
        hi = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (
          Math.abs(data[i] - data[0]) +
            Math.abs(data[i + 1] - data[1]) +
            Math.abs(data[i + 2] - data[2]) >
          35
        ) {
          lo = Math.min(lo, (i / 4) % w);
          hi = Math.max(hi, (i / 4) % w);
        }
      }
      return [lo, w - 1 - hi, hi - lo, w];
    });
    assert.ok(
      Math.min(clearance[0], clearance[1]) > 3 && clearance[2] > clearance[3] * 0.48,
      `wing bounds ${clearance}`,
    );
    await tap('[data-choice=halo]');
    await wait(() => JSON.parse(document.querySelector('#mirror').dataset.painted).hat === 'halo');
    await tap('[data-choice=starwings]');
    await p.waitForTimeout(540);
    await frame();
    if (!mobile) {
      const w = p.locator('[data-choice=starwings]');
      await w.hover();
      assert.equal(
        await w.evaluate((el) => getComputedStyle(el).backgroundColor),
        'rgb(23, 83, 67)',
        'selected wing label on hover',
      );
    }
    await shot('wear');
    await tap('#wear');
    await wait(() => snap.me.look?.back === 'starwings');
    if (!mobile) {
      await move('z', 43.5);
      await move('x', -7.1);
      await move('z', 42.5);
      await p.waitForTimeout(600);
      await frame();
      await shot('overlook');
      await move('x', 0);
      await move('z', -2.4);
      await move('x', -0.76);
      await action('nell');
      await tap('[data-stock=surfrock]');
      await tap('#trade');
      await wait(() => snap.me.ledger?.copper === 4);
      await tap('#close');
    }

    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => [
        snap.me.look.hat,
        snap.me.look.back,
        snap.me.xp.mining,
        snap.me.xp.refining,
      ]),
      ['halo', 'starwings', 58, 57],
    );
    if (!mobile) assert.equal(await p.evaluate(() => snap.me.ledger.copper), 4);
  } else await tap('#close');
  assert.deepEqual(errors, []);
  console.log(
    app ? 'Local' : 'Public shelf',
    mobile ? 'touch + rotations' : 'desktop',
    'atlas → light → amber ore → reload & filter',
    app
      ? '→ sapphire order → three seams → cut three → set and wear → reload'
      : 'without shared order spending',
  );
} catch (e) {
  console.error(
    errors.slice(-3),
    await p
      .evaluate(() => [document.body.innerText.slice(-500), window.snap?.me?.pos, window.refusal])
      .catch(() => null),
  );
  await shot('issue').catch(() => {});
  throw e;
} finally {
  neighbor?.ws.close();
  await browser.close();
  await app?.close();
}
