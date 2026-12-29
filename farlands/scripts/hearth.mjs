import assert from 'node:assert/strict';
import { trip } from './trip.mjs';
const { app, browser, p, shot, move, wait, tap, ready, action, daylight, errors, base, mobile } =
  await trip();
async function kitchenFits() {
  // A locator can automatically scroll a clipped control into view. Check first.
  const faults = await p.evaluate(() => {
    const box = document.querySelector('#bag').getBoundingClientRect();
    return [...document.querySelectorAll('#close, .quantity button')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return (
          r.height < 43.99 ||
          r.width < 43.99 ||
          !el.contains(at) ||
          r.bottom > box.bottom + 1 ||
          r.top < box.top - 1 ||
          r.left < box.left - 1 ||
          r.right > box.right + 1
        );
      })
      .map((el) => el.id || el.textContent);
  });
  assert.deepEqual(faults, [], 'Keep cooking and close controls on screen');
}
async function route() {
  await p.goto(base);
  await ready();
  assert.equal(await p.locator('.vital').count(), 5, 'five vitals expected');
  await shot('arrival');
  await tap('#places');
  await p.fill('#finder', 'Village fire');
  await tap('[data-result="common"]');
  await tap('#track-spot');
  await action('brook');
  await wait(() => snap.me.bag.sunberry === 1);
  await move('z', -2);
  await action('bend');
  await wait(() => snap.me.bag.dewplum === 1);
  if (process.env.BATCH) {
    await move('z', -4);
    await move('x', 5);
    await action('brook-east');
    await wait(() => snap.me.bag.sunberry === 2);
    await move('x', 0);
  }
  await move('z', -9.5);
  await action('gate');
  await wait(() => snap.me.bag.bellpear === 1);
  await daylight(18);
  await shot('village');
  await move('z', -13.9);
  await move('x', -0.84);
  // The tracked fire takes priority in reach. Explicitly switch to the berry beside it.
  await wait(
    () =>
      document.querySelector('#pick').dataset.target === 'common' &&
      !document.querySelector('#switch').hidden,
  );
  if (mobile) await tap('#switch');
  else await p.keyboard.press('q');
  await action('lane');
  await wait(() => snap.me.bag.dewplum === 2);
  await move('x', -0.94);
  await action('common');
  await kitchenFits();
  await shot('recipes');
  if (process.env.BATCH) {
    await tap('[data-recipe=roast]');
    await tap('[aria-label="One more"]');
    assert.match(await p.locator('#make').textContent(), /× 2/);
    await tap('#make');
    await wait(() => snap.activity?.count === 2);
    // A GPU screenshot can outlast a whole short recipe. Stop it before doing any file I/O.
    await action('cancel');
    await wait(() => !snap.activity);
    assert.equal(await p.evaluate(() => snap.me.bag.sunberry), 2);
    assert.equal(await p.evaluate(() => snap.me.xp.cooking || 0), 0);
    console.log('Two-serving button and interruption verified');
    await action('common');
  }
  await tap('[data-recipe=tea]');
  await tap('#make');
  await wait(() => snap.activity?.action === 'cook');
  await wait(() => snap.me.bag.tea === 1 && !snap.activity);
  assert.equal(await p.evaluate(() => snap.me.xp.cooking), 15);
  await tap('#satchel');
  await tap('[data-eat=tea]');
  await wait(() => !snap.me.bag.tea && snap.me.stats.thirst > 85);
  await tap('#close');
  await daylight(0);
  await action('common');
  await tap('[data-do=rest]');
  await wait(() => snap.activity?.action === 'rest');
  await shot('rest');
  await wait(() => !snap.activity && snap.me.stats.sleep > 60);
  await move('x', 0);
  await move('z', -18.5);
  await action('pump');
  await wait(() => snap.me.stats.thirst > 98);
  await move('z', -16.22);
  await move('x', -7);
  await move('z', -19.65);
  await action('mara');
  await p.locator('[data-to=sleep]').waitFor();
  await shot('keeper');
  await tap('[data-to=sleep]');
  await tap('[data-to="@iris"]');
  await move('z', -21.18);
  await move('x', -5.25);
  await action('iris');
  await wait(() => snap.activity?.action === 'sleep');
  await shot('bed');
  await wait(() => !snap.activity && snap.me.stats.sleep > 98 && snap.me.stats.hp === 100);
  await daylight(12);
  await move('x', -7);
  await move('z', -10.2);
  await move('x', 9);
  await move('z', -14.5);
  await action('oven');
  assert.equal(await p.locator('[data-recipe=tart]').getAttribute('data-locked'), 'true');
  await tap('[data-recipe=stew]');
  await tap('#make');
  await wait(() => snap.me.bag.stew === 1);
  await wait(() => snap.me.xp.cooking === 30);
  await action('oven');
  assert.equal(await p.locator('[data-recipe=tart]').getAttribute('data-locked'), 'false');
  await kitchenFits();
  if (mobile) {
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [844, 390],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await kitchenFits();
    }
  }
  await shot('stove');
  await tap('#close');
  await p.reload();
  await ready();
  assert.ok(
    await p.evaluate(
      () => snap.me.bag.stew === 1 && snap.me.xp.cooking === 30 && snap.me.stats.sleep > 90,
    ),
  );
  console.log(
    'hearth route',
    await p.evaluate(() => [
      snap.me.xp,
      snap.me.bag,
      document.querySelector('#clock').textContent,
      snap.me.stats,
    ]),
  );
  if (mobile) {
    await p.setViewportSize({ width: 844, height: 390 });
    await tap('#places');
    await shot('routes-wide');
    await tap('#close');
  }
  assert.deepEqual(errors, []);
}
try {
  await route();
} catch (e) {
  console.error(
    await p
      .evaluate(() => [
        document.body.innerText,
        window.snap?.me,
        window.snap?.report,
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
