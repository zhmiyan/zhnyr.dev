import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
assert.match(await readFile('index.html', 'utf8'), /id="postcard"/, 'missing postcard control');
assert.match(await readFile('index.html', 'utf8'), /id="home-page"/, 'missing cottage desk');
// Continue the tested approach to Alder; the public journey never acquires land.
export async function cottageRoute({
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
}) {
  const data = () => p.locator('#model-yard').evaluate((el) => el.toDataURL());
  if (app) await confirm(1);
  await tap('#home-page');
  await paint();
  await fit();
  const shell = await data();
  await tap('#cutaway');
  await paint();
  assert.notEqual(await data(), shell);
  await shot('inside-plan');
  await tap('#cutaway');
  await paint();
  if (!app) {
    assert.ok(!(await p.locator('#commit-piece').isVisible()));
    await tap('#close');
    await p.reload();
    await ready();
    assert.equal(await p.evaluate(() => snap.protocol), 10);
    assert.ok(!(await p.evaluate(() => Object.values(snap.plots).some((l) => l.mine))));
    console.log(
      'Public shelf, v0.11.0, street, cottage exterior and cutaway, protocol 10 reload without acquiring land.',
    );
    return;
  }
  await tap('[data-roof=plum]');
  await paint();
  assert.notEqual(await data(), shell);
  assert.ok(await p.evaluate(() => !snap.plots.alder.cottage));
  await shot('cottage-plan');
  await confirm(2);
  assert.equal(await p.evaluate(() => snap.me.ledger.copper), 3);
  const card = join(process.env.QA_OUTPUT || 'qa-output', 'alder.png');
  const [download] = await Promise.all([p.waitForEvent('download'), tap('#postcard')]);
  assert.equal(download.suggestedFilename(), 'Farlands-alder.png');
  await download.saveAs(card);
  const bytes = await readFile(card);
  assert.ok(bytes.length > 10000);
  assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1160, 1080]);
  assert.ok(await p.evaluate(() => snap.me.xp.construction === 30));
  await tap('#door-bedroom');
  await wait(() => snap.plots.alder.cottage.bedroom);
  await tap('#door-front');
  await wait(() => !snap.plots.alder.cottage.front && !snap.plots.alder.cottage.bedroom);
  assert.ok(await p.locator('#door-bedroom').isDisabled());
  await tap('#door-front');
  await wait(() => snap.plots.alder.cottage.front);
  await paint();
  if (mobile)
    for (const [width, height] of [
      [844, 390],
      [320, 568],
      [768, 1024],
      [1024, 768],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await tap('#cutaway');
      await paint();
      await fit();
      if (width === 844) {
        await shot('wide');
        await tap('#to-keys');
        assert.ok(await p.locator('#lower-house').isVisible());
      }
    }
  await tap('#close');
  await p.reload();
  await ready();
  await wait(() => snap.plots.alder.cottage?.roof === 'plum');
  await move('z', 2.75);
  await daylight(17);
  if (!mobile) {
    await move('x', 13.65);
    await p.mouse.wheel(0, 320);
    await p.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
  }
  await shot('cottage');
  if (!mobile) {
    await p.mouse.wheel(0, -320);
    await move('x', 12);
  }
  await move('z', -1.3);
  await wait(() => document.querySelector('#field').dataset.room === 'front');
  await shot('hall');
  await move('z', -4.12);
  await wait(() => document.querySelector('#field').dataset.room === 'bedroom');
  if ((await p.locator('#pick').getAttribute('data-target')) === 'alder') await tap('#switch');
  await action('work:alder:5:quilt');
  await wait(() => snap.activity?.action === 'sleep');
  await shot('night');
  await wait(() => !snap.activity && snap.me.stats.sleep > 99 && snap.me.stats.hp > 99);
  await move('z', 1.25);
  await action('alder');
  await tap('#home-page');
  await tap('#lower-house');
  await tap('#confirm-lower');
  await wait(() => !snap.plots.alder.cottage && snap.me.kit.cottage === 1);
  await confirm(7);
  assert.deepEqual(
    await p.evaluate(() => [snap.me.xp.construction, snap.me.ledger.copper]),
    [30, 3],
  );
  console.log(
    mobile ? 'phone and rotations' : 'desktop',
    'cottage preview, roof, front and bedroom locks, reload, walk-in, private bed, full rest, pack and rebuild at no cost',
  );
}
