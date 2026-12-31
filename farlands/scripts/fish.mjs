import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { trip, checkRelease } from './trip.mjs';
assert.match(await readFile('index.html', 'utf8'), /id="creel"/, 'missing fishing journal');
const { app, base, browser, p, action, move, ready, wait, tap, shot, errors, mobile } =
  await trip();
// Check at the first cue, not after a screenshot or a slow frame can finish a CSS transition.
await p.addInitScript(() => {
  window.cueContrast = [];
  const light = (rgb) => {
    const [r, g, b] = rgb.match(/\d+/g).map((n) => {
      const c = Number(n) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return r * 0.2126 + g * 0.7152 + b * 0.0722;
  };
  new MutationObserver(() => {
    if (document.body.dataset.bite !== 'yes') return;
    const style = getComputedStyle(document.querySelector('#pick'));
    const a = light(style.color),
      b = light(style.backgroundColor);
    window.cueContrast.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
  }).observe(document, { subtree: true, attributeFilter: ['data-bite'] });
});
const open = async () => {
  if (mobile) {
    await tap('#satchel');
    await tap('#fish-book');
  } else await p.keyboard.press('f');
  await p.locator('#creel').waitFor();
};
async function fit() {
  const faults = await p.evaluate(() => {
    const d = document.querySelector('#bag'),
      rect = d.getBoundingClientRect(),
      bad = [];
    if (d.scrollWidth > d.clientWidth + 1 || rect.y < 0 || rect.bottom > innerHeight + 1)
      bad.push('dialog bounds');
    for (const e of d.querySelectorAll('button,#creel,#fish-facts,#fish-list')) {
      if (!e.offsetWidth) continue;
      const b = e.getBoundingClientRect();
      if (
        b.left < rect.left - 1 ||
        b.right > rect.right + 1 ||
        e.scrollWidth > e.clientWidth + 2 ||
        (e.matches('button') && (b.width < 43.9 || b.height < 43.9))
      )
        bad.push([e.id || e.innerText, b.width, b.height]);
      if (
        ['cast', 'find-pier', 'close'].includes(e.id) &&
        (b.bottom > rect.bottom + 1 || b.y < rect.y - 1)
      )
        bad.push(e.id);
    }
    return bad;
  });
  assert.deepEqual(faults, []);
}
async function play(n) {
  await tap('#cast');
  await wait(() => window.snap.activity?.action === 'fish');
  const pulls = await p.evaluate(() => snap.activity.pulls);
  for (let stage = 0; stage <= pulls; stage++) {
    await wait(
      (k) =>
        snap.activity?.ready &&
        snap.activity.stage === k &&
        !document.querySelector('#pick').disabled &&
        document.body.dataset.bite === 'yes',
      stage,
    );
    assert.match(await p.locator('#pick').innerText(), stage ? /Pull/ : /Hook/);
    const transition = await p
      .locator('#pick')
      .evaluate((b) => getComputedStyle(b).transitionDuration);
    assert.equal(transition, '0s', 'The fishing button must switch ink and paper together');
    const contrast = await p.evaluate(() => window.cueContrast.at(-1));
    assert.ok(contrast >= 4.5, `First-frame fishing cue contrast: ${contrast}`);
    if (!stage && n === 1) {
      assert.match(await p.locator('#working').textContent(), /Bite!/);
      await wait(() => document.querySelector('#field').dataset.lines === '1');
      const before = await p.evaluate(() => [snap.activity?.ticket, snap.activity?.elapsed]);
      await shot('bite');
      const after = await p.evaluate(() => [
        snap.activity?.ticket,
        snap.activity?.elapsed,
        snap.report?.message,
      ]);
      assert.equal(
        after[0],
        before[0],
        `Cast changed during capture: ${JSON.stringify([before, after])}`,
      );
    }
    if (mobile) await tap('#pick');
    else await p.keyboard.press('e');
  }
  await wait((n) => !snap.activity && snap.me.angles?.sprat?.count === n, n);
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
  await open();
  await fit();
  assert.equal(await p.locator('[data-fly]').count(), 4);
  await tap('[data-fly=trout]');
  assert.match(await p.locator('#fish-facts').innerText(), /Fishing 2/);
  await tap('[data-fly=sprat]');
  await tap('#find-pier');
  await move('z', 5);
  await move('x', -13.43);
  await action('reed');
  await fit();
  await tap('#pace');
  assert.equal(await p.locator('#pace').getAttribute('aria-pressed'), 'true');
  await tap('#cast');
  await wait(() => snap.activity?.action === 'fish' && snap.activity.ms === 30000);
  await tap('#cut-line');
  await wait(() => !snap.activity);
  assert.ok(!(await p.evaluate(() => snap.me.angles)));
  await action('reed');
  if (app) {
    // A walk cancels through a snapshot alone, not a command receipt.
    await tap('#cast');
    await wait(
      () =>
        document.body.dataset.bite === 'wait' &&
        document.querySelector('#pick').dataset.target === 'reel',
    );
    await move('x', -12.43);
    await wait(() => !snap.activity && document.querySelector('#pick').dataset.target === 'reed');
    assert.ok(
      await p.locator('#pick').isEnabled(),
      'Pier action disabled after walking off a cast',
    );
    assert.ok(!(await p.evaluate(() => snap.me.angles)));
    await move('x', -13.43);
    await action('reed');
  }
  await play(1);
  await open();
  await fit();
  assert.match(await p.locator('#fish-facts').innerText(), /cm/);
  await shot('log');
  if (mobile)
    for (const [width, height] of [
      [844, 390],
      [320, 568],
      [768, 1024],
      [1024, 768],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await tap('[data-fly=perch]');
      await fit();
      await tap('[data-fly=sprat]');
      await fit();
      if (width === 844) await shot('wide');
    }
  if (app) {
    await play(2);
    assert.equal(await p.evaluate(() => snap.me.xp.fishing), 30);
    await tap('#satchel');
    assert.equal(await p.locator('[data-eat=sprat]').count(), 0);
    await tap('#market-link');
    await tap('[data-stock=skewer]');
    await tap('#track-order');
    await move('x', 0);
    await move('z', -14.4);
    await move('x', -1.15);
    await action('common');
    assert.equal(await p.locator('[data-recipe=smoke]').getAttribute('aria-pressed'), 'true');
    await tap('#make');
    await wait(() => snap.me.bag.skewer === 1);
    await move('x', 0);
    await move('z', -2.4);
    await action('nell');
    await tap('[data-stock=skewer]');
    await tap('#trade');
    await wait(() => snap.me.ledger?.copper === 11);
    await tap('#close');
    await tap('#wardrobe');
    await tap('[data-field=hat][data-choice=angler]');
    await tap('#wear');
    await wait(() => snap.me.look?.hat === 'angler');
  } else await tap('#close');
  const log = await p.evaluate(() => snap.me.angles);
  await p.reload();
  await ready();
  assert.equal(await p.evaluate(() => snap.protocol), 10);
  assert.deepEqual(await p.evaluate(() => snap.me.angles), log);
  assert.equal(await p.evaluate(() => snap.me.bag.sprat), 1);
  if (app)
    assert.deepEqual(
      await p.evaluate(() => [snap.me.ledger.copper, snap.me.look.hat, snap.me.xp.cooking]),
      [11, 'angler', 12],
    );
  assert.deepEqual(errors, []);
  console.log(
    app ? 'private valley' : 'public shelf',
    mobile ? 'touch and rotation' : 'desktop',
    'walk → cancel and recast → hook and pull → record and reload',
    app ? '→ second catch, guided cook and sale, hat equipped' : '→ no market or harvest changes',
  );
} catch (e) {
  console.error(
    await p
      .evaluate(() => [
        document.body.innerText.slice(-480),
        window.snap?.me?.pos,
        window.snap?.activity,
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
