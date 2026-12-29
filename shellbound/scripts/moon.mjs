import assert from 'node:assert/strict';
const wait = (p, s) => p.waitForSelector(s),
  lens = '[data-lens=drift]',
  step = (n) => `${lens}[data-count="${n}"]`;
async function swipe(p, dy, cancel = false) {
  const session = await p.context().newCDPSession(p),
    r = await p.locator(lens).boundingBox();
  const x = r.x + r.width / 2,
    y = r.y + r.height / 2;
  for (const [type, touchPoints] of [
    ['touchStart', [{ x, y }]],
    ['touchMove', [{ x, y: y + dy }]],
    [cancel ? 'touchCancel' : 'touchEnd', []],
  ])
    await session.send('Input.dispatchTouchEvent', { type, touchPoints });
  await session.detach();
}
async function targets(p) {
  const blocked = await p.evaluate(() =>
    [...document.querySelectorAll('dialog[open] button:enabled')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.width && !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        );
      })
      .map((e) => e.textContent),
  );
  assert.deepEqual(blocked, []);
}
const views = [
  [320, 568],
  [360, 640],
  [390, 844],
  [820, 1080],
  [568, 320],
  [667, 375],
  [844, 390],
  [944, 630],
  [1180, 785],
];
async function layout(p, fieldFit) {
  for (const [width, height] of views) {
    await p.setViewportSize({ width, height });
    await fieldFit(p);
    await targets(p);
    const r = await p.locator(lens).boundingBox();
    assert.ok(
      r.width >= 222 && r.height >= 222 && Math.abs(r.width - r.height) < 1,
      JSON.stringify({ width, height, r }),
    );
  }
}
async function push(p, d, count) {
  await p.tap(`[data-oar=${d}]`);
  await wait(p, step(count));
}
async function sail(p) {
  await p.tap('#md-solo');
  await wait(p, step(0));
}
async function tour(p, { shot, close }) {
  const names = await p.locator('#md-lake option').evaluateAll((opts) => opts.map((o) => o.value));
  assert.equal(names.length, 12);
  for (const id of names) {
    await p.selectOption('#md-lake', id);
    await sail(p);
    const par = Number(await p.getAttribute(lens, 'data-par'));
    assert.ok(par >= 4);
    for (let i = 0; i < par; i++) {
      await p.tap('#md-hint');
      await wait(p, '[data-oar][data-tip]');
      const hint = await p.getAttribute('[data-oar][data-tip]', 'data-oar');
      assert.ok((await p.locator('.md-tip').count()) > 0);
      if (id === 'mirror' && i === 0) await shot(p, 'portal');
      await push(p, hint, i + 1);
    }
    await wait(p, '[data-landed=par]');
    console.log(id, par, await p.innerText('.md-receipt'));
    await p.tap('#md-shore');
  }
  await p.tap('[data-panel=atlas]:visible');
  await wait(p, 'button[data-sky=whale]');
  assert.equal(await p.locator('[data-crowned=yes]').count(), 6);
  await p.tap('button[data-sky=whale]');
  await wait(p, 'button[data-sky=whale][aria-pressed=true]');
  await p.waitForSelector('#message:empty', { state: 'attached' });
  await p.locator('.md-lore summary').first().tap();
  await wait(p, '.md-lore[open] p');
  await shot(p, 'sky-atlas');
  for (const id of ['drift', 'eclipse']) await p.tap(`[data-act=dye][data-id=${id}]`);
  await close(p);
  await p.reload();
  await p.tap('#solo');
  await p.tap('#drift');
  await p.tap('dialog [data-panel=atlas]');
  await wait(p, 'button[data-sky=whale][aria-pressed=true]');
  await wait(p, '[data-act=dye][data-id=eclipse]:disabled');
  console.log('Twelve par routes, six crowns, both dyes, Pipkin and Solar eclipse restored.');
}
async function create(p) {
  await p.tap('#online');
  await p.getByText('Create caravan').tap();
  await wait(p, '#crew');
}
async function pair(a, { ready, open, close, shot, fieldFit }) {
  await create(a);
  await ready(a);
  await a.tap('#crew');
  const room = (await a.locator('#pages .note').first().innerText()).split(' ')[1];
  assert.match(room, /^[a-f0-9]{8}$/);
  await close(a);
  const b = await open(390, 844, true);
  await b.tap('#online');
  await b.locator('.rooms .row').filter({ hasText: room }).getByText('Join').tap();
  await ready(b);
  await b.tap('#crew');
  await b.tap('[data-act=bridge]');
  await wait(b, '[data-act=cross]');
  await close(b);
  for (const p of [a, b]) await p.tap('#drift');
  await b.tap('#md-invite');
  await a.tap('[data-act=boardBoat]');
  await wait(b, step(0));
  await wait(a, step(0));
  await fieldFit(b);
  await shot(b, 'two-cats');
  for (const [i, d] of [...'NESW'].entries()) {
    const [actor, peer] = i % 2 ? [a, b] : [b, a];
    await wait(peer, step(i));
    await wait(actor, step(i));
    assert.equal(await peer.locator('[data-oar]:enabled').count(), 0);
    await push(actor, d, i + 1);
    await wait(peer, step(i + 1));
  }
  for (const p of [a, b]) {
    assert.match(await p.innerText('.md-receipt'), /pearl/i);
    await p.tap('#md-shore');
  }
  await a.selectOption('#md-lake', 'plume');
  await a.tap('#md-invite');
  await b.tap('[data-act=boardBoat]');
  await wait(a, step(0));
  await push(a, 'W', 1);
  await wait(b, step(1));
  await a.reload();
  await wait(b, `${step(1)}[data-crew=solo]`);
  for (const [j, d] of [...'NESW'].entries()) await push(b, d, j + 2);
  await wait(b, '[data-landed=par]');
  await shot(b, 'home-alone');
  await b.reload();
  for (const [p, crown] of [
    [a, 'no'],
    [b, 'yes'],
  ]) {
    await create(p);
    await p.tap('#drift');
    await p.tap('dialog [data-panel=atlas]');
    await wait(p, `button[data-sky=moth][data-crowned=${crown}][aria-pressed=true]`);
    await p.close();
  }
  console.log(
    'Guest-led duet, alternating pushes, both receipts, host disconnect, survivor finished, independent journals restored.',
  );
}
export async function moonCheck(ctx, mode) {
  const { open, ready, shot, fit, fieldFit, close } = ctx,
    p = await open(mode === 'moon-pair' ? 930 : 390, mode === 'moon-pair' ? 626 : 844, true);
  if (mode === 'moon-pair') return pair(p, ctx);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  const flat = process.env.FLAT;
  assert.match(
    await p.locator('#title').evaluate((node) => getComputedStyle(node).backgroundImage),
    /honeybell-[\w-]+\.webp/,
  );
  await shot(p, 'moonlit');
  await p.tap('#solo');
  await ready(p);
  await fit(p);
  await p.tap('#drift');
  await wait(p, '#md-lake');
  if (mode === 'moon-tour') {
    await tour(p, ctx);
    await p.close();
    return;
  }
  assert.equal(await p.inputValue('#md-lake'), 'ripple');
  await shot(p, 'landing');
  await sail(p);
  if (!flat) await wait(p, 'canvas[data-pond="ripple:25"]');
  await fieldFit(p);
  await targets(p);
  await shot(p, 'lotus');
  if (mode === 'moon-motion') {
    await p.evaluate(() => {
      window.glides = [];
      new MutationObserver(() =>
        window.glides.push(document.querySelector('canvas').dataset.drift),
      ).observe(document.querySelector('canvas'), {
        attributes: true,
        attributeFilter: ['data-drift'],
      });
    });
    await push(p, 'N', 1);
    await wait(p, 'canvas[data-pond="ripple:7"]');
    const moves = await p.evaluate(() => window.glides);
    assert.ok(new Set(moves).size > 2);
    console.log('Normal motion: sampled boat positions', moves.length);
    await p.close();
    return;
  }
  await swipe(p, -81, true);
  assert.equal(await p.getAttribute(lens, 'data-count'), '0');
  await swipe(p, -92);
  await wait(p, step(1));
  await p.tap('#md-undo');
  await wait(p, step(0));
  await p.tap('#md-hint');
  await wait(p, '[data-oar=N][data-tip]');
  await shot(p, 'hint');
  await p.keyboard.press('ArrowUp');
  await wait(p, step(1));
  await p.keyboard.press('d');
  await wait(p, step(2));
  await close(p);
  await p.tap('#drift');
  await wait(p, step(2));
  if (flat) await layout(p, fieldFit);
  await p.setViewportSize({ width: 844, height: 390 });
  await fieldFit(p);
  await push(p, 'S', 3);
  await wait(p, '[data-collected="3"]');
  await shot(p, 'lamp');
  await p.setViewportSize({ width: 1000, height: 672 });
  // The whole pond captures swipes; cells paint the water but do not take pointer events.
  const dock = await p.locator('[data-cell="25"]').boundingBox();
  await p.touchscreen.tap(dock.x + dock.width / 2, dock.y + dock.height / 2);
  await wait(p, '[data-landed=par]');
  await fieldFit(p);
  await shot(p, 'returned');
  assert.match(await p.innerText('.md-receipt'), /silk/i);
  await p.tap('dialog [data-panel=atlas]');
  await wait(p, 'button[data-sky=moth][aria-pressed=true]');
  await p.tap('button[data-sky=moth]');
  await wait(p, 'button[data-sky=moth][aria-pressed=false]');
  await p.tap('button[data-sky=moth]');
  await close(p);
  await p.reload();
  await p.tap('#solo');
  await ready(p);
  if (!flat) await wait(p, 'canvas[data-sky=moth]');
  await shot(p, 'wick');
  await p.tap('#drift');
  await p.selectOption('#md-lake', 'mirror');
  await sail(p);
  await push(p, 'E', 1);
  await wait(p, '[data-at="29"]');
  if (!flat) await wait(p, 'canvas[data-pond="mirror:29"]');
  await shot(p, 'mirror');
  await p.tap('#md-undo');
  await wait(p, step(0));
  await p.tap('#md-exit');
  await wait(p, '#md-lake');
  assert.equal(sockets, 0);
  await p.close();
  console.log(
    'Solo: swipe + cancel, undo, hint, keys, pause, rotate, tap, par, guest after reload, whirlpool.',
  );
}
