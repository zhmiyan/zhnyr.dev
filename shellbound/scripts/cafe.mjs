import assert from 'node:assert/strict';
const wait = (p, s) => p.waitForSelector(s),
  lens = '[data-lens=cafe]';
const part = (k) => `[data-pick=${k}]`;
async function pick(p, k) {
  await p.tap(part(k));
  await wait(p, `${part(k)}[aria-pressed=true]`);
}
async function garden(p, n, close) {
  await p.tap('#dock [data-panel=garden]');
  await p.tap(`[data-act=harvest][data-slot="${n}"]`);
  await wait(p, `[data-bed="${n}"]:not([data-act])`);
  await close(p);
}
async function start(p) {
  await p.tap('#online');
  await p.getByText('Create caravan').tap();
  await wait(p, '#crew');
}
async function book(p) {
  await p.tap('#cafe');
  await wait(p, '#tea-menu');
}
async function order(p, k) {
  await p.selectOption('#tea-menu', k);
  await p.tap('#tea-start');
  await wait(p, `${lens}[data-ticket=${k}]`);
}
async function serve(p) {
  await p.tap('[data-act=tastePlate]');
  await p.tap('[data-act=servePlate]');
  await wait(p, '[data-receipt]');
}
async function fitCounter(p, check) {
  await check(p);
  const blocked = await p.evaluate(() =>
    [...document.querySelectorAll('dialog[open] button:enabled')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.width && !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        );
      })
      .map((b) => b.textContent),
  );
  assert.deepEqual(blocked, []);
  const r = await p.locator(lens).boundingBox();
  assert.ok(r.width > 190 && r.height >= 123, JSON.stringify(r));
}
async function team(a, { open, ready, close, shot, fieldFit }) {
  await start(a);
  await ready(a);
  await a.tap('#crew');
  const id = (await a.locator('#pages .note').first().innerText()).split(' ')[1];
  assert.match(id, /^[a-f0-9]{8}$/);
  await close(a);
  const b = await open(390, 844, true);
  await b.tap('#online');
  await b.locator('.rooms .row').filter({ hasText: id }).getByText('Join').tap();
  await ready(b);
  await b.tap('#crew');
  await b.tap('[data-act=bridge]');
  await wait(b, '[data-act=cross]');
  await close(b);
  await garden(b, 1, close);
  await book(b);
  await b.tap('#tea-invite');
  await wait(a, '#cafe.ping');
  await a.tap('#cafe');
  await a.tap('[data-act=helpCafe]');
  await wait(b, lens);
  assert.equal(await b.innerText('#message'), '', 'an accepted invite must clear the old banner');
  await pick(a, 'stack');
  await wait(b, part('stack') + '[aria-pressed=true]');
  await pick(b, 'gold');
  await wait(a, part('gold') + '[aria-pressed=true]');
  await pick(a, 'star');
  await a.tap('[data-act=tastePlate]');
  await wait(b, '[data-act=servePlate]');
  assert.ok(await a.isDisabled('[data-act=servePlate]'));
  await fitCounter(b, fieldFit);
  await shot(b, 'shared');
  await b.tap('[data-act=servePlate]');
  for (const p of [a, b]) {
    await wait(p, '[data-receipt=dawn]');
    assert.match(await p.innerText('.tea-pay'), /pearl/i);
    await p.tap('#tea-next');
  }
  await a.selectOption('#tea-menu', 'posy');
  await a.tap('#tea-invite');
  await b.tap('[data-act=helpCafe]');
  await wait(a, lens);
  await pick(a, 'tart');
  await wait(b, part('tart') + '[aria-pressed=true]');
  await a.reload();
  await wait(b, `${lens}[data-team=no]`);
  await pick(b, 'pink');
  await pick(b, 'bloom');
  await serve(b);
  await b.reload();
  for (const [p, count] of [
    [a, 1],
    [b, 2],
  ]) {
    await start(p);
    await book(p);
    await wait(p, `[data-signed="${count}"]`);
    await p.close();
  }
  console.log(
    'Two profiles: mirrored layers, only inviter paid, both tipped; host departed, private plate finished and both books restored.',
  );
}
export async function cafeCheck(ctx, mode) {
  const { open, ready, shot, close, fit, fieldFit } = ctx,
    duo = mode === 'cafe-pair',
    flat = !!process.env.FLAT;
  const p = await open(duo ? 948 : 390, duo ? 630 : 844, true);
  p.setDefaultTimeout(21500);
  if (duo) return team(p, ctx);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  await shot(p, 'title');
  await p.tap('#solo');
  await ready(p);
  await fit(p);
  await book(p);
  assert.equal(await p.locator('#tea-menu option').count(), 18);
  await shot(p, 'menu');
  await order(p, 'dawn');
  await pick(p, 'stack');
  await pick(p, 'pink');
  await pick(p, 'star');
  await p.tap('[data-act=tastePlate]');
  await wait(p, '[data-mark=miss]');
  assert.equal(await p.locator('[data-mark=hit]').count(), 2);
  await pick(p, 'gold');
  await p.tap('[data-act=tastePlate]');
  await wait(p, '[data-act=harvest][data-slot="1"]');
  await p.tap('[data-act=harvest][data-slot="1"]');
  assert.ok(
    await p.evaluate(() => {
      const ticket = document.querySelector('.tea-ticket').getBoundingClientRect();
      const toast = document.querySelector('#message').getBoundingClientRect();
      return (
        !toast.width ||
        toast.bottom <= ticket.top ||
        toast.top >= ticket.bottom ||
        toast.left >= ticket.right ||
        toast.right <= ticket.left
      );
    }),
    'the carrot receipt must not cover the request',
  );
  await wait(p, '[data-act=servePlate]:enabled');
  if (!flat) await wait(p, 'canvas[data-dish="dawn:stack:gold:star"]');
  await fitCounter(p, fieldFit);
  await shot(p, 'pancakes');
  if (flat)
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [390, 844],
      [820, 1080],
      [568, 320],
      [667, 375],
      [844, 390],
      [960, 624],
      [1180, 780],
    ]) {
      await p.setViewportSize({ width, height });
      await fitCounter(p, fieldFit);
    }
  await p.setViewportSize({ width: 844, height: 390 });
  await fitCounter(p, fieldFit);
  await p.tap('[data-act=servePlate]');
  await wait(p, '[data-receipt=dawn]');
  await fitCounter(p, fieldFit);
  assert.match(await p.innerText('.tea-pay'), /pearl/);
  await p.tap('#tea-next');
  await p.setViewportSize({ width: 960, height: 624 });
  await order(p, 'posy');
  for (const k of ['tart', 'pink', 'bloom']) await pick(p, k);
  if (!flat) await wait(p, 'canvas[data-dish="posy:tart:pink:bloom"]');
  await shot(p, 'tart');
  await serve(p);
  await wait(p, '[data-receipt=posy]');
  await close(p);
  await garden(p, 0, close);
  await p.tap('#cafe');
  await p.tap('#tea-next');
  await order(p, 'pond');
  for (const k of ['scoop', 'pink', 'star']) await pick(p, k);
  await serve(p);
  await wait(p, '[data-receipt=pond]');
  assert.match(await p.innerText('.tea-pay'), /toque/);
  await p.tap('dialog [data-panel=guestbook]');
  await p.tap('[data-act=wear][data-id=chef]');
  await wait(p, '[data-act=wear][data-id=chef]:disabled');
  await p.tap('[data-act=awning][data-id=jade]');
  await wait(p, '[data-act=awning][data-id=jade]:disabled');
  await close(p);
  await p.reload();
  await p.tap('#solo');
  await ready(p);
  await shot(p, 'toque');
  await book(p);
  await wait(p, '[data-signed="3"]');
  await p.tap('dialog [data-panel=guestbook]');
  await wait(p, '[data-act=wear][data-id=chef]:disabled');
  await wait(p, '[data-act=awning][data-id=jade]:disabled');
  await shot(p, 'guestbook');
  await close(p);
  await book(p);
  await order(p, 'dawn');
  await p.keyboard.press('1');
  await p.keyboard.press('1');
  await p.keyboard.press('1');
  await serve(p);
  assert.match(await p.innerText('.tea-pay'), /biscuit/);
  assert.equal(sockets, 0);
  await p.close();
  console.log(
    'Three tickets, tasting correction, real carrots and potato, hat, awning, reload and no-cost first-try upgrade.',
  );
}
