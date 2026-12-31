import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { trip, checkRelease } from './trip.mjs';
import { travelers } from './travelers.mjs';
assert.match(await readFile('index.html', 'utf8'), /id="garden-lens"/, 'garden view missing');
const { app, browser, base, p, ready, wait, move, tap, action, shot, mobile, errors } =
  await trip();
let friend;
const farm = async () => {
  if (mobile) {
    await tap('#satchel');
    await tap('#garden-book');
  } else await p.keyboard.press('j');
  await p.locator('#garden').waitFor();
};
async function hit(selector) {
  const issue = await p.locator(selector).evaluate((b) => {
    const a = b.getBoundingClientRect(),
      x = a.left + a.width / 2,
      y = a.top + a.height / 2,
      e = document.elementFromPoint(x, y);
    return b.contains(e) &&
      a.width >= 43.9 &&
      a.height >= 43.9 &&
      a.top >= 0 &&
      a.bottom <= innerHeight + 1 &&
      a.left >= 0 &&
      a.right <= innerWidth + 1
      ? null
      : [b.id, a.x, a.y, a.width, a.height, e?.id];
  });
  assert.equal(issue, null, selector + ' obscured: ' + JSON.stringify(issue));
}
async function frame() {
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
async function fit() {
  await frame();
  await hit('#close');
  for (const k of [0, 1, 2]) await hit(`button[data-bed="${k}"]`);
  await hit('#garden-act');
  assert.ok(
    await p.evaluate(() => {
      const el = document.querySelector('#garden');
      return (
        el.scrollWidth <= el.clientWidth + 1 &&
        document.querySelector('#bag').scrollHeight <=
          document.querySelector('#bag').clientHeight + 1
      );
    }),
    'No sheet overflow',
  );
}
const intent = async (op) => {
  await wait((k) => {
    const b = document.querySelector('#garden-act');
    return b.dataset.op === k && !b.disabled;
  }, op);
  const rev = await p.evaluate(() => snap.me.farm?.rev ?? 0);
  await tap('#garden-act');
  await wait((r) => snap.me.farm?.rev === r + 1, rev);
};
try {
  if (app) await p.goto(base);
  else {
    await p.goto(new URL('/', base).href);
    await tap('nav.shelf-games a[href="/farlands/"]');
    await p.waitForURL(base);
  }
  await ready();
  await checkRelease(p, tap);
  await farm();
  await hit('#pin-field');
  assert.equal(await p.locator('#garden-act').isVisible(), false);
  await tap('#pin-field');
  await wait(() => document.querySelector('#hint').textContent.includes('Honeyfield'));
  await tap('#places');
  await p.fill('#finder', 'radish');
  await tap('[data-result=honeyfield]');
  assert.equal(await p.locator('#spot-name').innerText(), 'Honeyfield');
  await tap('#close');
  await move('z', 16.8);
  await move('x', 5.6);
  await action('honeyfield');
  await fit();
  await tap('[data-seed=pumpkin]');
  assert.ok(await p.locator('#garden-act').isDisabled());
  await tap('[data-seed=radish]');
  if (mobile) {
    for (const [width, height] of [
      [844, 390],
      [320, 568],
      [768, 1024],
      [1024, 768],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await fit();
      if (width === 844) await shot('wide');
    }
  }
  if (!mobile) await p.locator('[data-seed=radish]').hover();
  const ratio = await p.locator('[data-seed=radish]').evaluate((el) => {
    const light = (rgb) => {
      const [r, g, b] = rgb.match(/\d+/g).map((n) => {
        const x = Number(n) / 255;
        return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
      return r * 0.2126 + g * 0.7152 + b * 0.0722;
    };
    const b = light(getComputedStyle(el).backgroundColor);
    return Math.min(
      ...[...el.querySelectorAll('b,small')].map((span) => {
        const a = light(getComputedStyle(span).color);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      }),
    );
  });
  assert.ok(ratio >= 4.5, `Selected seed contrast ${ratio}`);
  assert.equal(await p.locator('#crop-stamps [data-stamp]').count(), 4);
  await wait(() => document.querySelector('#garden-lens').dataset.growth === 'Empty,Empty,Empty');
  await shot('field');
  await intent('sow');
  await intent('water');
  assert.ok(await p.evaluate(() => snap.me.farm.beds[0].watered));
  if (app) {
    await hit('[data-soil="1"]');
    await tap('[data-soil="1"]');
    await wait(
      () => document.querySelector('button[data-bed="1"]').getAttribute('aria-pressed') === 'true',
    );
    await tap('[data-seed=radish]');
    await intent('sow');
    await intent('water');
    await tap('button[data-bed="2"]');
    await tap('[data-seed=carrot]');
    await intent('sow');
    if (!mobile) {
      friend = await travelers(app).connect();
      await friend.go('z', 16.8);
      await friend.go('x', 5.6);
      const visit = { type: 'farm', id: 'honeyfield' };
      await friend.action({ ...visit, op: 'sow', bed: 0, seed: 'carrot', rev: 0 }, 'notice');
      await friend.action({ ...visit, op: 'share', open: true }, 'notice');
      await tap('#garden-visits');
      await tap('[data-help="0"]');
      await friend.wait((s) => s.me.farm.beds[0].helped);
      await tap('#garden-share');
      await friend.wait((s) => s.gardeners.length === 1);
      const guest = friend.state.gardeners[0];
      await friend.action(
        { ...visit, op: 'pollinate', bed: 2, host: guest.number, rev: guest.rev },
        'notice',
      );
      await wait(() => snap.me.farm.beds[2].helped);
      await tap('#garden-mine');
      friend.ws.close();
    }
  }
  const planted = await p.evaluate(() => snap.me.farm);
  await p.reload();
  await ready();
  assert.deepEqual(await p.evaluate(() => snap.me.farm), planted);
  assert.equal(await p.evaluate(() => snap.sharing), false);
  await action('honeyfield');
  await tap('button[data-bed="0"]');
  await wait(() => document.querySelector('#garden-lens').dataset.growth?.startsWith('Ready'));
  await shot('harvest');
  await intent('harvest');
  assert.equal(await p.evaluate(() => snap.me.bag.radish), 2);
  assert.match(await p.locator('#picked-count').innerText(), /1\/4 harvested/i);
  assert.equal(await p.locator('[data-stamp=radish]').getAttribute('data-count'), '1');
  if (app) {
    await tap('button[data-bed="1"]');
    await intent('harvest');
    assert.equal(await p.evaluate(() => snap.me.xp.farming), 30);
    await tap('[data-seed=tomato]');
    await intent('sow');
    await tap('#close');
    await tap('#wardrobe');
    await tap('[data-choice=bloom]');
    await tap('#wear');
    await wait(() => snap.me.look?.hat === 'bloom');
    await tap('#satchel');
    await tap('#market-link');
    await tap('[data-stock=pickle]');
    await tap('#track-order');
    await move('x', 0);
    await move('z', -14.4);
    await move('x', -1.12);
    await action('common');
    assert.equal(await p.locator('[data-recipe=pickle]').getAttribute('aria-pressed'), 'true');
    await tap('#make');
    await wait(() => snap.me.bag.pickle === 1);
    await move('x', 0);
    await move('z', -2.4);
    await move('x', -0.73);
    await action('nell');
    await tap('[data-stock=pickle]');
    await tap('#trade');
    await wait(() => snap.me.ledger?.copper === 10);
    await tap('#close');
  } else await tap('#close');
  await p.reload();
  await ready();
  assert.equal(await p.evaluate(() => snap.protocol), 10);
  assert.equal(await p.evaluate(() => snap.me.bag.radish), 2);
  assert.equal(await p.evaluate(() => snap.me.farm.picked.radish), app ? 2 : 1);
  if (app)
    assert.deepEqual(
      await p.evaluate(() => [
        snap.me.xp.cooking,
        snap.me.look.hat,
        snap.me.ledger.copper,
        snap.me.farm.beds[1].seed,
      ]),
      [12, 'bloom', 10, 'tomato'],
    );
  assert.deepEqual(errors, []);
  console.log(
    app ? 'Private' : 'Public shelf',
    mobile ? 'touch + rotations' : 'desktop',
    'guide → sow → water → reload → ripe 3D beds → harvest → reload',
    app ? '→ regrowing vine, worn bonnet, cooking and 10 copper' : '→ personal beds only',
  );
} catch (e) {
  console.error(
    errors.slice(-4),
    await p
      .evaluate(() => [document.body.innerText.slice(-520), window.snap?.me.pos, window.refusal])
      .catch(() => null),
  );
  await shot('issue').catch(() => {});
  throw e;
} finally {
  friend?.ws.close();
  await browser.close();
  await app?.close();
}
