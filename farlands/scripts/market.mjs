// Walk from spawn through the exchange using only ordinary controls. The public
// path checks the guide, route and stock without spending a shared order.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { trip, checkRelease } from './trip.mjs';
assert.match(await readFile('index.html', 'utf8'), /id="market-link"/, 'missing satchel ledger');
const { app, browser, p, shot, move, wait, tap, ready, action, errors, base, mobile } =
  await trip();
const text = (id) => p.locator(id).innerText();
const receipt = (rev) =>
  wait(
    (rev) =>
      snap.me.ledger?.revision === rev &&
      !document.querySelector('#trade').matches('[aria-busy="true"]'),
    rev,
  );
const item = (key) => tap(`[data-stock="${key}"]`),
  tab = (id) => tap(`[data-market="${id}"]`);
async function fit() {
  // Sample the color at the instant selection changes, not after a CSS transition.
  const bad = await p.evaluate(() => {
    const selected = document.querySelector('#stock [aria-pressed=true]');
    const color = getComputedStyle(selected).backgroundColor;
    const expected = 'rgb(28, 87, 74)';
    if (color !== expected) return ['order contrast', color];
    const bag = document.querySelector('#bag'),
      box = bag.getBoundingClientRect(),
      faults = [];
    if (
      box.x < 0 ||
      box.y < 0 ||
      box.right > innerWidth + 1 ||
      box.bottom > innerHeight + 1 ||
      bag.scrollWidth > bag.clientWidth + 1
    )
      faults.push('dialog bounds');
    for (const el of bag.querySelectorAll(
      '#close,#exchange button,#bill,#receipt,#stock,#counter-meta',
    )) {
      if (!el.offsetWidth) continue;
      const r = el.getBoundingClientRect();
      if (r.right > box.right + 1 || r.x < box.x - 1 || el.scrollWidth > el.clientWidth + 2)
        faults.push(el.id || el.textContent);
      if (el.matches('button') && r.height < 43.99)
        faults.push([
          'small',
          el.textContent,
          innerWidth,
          r.height,
          el.offsetHeight,
          getComputedStyle(el).transform,
        ]);
    }
    return faults;
  });
  assert.deepEqual(bad, []);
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
  await tap('#satchel');
  await tap('#market-link');
  await fit();
  assert.equal(await p.locator('#trade').isEnabled(), false);
  assert.ok(await p.locator('#go-stall').isVisible());
  await item('tea');
  assert.match(await text('#bill'), /Sunberry/);
  await shot('order');
  if (!app) {
    await tap('#go-stall');
    await move('z', 0.15);
    await move('x', -2.65);
    await action('nell');
    await fit();
    await tab('bank');
    assert.ok(await p.locator('#trade').isDisabled());
    await tab('shop');
    await item('guild');
    assert.match(await text('#bill'), /Guild gloves/);
    await fit();
    await tap('#close');
    await p.reload();
    await ready();
    assert.equal(await p.evaluate(() => snap.protocol), 10);
    console.log(
      'LIVE: shelf, v0.11.0, remote preview, guided walk, bank and shop, protocol 10 reload.',
    );
  } else {
    await tap('#track-order');
    await action('brook');
    await wait(() => snap.me.bag.sunberry === 1);
    await wait(() => document.querySelector('#following').innerText.includes('Dewplum'));
    await tap('#places');
    await wait(() => document.querySelector('#locate-goal').textContent.includes('Dewplum'));
    await tap('#locate-goal');
    assert.match(await text('#spot-name'), /Dewplum/);
    assert.match(await text('#spot-note'), /Pick Dewplum/);
    await tap('#close');
    await move('z', -2.05);
    await action('bend');
    await wait(() => snap.me.bag.dewplum === 1);
    await move('z', -4);
    await move('x', 5.5);
    await action('brook-east');
    await wait(() => snap.me.bag.sunberry === 2);
    await move('z', -7.2);
    // Pressing a station opens the sheet on touch-down. Lifting the same finger
    // must not click whatever button appeared beneath it, even if the UI moved.
    if (mobile)
      await p.evaluate(() => {
        window.sheetClicks = 0;
        document.querySelector('#bag').addEventListener('click', () => window.sheetClicks++, true);
      });
    await action('orchard');
    if (mobile)
      assert.equal(await p.evaluate(() => window.sheetClicks), 0, 'tap leaked into the menu');
    assert.ok(await p.locator('#make').isVisible(), 'opening the fire must not submit the recipe');
    assert.equal(await p.locator('[data-recipe=tea]').getAttribute('aria-pressed'), 'true');
    await tap('#make');
    await wait(() => snap.me.bag.tea === 1);
    await move('z', 0.25);
    await move('x', -2.06);
    await wait(() => document.querySelector('#pick').dataset.target === 'nell');
    await wait(() => document.querySelector('#toast').hidden);
    if (!mobile) await p.mouse.wheel(0, -105);
    await p.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    await shot('awning');
    await action('nell');
    await fit();
    assert.equal(await p.locator('#trade').isEnabled(), true);
    assert.match(await text('#bill'), /Orchard tea/);
    await shot('counter');
    await tab('bank');
    await item('sunberry');
    await tap('#trade');
    await receipt(1);
    assert.equal(await p.evaluate(() => snap.me.ledger.banks.vale.sunberry), 1);
    await tap('#close');
    await p.reload();
    await ready();
    await action('nell');
    await tab('bank');
    await item('sunberry');
    assert.match(await text('#trade'), /Withdraw/);
    await tap('#trade');
    await receipt(2);
    await tab('orders');
    await item('tea');
    assert.match(await text('#trade'), /16/);
    await tap('#trade');
    await receipt(3);
    assert.equal(await p.evaluate(() => snap.me.ledger.copper), 16);
    assert.equal(await p.evaluate(() => snap.me.bag.tea), undefined);
    await item('sunberry');
    await tap('#trade');
    await receipt(4);
    assert.equal(await p.evaluate(() => snap.me.xp.commerce), 32);
    await tab('shop');
    await item('parcel');
    await fit();
    await tap('#trade');
    await receipt(5);
    assert.equal(await p.evaluate(() => snap.me.ledger.copper), 9);
    assert.ok(await p.locator('#trade').isDisabled());
    await shot('shop');
    if (mobile) {
      for (const [width, height] of [
        [844, 390],
        [320, 568],
        [768, 1024],
        [1024, 768],
        [390, 844],
      ]) {
        await p.setViewportSize({ width, height });
        await tab('orders');
        await item('tart');
        await fit();
        if (width === 844) await shot('wide');
        await tab('bank');
        await fit();
        await tab('shop');
        await item('parcel');
        await fit();
      }
    }
    await tap('#open-wardrobe');
    await tap('[data-field=back][data-choice=parcel]');
    await tap('[data-field=hat][data-choice=plume]');
    await tap('#wear');
    await wait(() => snap.me.look?.back === 'parcel' && snap.me.look.hat === 'plume');
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => [
        snap.me.ledger.copper,
        snap.me.ledger.delivered,
        snap.me.look.back,
        snap.me.look.hat,
      ]),
      [9, 2, 'parcel', 'plume'],
    );
    console.log(
      mobile ? 'touch & rotation' : 'desktop',
      'guided tea → bank & reload → two deliveries → Commerce 2 → parcel pack and merchant cap persisted',
    );
  }
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(
    await p
      .evaluate(() => [document.body.innerText.slice(-650), window.snap?.me?.pos, window.refusal])
      .catch(() => null),
  );
  await shot('issue');
  throw e;
} finally {
  await browser.close();
  await app?.close();
}
