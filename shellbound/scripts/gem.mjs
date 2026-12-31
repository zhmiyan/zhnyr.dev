import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const wait = (p, s) => p.waitForSelector(s, { timeout: 32000 }),
  tap = (p, s) => p.locator(s).first().tap(),
  lens = '[data-lens=mine]',
  done = '#gem-clear',
  studio = '[data-lens=studio]';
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
async function check(p, test) {
  await test(p);
  const bad = await p.evaluate(() =>
    [...document.querySelectorAll('dialog[open] button:enabled')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.width && !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        );
      })
      .map((b) => b.id || b.textContent),
  );
  assert.deepEqual(bad, []);
}
async function sizes(p, ctx) {
  for (const [width, height] of layouts) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(130);
    try {
      await check(p, ctx.fieldFit);
    } catch (e) {
      console.log('Layout:', width, height);
      throw e;
    }
  }
}

async function enter(p, key = 'fern', duo = false) {
  await tap(p, `[data-chamber=${key}][data-team=${duo ? 'yes' : 'no'}]`);
  if (!duo) {
    await wait(p, lens);
    if (!process.env.FLAT) await wait(p, `canvas[data-shaft=${key}]`);
  }
}
async function choose(p, slot) {
  await tap(p, `button[data-chip="${slot}"]`);
  await wait(p, '[data-act=chip]:enabled');
  await tap(p, '[data-act=chip]');
}
async function hintWin(p) {
  await p.evaluate(() => {
    for (let i = 0; i < 15; i++) {
      if (document.querySelector('#gem-clear')) return;
      const hint = document.querySelector('#gem-hint:enabled');
      if (!hint) throw Error('No hint');
      hint.click();
      const confirm = document.querySelector('[data-act=chip]:enabled');
      if (!confirm || !confirm.offsetWidth) throw Error('No playable suggestion');
      confirm.click();
    }
    throw Error('No landing');
  });
}
async function create(p, ready) {
  await tap(p, '#online');
  await p.getByText('Create caravan').tap();
  await wait(p, '#crew');
  await ready(p);
}
async function pair(a, { open, ready, close, shot, fieldFit }) {
  await create(a, ready);
  await tap(a, '#crew');
  const code = (await a.locator('#pages .note').first().innerText()).split(' ')[1];
  assert.match(code, /^[a-f0-9]{8}$/);
  await close(a);
  const b = await open(390, 844, true);
  await tap(b, '#online');
  await b.locator('.rooms .row').filter({ hasText: code }).getByText('Join').tap();
  await ready(b);
  await tap(b, '#crew');
  await tap(b, '[data-act=bridge]');
  await wait(b, '[data-act=cross]');
  await close(b);

  await tap(b, '#gems');
  await enter(b, 'fern', true);
  await wait(a, '#gems.ping');
  await tap(a, '#gems');
  await tap(a, '[data-act=joinMine]');
  await wait(b, lens);
  await choose(b, 7);
  await wait(a, `${lens}[data-partner="7"]`);
  await tap(b, '[data-act=unpick]');
  await wait(a, `${lens}[data-partner="-"]`);
  await choose(b, 7);
  await wait(a, `${lens}[data-partner="7"]`);
  await check(b, fieldFit);
  await shot(b, 'locked');
  await choose(a, 10);
  for (const p of [a, b]) {
    await wait(p, `${done}[data-moves="2"][data-opal="1"][data-pearl="1"]`);
    await tap(p, '[data-act=leaveMine]');
    await wait(p, '[data-chamber=dew]');
  }
  await enter(a, 'dew', true);
  await tap(b, '[data-act=joinMine]');
  await wait(a, lens);
  await choose(b, 25);
  await wait(a, `${lens}[data-partner="25"]`);
  await choose(a, 25);
  await wait(b, `${lens}[data-moves="1"]`);
  await choose(a, 13);
  await wait(b, `${lens}[data-partner="13"]`);
  await a.reload();
  await wait(b, `${lens}[data-moves="1"][data-pair=no][data-partner="-"]`);
  await choose(b, 13);
  await wait(b, `${lens}[data-moves="2"]`);
  await choose(b, 15);
  await wait(b, `${done}[data-opal="1"]`);
  await b.reload();
  for (const p of [a, b]) {
    await create(p, ready);
    await tap(p, '#gems');
    await wait(p, `[data-wins="${p === a ? 1 : 2}"]`);
    await p.close();
  }
  console.log(
    'Two picks in one fall, same seam counted once, withdrawal, both awards, host exit discards unspent pick; both journals restored.',
  );
}
async function picture(p, out) {
  const [d] = await Promise.all([p.waitForEvent('download'), tap(p, '#gem-photo')]);
  assert.match(d.suggestedFilename(), /^shellbound-gemfall-.*\.png$/);
  await d.saveAs(`${out}/brooch.png`);
  const data = readFileSync(`${out}/brooch.png`);
  assert.equal(data.readUInt32BE(16), 1250);
  assert.equal(data.readUInt32BE(20), 950);
  assert.ok(data.length > 25000);
}
export async function gemCheck(ctx, mode) {
  const { open, ready, fit, shot, close, fieldFit, out } = ctx,
    duo = mode === 'gem-pair',
    tour = mode === 'gem-tour',
    all = mode === 'gem-fit',
    flat = !!process.env.FLAT;
  const p = await open(duo ? 984 : 390, duo ? 630 : 844, true);
  if (duo) return pair(p, ctx);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  await shot(p, 'cover');
  await tap(p, '#solo');
  await ready(p);
  await fit(p);
  if (all)
    for (const [width, height] of layouts) {
      await p.setViewportSize({ width, height });
      await fit(p);
      const blocked = await p.evaluate(() =>
        [...document.querySelectorAll('#hud button')]
          .filter((x) => {
            const r = x.getBoundingClientRect();
            return (
              r.width &&
              !x.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            );
          })
          .map((x) => x.id),
      );
      assert.deepEqual(blocked, [], `HUD ${width}x${height}: ${blocked}`);
      await p.tap('#gems');
      await wait(p, '[data-chamber=fern]');
      await close(p);
    }
  await p.setViewportSize({ width: 390, height: 844 });
  await tap(p, '#gems');
  await shot(p, 'entrance');
  await enter(p);
  await check(p, fieldFit);
  await shot(p, 'mine');
  assert.match(await p.locator('.gm-title').innerText(), /bottom/i);
  if (all) await sizes(p, ctx);
  await tap(p, '[data-chip="7"]');
  await wait(p, '[data-act=chip]:enabled');
  assert.equal(await p.locator('[data-clears=yes]').count(), 7);
  await tap(p, '#gem-cancel');
  await wait(p, '[data-act=chip]:disabled');
  await choose(p, 7);
  await wait(p, `${lens}[data-left="1"]`);
  await p.keyboard.press('z');
  await wait(p, `${lens}[data-moves="0"]`);
  await p.keyboard.press('h');
  await wait(p, '[data-act=chip]:enabled');
  await tap(p, '[data-act=chip]');
  await tap(p, '[data-act=resetGem]');
  await wait(p, `${lens}[data-moves="0"]`);
  await p.setViewportSize({ width: 986, height: 673 });
  await check(p, fieldFit);
  await tap(p, '[data-chip="7"]');
  await shot(p, 'preview');
  await tap(p, '[data-chip="7"]');
  await wait(p, `${lens}[data-left="1"]`);
  await choose(p, 10);
  await wait(p, `${done}[data-opal="1"]`);
  await shot(p, 'saved');
  await tap(p, '[data-act=leaveMine]');
  if (tour) {
    const keys = await p
      .locator('[data-chamber][data-team=no]')
      .evaluateAll((a) => a.map((n) => n.dataset.chamber));
    assert.equal(new Set(keys).size, 12);
    for (const key of keys.slice(1)) {
      await enter(p, key);
      await hintWin(p);
      await wait(p, `${done}[data-opal="1"]`);
      await tap(p, '[data-act=leaveMine]');
      console.log('Par', key);
    }
    await wait(p, '[data-wins="12"][data-stars="12"]');
  }
  await tap(p, '#gem-studio');
  await wait(p, studio);
  if (!flat) await wait(p, 'canvas[data-glass=mint]');
  if (all) await sizes(p, ctx);
  if (tour) {
    await p.selectOption('#gm-moth', 'iris');
    await tap(p, '[data-act=glimmer][data-id=iris]');
    await p.selectOption('#stone-0', 'rose');
    await p.selectOption('#stone-1', 'ice');
    await p.selectOption('#stone-2', 'pearl');
  }
  const jewels = tour ? 'rose-ice-pearl' : 'mint-mint-mint';
  await tap(p, '#gm-wear');
  await wait(p, `${studio}[data-worn="${jewels}"]`);
  await check(p, fieldFit);
  await shot(p, 'studio');
  if (!flat) await picture(p, out);
  await close(p);
  if (!flat) await wait(p, `canvas[data-moth=${tour ? 'iris' : 'mint'}]`);
  await shot(p, 'village');
  await tap(p, '#cottage');
  await wait(p, `[data-lens=nook][data-glow=${tour ? 'iris' : 'mint'}]`);
  await shot(p, 'room');
  await close(p);
  await p.reload();
  await tap(p, '#solo');
  await ready(p);
  await tap(p, '#gems');
  await wait(p, `[data-wins="${tour ? 12 : 1}"]`);
  await tap(p, '#gem-studio');
  await wait(p, `${studio}[data-worn="${jewels}"]`);
  if (tour) {
    await close(p);
    await tap(p, '#dock [data-panel=shop]');
    await tap(p, '#pages [data-panel=dyes]');
    for (const id of ['geode', 'opaline']) {
      await tap(p, `[data-act=dye][data-id=${id}]`);
      await wait(p, `[data-act=dye][data-id=${id}]:disabled`);
    }
  }
  assert.equal(sockets, 0);
  await p.close();
  console.log(
    'Solo: preview, undo, hint, restart, landing, moth, stones, cottage and restore passed.',
  );
}
