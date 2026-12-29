// One bounded renderer, an empty purse and regular movement. The public check
// reads the street and its live sketch without ever claiming a real plot.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { cottageRoute } from './cottage.mjs';
import { trip } from './trip.mjs';
assert.match(await readFile('index.html', 'utf8'), /id="model-yard"/, 'missing building preview');
const { app, base, p, browser, tap, ready, move, action, wait, shot, mobile, errors, daylight } =
  await trip();
const target = () => p.locator('#pick').getAttribute('data-target');
const paint = () =>
  wait(
    () =>
      document.querySelector('#model-yard').dataset.painted ===
        document.querySelector('#model-yard').dataset.requested &&
      !!document.querySelector('#model-yard').dataset.painted,
  );
async function confirm(rev) {
  await tap('#commit-piece');
  await wait(
    (n) =>
      snap.plots.alder.rev === n &&
      document.querySelector('#shop-plan').getAttribute('aria-busy') === 'false',
    rev,
  );
  await paint();
}
async function fit() {
  const faults = await p.evaluate(() => {
    const d = document.querySelector('#bag'),
      box = d.getBoundingClientRect();
    const issues = [];
    if (d.scrollWidth > d.clientWidth + 1 || box.top < 0 || box.bottom > innerHeight + 1)
      issues.push('dialog');
    for (const el of d.querySelectorAll('button,select,canvas')) {
      if (!el.offsetWidth) continue;
      const b = el.getBoundingClientRect();
      if (b.right > box.right + 1 || b.left < box.left - 1 || b.height < 43.9 || b.width < 43.9)
        issues.push([el.id || el.innerText, b.width, b.height]);
      if (
        ['commit-piece', 'close', 'model-yard'].includes(el.id) &&
        (b.bottom > innerHeight + 1 || b.top < 0)
      )
        issues.push(el.id);
    }
    const canvas = document.querySelector('#model-yard');
    if (!canvas.hidden) {
      const a = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      const colors = new Set(new Uint32Array(a.data.buffer));
      if (colors.size < 8) issues.push('blank model');
    }
    return issues;
  });
  assert.deepEqual(faults, []);
}
try {
  if (app) await p.goto(base);
  else {
    await p.goto(new URL('/', base).href);
    await tap('nav.shelf-games a[href="/farlands/"]');
    await p.waitForURL(base);
  }
  await ready();
  assert.equal(await p.locator('#loading small').textContent(), 'v0.7.0');
  await tap('#help');
  assert.match(await p.locator('#bag footer').innerText(), /v0\.7\.0/i);
  await tap('#close');
  if (app) {
    await action('brook');
    await wait(() => snap.me.bag.sunberry === 1);
    await move('z', -2.1);
    await action('bend');
    await wait(() => snap.me.bag.dewplum === 1);
    await action('nell');
    for (const [k, copper] of [
      ['sunberry', 5],
      ['dewplum', 11],
    ]) {
      await tap(`[data-stock=${k}]`);
      await tap('#trade');
      await wait((n) => snap.me.ledger?.copper === n, copper);
    }
    await tap('#close');
    await move('z', -4);
    await move('x', 5.9);
    await action('brook-east');
    await wait(() => snap.me.bag.sunberry === 1);
  }
  await move('z', 2.5);
  if (mobile) {
    await tap('#places');
    await tap('#row-guide');
  } else await p.keyboard.press('h');
  assert.equal(await p.locator('[data-lot]').count(), 8);
  await tap('[data-lot=alder]');
  await move('x', 12);
  await move('z', 1.25);
  await action('alder');
  await paint();
  await fit();
  await shot('lot');
  if (process.argv.includes('--cottage'))
    await cottageRoute({
      app,
      p,
      shot,
      wait,
      paint,
      confirm,
      tap,
      move,
      action,
      fit,
      ready,
      mobile,
      daylight,
    });
  else if (!app) {
    await tap('#close');
    await p.reload();
    await ready();
    assert.equal(await p.evaluate(() => snap.protocol), 7);
    assert.ok(!(await p.evaluate(() => Object.values(snap.plots).some((l) => l.mine))));
    console.log(
      'PUBLIC shelf → 0.7.0 → workshop map → Alder → painted preview → reconnect; no public claim.',
    );
  } else {
    await confirm(1);
    // The center of the actual canvas maps to the central deck. Adjacent cells
    // remain selectable via the keyboard-accessible square controls.
    await tap('#model-yard');
    assert.equal(await p.locator('[data-cell="4"]').getAttribute('aria-pressed'), 'true');
    const cell = (n) => tap(`[data-cell="${n}"]`),
      part = (v) => p.locator('#pick-part').selectOption(v);
    await cell(0);
    assert.ok(await p.locator('#commit-piece').isDisabled());
    await cell(1);
    await confirm(2);
    await cell(0);
    await confirm(3);
    await part('window');
    await tap('#turn-piece');
    await tap('[data-stain=lake]');
    await paint();
    assert.equal(await p.evaluate(() => snap.plots.alder.rev), 3);
    await confirm(4);
    assert.deepEqual(await p.evaluate(() => snap.plots.alder.tiles[0].piece), {
      part: 'window',
      turn: 3,
      dye: 'lake',
    });
    await cell(2);
    await confirm(5);
    await part('stove');
    await paint();
    await fit();
    await shot('blueprint');
    await confirm(6);
    assert.equal(await p.evaluate(() => snap.me.xp.construction), 45);
    assert.equal(await p.evaluate(() => snap.me.ledger.copper), 0);
    await tap('#guest-page');
    await tap('#guest-use');
    await wait(() => snap.plots.alder.open);
    await tap('#build-page');
    if (mobile)
      for (const [width, height] of [
        [844, 390],
        [320, 568],
        [768, 1024],
        [1024, 768],
        [390, 844],
      ]) {
        await p.setViewportSize({ width, height });
        await cell(0);
        await paint();
        await fit();
        if (width === 844) await shot('landscape');
      }
    await tap('#close');
    await p.reload();
    await ready();
    assert.ok(
      await p.evaluate(
        () =>
          snap.plots.alder.mine &&
          snap.plots.alder.open &&
          snap.plots.alder.tiles[0].piece.turn === 3,
      ),
    );
    await wait(() => document.querySelector('#field').dataset.workshops === '1');
    await shot('street');
    await move('x', 12.62);
    await move('z', -2.85);
    if ((await target()) === 'alder') await tap('#switch');
    await action('work:alder:7:2');
    await tap('[data-recipe=roast]');
    await tap('#make');
    await wait(() => snap.me.bag.roast === 1);
    console.log(
      mobile ? 'phone + rotations' : 'desktop',
      'Alder claimed with 11 market copper, support rule, window turned and dyed, stove, mastery 2, guest access, save, reload and cooked on player stove.',
    );
  }
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(
    await p
      .evaluate(() => [document.body.innerText.slice(-400), window.snap?.me?.pos, window.refusal])
      .catch(() => null),
  );
  await shot('issue');
  throw e;
} finally {
  await browser.close();
  await app?.close();
}
