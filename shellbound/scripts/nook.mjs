import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const wait = (p, s) => p.waitForSelector(s, { timeout: 21000 }),
  tap = (p, s) => p.locator(s).first().tap(),
  lens = '[data-lens=nook]';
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
async function visible(p, check) {
  await check(p);
  const blocked = await p.evaluate(() =>
    [...document.querySelectorAll('dialog[open] button:enabled,dialog[open] select')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.width && !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        );
      })
      .map((b) => b.id || b.textContent),
  );
  assert.deepEqual(blocked, []);
}
async function enter(p, flat = !!process.env.FLAT) {
  await tap(p, '#cottage');
  await wait(p, lens);
  if (!flat) await wait(p, 'canvas[data-nook]');
}
async function gallery(p, ctx, name) {
  const [download] = await Promise.all([
    p.waitForEvent('download', { timeout: 28000 }),
    tap(p, '#nk-photo'),
  ]);
  assert.match(download.suggestedFilename(), /^shellbound-.*\.png$/);
  const file = `${ctx.out}/${name}.png`;
  await download.saveAs(file);
  const data = readFileSync(file);
  assert.equal(data.toString('ascii', 1, 4), 'PNG');
  assert.equal(data.readUInt32BE(16), 1250);
  assert.equal(data.readUInt32BE(20), 950);
  assert.ok(data.length > 25000);
  return data;
}
async function fitAll(p, fieldFit) {
  for (const [width, height] of layouts) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(100);
    try {
      await visible(p, fieldFit);
    } catch (e) {
      console.log('failed at', width, height);
      throw e;
    }
  }
}
async function create(p) {
  await tap(p, '#online');
  await p.getByText('Create caravan').tap();
  await wait(p, '#crew');
}
async function pair(a, ctx) {
  const { open, ready, shot, close, fieldFit } = ctx;
  await create(a);
  await ready(a);
  await tap(a, '#crew');
  const id = (await a.locator('#pages .note').first().innerText()).split(' ')[1];
  assert.match(id, /^[a-f0-9]{8}$/);
  await close(a);
  const b = await open(390, 844, true);
  // Exercise the illustrated guest beside a WebGL host without opening a second GPU context.
  if (!process.env.FLAT) {
    await b.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.startsWith('webgl') ? null : get.call(this, type, ...args);
      };
    });
    await b.reload();
  }
  await tap(b, '#online');
  await b.locator('.rooms .row').filter({ hasText: id }).getByText('Join').tap();
  await wait(b, '#world.paper');
  await tap(b, '#dock [data-panel=garden]');
  await tap(b, '[data-act=harvest][data-slot="1"]');
  await wait(b, '[data-bed="1"]:not([data-act])');
  await close(b);
  await tap(b, '#crew');
  await tap(b, '[data-act=bridge]');
  await wait(b, '[data-act=cross]');
  await close(b);
  await enter(a);
  await enter(b, true);
  await tap(b, '#nk-cross');
  await wait(b, `${lens}[data-guest=yes]`);
  await wait(a, `${lens}[data-pose="sit:sit"]`);
  assert.equal(await b.locator('#nk-arrange').count(), 0);
  await tap(b, '[data-pose-pick=wave]');
  await wait(a, `${lens}[data-pose="sit:wave"]`);
  await tap(a, '[data-pose-pick=cocoa]');
  await wait(b, `${lens}[data-pose="cocoa:wave"]`);
  await tap(a, '[data-act=lamplight]');
  await wait(b, `${lens}[data-night=no]`);
  await tap(b, '[data-act=mantel][data-id=bunny]');
  await wait(a, `${lens}[data-toys="1"]`);
  await wait(b, '[data-act=mantel][data-id=bunny]:disabled');
  await visible(b, fieldFit);
  await shot(b, 'sleepover');
  assert.equal(
    await b.locator('.nk-lens [data-spot]').count(),
    0,
    'no floor targets over a resting portrait',
  );
  assert.match(await b.locator('.nk-caption').innerText(), /Cocoa.*Wave/);
  assert.ok(await b.locator('[data-keepsake=bunny]').isVisible());
  if (!process.env.FLAT) {
    await a.bringToFront();
    await visible(a, fieldFit);
    await shot(a, 'together');
    await gallery(a, ctx, 'day-for-two');
    await tap(a, '[data-act=lamplight]');
    await wait(b, `${lens}[data-night=yes]`);
    await gallery(a, ctx, 'night-for-two');
    await tap(a, '[data-act=lamplight]');
    await wait(b, `${lens}[data-night=no]`);
  }

  await b.reload();
  await wait(a, `${lens}[data-pose="cocoa:-"]`);
  await a.reload();
  await create(a);
  await enter(a);
  await wait(a, `${lens}[data-toys="1"][data-night=no]`);
  await create(b);
  await tap(b, '[aria-label="Field journal"]');
  for (const name of ['Carrot', 'Pearl'])
    assert.equal(
      await b.locator('.bag .line').filter({ hasText: name }).locator('b').first().textContent(),
      '1',
    );
  await a.close();
  await b.close();
  console.log(
    'Two independent homes: crossed, poses mirrored, lamp synced, gift and both inventories restored, guest left.',
  );
}
export async function nookCheck(ctx, mode) {
  const { open, ready, fit, fieldFit, close, shot } = ctx,
    flat = !!process.env.FLAT,
    duo = mode === 'nook-pair',
    checkFit = mode === 'nook-fit';
  const p = await open(duo ? 930 : 390, duo ? 622 : 844, true);
  p.setDefaultTimeout(24000);
  if (duo) return pair(p, ctx);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  await shot(p, 'title');
  await tap(p, '#solo');
  await ready(p);
  await fit(p);
  if (checkFit)
    for (const [width, height] of layouts) {
      await p.setViewportSize({ width, height });
      await fit(p);
      await p.tap('#cottage');
      await wait(p, lens);
      await visible(p, fieldFit);
      await close(p);
    }
  await enter(p);
  await visible(p, fieldFit);
  await shot(p, 'inside');
  const snap = flat ? null : await gallery(p, ctx, 'portrait');
  await p.keyboard.press('a');
  await wait(p, '#nk-item');
  if (checkFit) await fitAll(p, fieldFit);
  await p.selectOption('#nk-item', 'lamp');
  await tap(p, '[data-spot="5"]');
  await wait(p, `${lens}[data-preview=yes]`);
  await tap(p, '#nk-cancel');
  await wait(p, '[data-spot="5"][data-piece=plush]');
  await p.locator('#close').focus();
  await p.keyboard.press('6');
  await tap(p, '[data-act=furnish]');
  await wait(p, '[data-spot="5"][data-piece=lamp]');
  await tap(p, '#nk-done');
  await tap(p, '#nk-stories');
  await tap(p, '[data-act=remember][data-id=read]');
  await wait(p, '[data-memory=read]');
  await shot(p, 'memory');
  await tap(p, '#nk-back');
  await tap(p, '#nk-style');
  await tap(p, '[data-act=wallpaper][data-id=milk]');
  await wait(p, `${lens}[data-theme=milk]`);
  await tap(p, '#nk-done');
  await tap(p, '[data-pose-pick=cocoa]');
  await p.setViewportSize({ width: 844, height: 390 });
  await visible(p, fieldFit);
  await tap(p, '[data-act=lamplight]');
  await wait(p, `${lens}[data-night=no]`);
  await shot(p, 'morning');
  if (!flat) {
    const after = await gallery(p, ctx, 'berry');
    assert.ok(!snap.equals(after), 'an edited room changes the souvenir');
  }
  await close(p);
  await tap(p, '#dock [data-panel=trail]');
  await tap(p, '[data-act=gather]');
  await close(p);
  await enter(p);
  await tap(p, '#nk-make');
  await tap(p, '[data-act=makeInside][data-id=tea]');
  await wait(p, '[data-choose=tea]');
  await tap(p, '[data-choose=tea]');
  await tap(p, '[data-spot="4"]');
  await tap(p, '[data-act=furnish]');
  await wait(p, '[data-spot="4"][data-piece=tea]');
  await close(p);
  await tap(p, '#dock [data-panel=garden]');
  await tap(p, '[data-act=harvest][data-slot="0"]');
  await close(p);
  await tap(p, '#dock [data-panel=map]');
  await tap(p, '[data-act=travel][data-id=lake]');
  await p.locator('#place').getByText('Ripplemere').waitFor();
  await p.setViewportSize({ width: 996, height: 702 });
  await p.reload();
  await tap(p, '#solo');
  await ready(p);
  await enter(p);
  await wait(p, `${lens}[data-theme=milk][data-night=no][data-place=lake]`);
  await shot(p, 'lake');
  assert.match(await p.locator('.nk-tip').innerText(), /1 memory$/);
  await tap(p, '#nk-arrange');
  await wait(p, '[data-spot="4"][data-piece=tea]');
  await wait(p, '[data-spot="5"][data-piece=lamp]');
  await tap(p, '#nk-done');
  await tap(p, '#nk-stories');
  await wait(p, '[data-memory=read]');
  assert.equal(sockets, 0);
  await p.close();
  console.log(
    'Solo layout: cancel, swap, first story, wallpaper, tea table with 2 wood, Ripplemere and reload.',
    flat ? 'Illustrated' : 'Two different 1250×950 PNG downloads.',
  );
}
