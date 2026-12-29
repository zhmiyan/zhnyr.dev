import assert from 'node:assert/strict';
const wait = (p, s, t = 31000) => p.waitForSelector(s, { timeout: t }),
  tap = (p, s) => p.locator(s).first().tap(),
  lens = '[data-lens=air]',
  bell = '[data-lens=beacon]',
  done = '[data-celebrate]',
  fly = '#skyGo';
async function check(p, fieldFit) {
  await fieldFit(p);
  const bad = await p.evaluate(() =>
    [...document.querySelectorAll('dialog[open] button:enabled')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return (
          r.width && !e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        );
      })
      .map((e) => [e.id, e.textContent]),
  );
  assert.deepEqual(bad, []);
}
async function launch(p) {
  await tap(p, '#sky');
  await wait(p, lens);
  if (!process.env.FLAT) await wait(p, 'canvas[data-wilds]');
}
async function glide(p, k) {
  await wait(p, `${lens}[data-goal=${k}]`);
  await tap(p, fly);
  await wait(p, '#skyGo[data-ready=yes]');
  if (k !== 'spire') assert.equal(await p.getAttribute(lens, 'data-found'), '3');
}
async function dock(p) {
  await tap(p, fly);
  await wait(p, bell);
}
async function hint(p) {
  const turn = await p.getAttribute(bell, 'data-turn');
  await tap(p, '#skyHint');
  await wait(p, '[data-note][data-hint]');
  await tap(p, '[data-note][data-hint]');
  await p.waitForFunction(
    (turn) =>
      document.querySelector('[data-celebrate]') ||
      document.querySelector('[data-lens=beacon]')?.dataset.turn !== turn,
    turn,
  );
}
async function solve(p, k) {
  for (let j = 0; j < 10 && (await p.locator(bell).count()); j++) await hint(p);
  await wait(p, `[data-celebrate=${k}]`);
  console.log(k, await p.innerText('.air-pay'));
}
async function openRoom(p) {
  await tap(p, '#online');
  await p.getByText('Create caravan').tap();
  await wait(p, '#crew');
}
async function team(a, { open, ready, shot, close }) {
  await openRoom(a);
  await ready(a);
  await tap(a, '#crew');
  const id = (await a.locator('#pages .note').first().innerText()).split(' ')[1];
  assert.match(id, /^[a-f0-9]{8}$/);
  await close(a);
  const b = await open(390, 844, true);
  await tap(b, '#online');
  await b.locator('.rooms .row').filter({ hasText: id }).getByText('Join').tap();
  await ready(b);
  await tap(b, '#crew');
  await tap(b, '[data-act=bridge]');
  await wait(b, '[data-act=cross]');
  await close(b);
  await launch(a);
  await launch(b);
  await wait(a, `${lens}[data-duo=yes]`);
  await Promise.all([glide(a, 'reed'), glide(b, 'reed')]);
  await dock(a);
  await dock(b);
  await wait(a, `${bell}[data-joined=yes]`);
  await shot(b, 'duet');
  await hint(a);
  await wait(b, `${bell}[data-moves="1"]`);
  await hint(b);
  for (const p of [a, b]) {
    await wait(p, '[data-celebrate=reed]');
    assert.match(await p.innerText('.air-pay'), /pearl/i);
    await tap(p, '#skyNext');
  }
  await Promise.all([glide(a, 'petal'), glide(b, 'petal')]);
  await dock(b);
  await dock(a);
  await wait(b, `${bell}[data-joined=yes]`);
  await hint(a);
  await wait(b, `${bell}[data-moves="1"]`);
  await a.reload();
  await wait(b, `${bell}[data-joined=no]`);
  await solve(b, 'petal');
  await b.reload();
  for (const [p, count] of [
    [a, 1],
    [b, 2],
  ]) {
    await openRoom(p);
    await launch(p);
    await wait(p, `${lens}[data-lit="${count}"]`);
    await p.close();
  }
  console.log(
    'Linked flight, both presses paid, interrupted second duet, both independent restores.',
  );
}
const layouts = [
  [320, 568],
  [360, 640],
  [390, 844],
  [568, 320],
  [668, 375],
  [844, 390],
  [820, 1080],
  [1080, 820],
  [1290, 754],
];
async function fitAll(p, checkUI) {
  for (const [width, height] of layouts) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(125);
    try {
      await checkUI();
    } catch (e) {
      console.log('failed at', width, height);
      throw e;
    }
  }
}
async function tour(p, { shot, close, fieldFit }) {
  for (const k of ['reed', 'petal', 'ember', 'glacier', 'dusk', 'reef', 'spire']) {
    await glide(p, k);
    await dock(p);
    await solve(p, k);
    if (k === 'spire') {
      await check(p, fieldFit);
      await shot(p, 'return');
    }
    await tap(p, '#skyNext');
    await wait(p, lens);
  }
  await tap(p, '#skyLog');
  await wait(p, '[data-stars="7"]');
  assert.equal(await p.locator('[data-hatched=yes]').count(), 6);
  await tap(p, '[data-act=plumes][data-id=prism]');
  await tap(p, '[data-act=wear][data-id=aviator]');
  await tap(p, '[data-act=dye][data-id=horizon]');
  await tap(p, '[data-roost=reef]');
  await tap(p, '[data-act=dragon][data-id=reef]');
  await close(p);
  await p.reload();
  await tap(p, '#solo');
  await launch(p);
  await wait(p, `${lens}[data-lit="6"][data-awake=yes]`);
  await tap(p, '#skyLog');
  for (const k of ['aviator', 'horizon', 'prism']) await wait(p, `button[data-id=${k}]:disabled`);
  await tap(p, '[data-roost=reef]');
  await wait(p, '[data-buddy=reef][data-equipped=yes]');
  console.log('All beacons, 18 rings, six companions, outfit and finale restored.');
}
export async function skyCheck(ctx, mode) {
  const { open, ready, fit, fieldFit, shot, close } = ctx,
    flat = !!process.env.FLAT;
  const p = await open(mode === 'sky-pair' ? 928 : 390, mode === 'sky-pair' ? 610 : 844, true);
  if (mode === 'sky-pair') return team(p, ctx);
  let sockets = 0;
  p.on('websocket', () => sockets++);
  await shot(p, 'cover');
  await tap(p, '#solo');
  await ready(p);
  await fit(p);
  if (mode === 'sky-fit')
    await fitAll(p, async () => {
      await fit(p);
      assert.ok(
        await p.locator('#sky').evaluate((e) => {
          const r = e.getBoundingClientRect();
          return e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
        }),
      );
    });
  await launch(p);
  await check(p, fieldFit);
  if (mode === 'sky-tour') {
    await tour(p, ctx);
    await p.close();
    return;
  }
  if (mode === 'sky-mail') {
    const stick = await p.locator('.air-pad').boundingBox();
    const session = await p.context().newCDPSession(p);
    const pt = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 };
    for (const [type, touchPoints] of [
      ['touchStart', [pt]],
      ['touchMove', [{ x: pt.x, y: pt.y - 38 }]],
    ])
      await session.send('Input.dispatchTouchEvent', { type, touchPoints });
    await p.waitForFunction(
      () => Number(document.querySelector('[data-lens=air]').dataset.z) < -0.18,
    );
    await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await session.detach();
    await p.waitForTimeout(320);
    const pose = await p.getAttribute(lens, 'data-z');
    await p.waitForTimeout(270);
    assert.equal(await p.getAttribute(lens, 'data-z'), pose);
    await p.keyboard.down('w');
    await wait(p, `${lens}[data-letters="1"]`);
    await p.keyboard.up('w');
    await tap(p, '#skyLog');
    await tap(p, 'dialog [data-panel=letters]');
    await tap(p, '.mail-leaf summary');
    assert.match(await p.innerText('.mail-leaf'), /Dear Puddle/);
    await shot(p, 'mail');
    await p.reload();
    await tap(p, '#solo');
    await launch(p);
    await wait(p, `${lens}[data-letters="1"]`);
    console.log('Stick cancel, manual northbound flight, first letter read and restored.');
    await p.close();
    return;
  }
  if (mode === 'sky-motion') {
    await p.keyboard.down('d');
    await p.waitForFunction(
      () => Number(document.querySelector('[data-lens=air]').dataset.x) > 0.14,
    );
    await p.keyboard.up('d');
    await p.waitForFunction(() => Number(document.querySelector('canvas').dataset.flyX) > 0.1);
    await p.waitForTimeout(700);
    const stop = await p.getAttribute(lens, 'data-x');
    await p.waitForTimeout(260);
    assert.equal(stop, await p.getAttribute(lens, 'data-x'));
    console.log('Normal motion, keydown, advancing rendered Puddle and stop', stop);
    await p.close();
    return;
  }
  await shot(p, 'launch');
  if (!flat) {
    await p.setViewportSize({ width: 976, height: 647 });
    await shot(p, 'daylight');
    await p.setViewportSize({ width: 390, height: 844 });
  }
  await tap(p, '#skyMap');
  await wait(p, `${lens}[data-wide=yes]`);
  assert.equal(await p.locator('[data-port]:visible').count(), 7);
  if (mode === 'sky-fit') await fitAll(p, () => check(p, fieldFit));
  await check(p, fieldFit);
  await shot(p, 'world');
  await tap(p, '[data-port=petal]');
  await wait(p, `${lens}[data-goal=petal]`);
  await tap(p, '#skyMap');
  await tap(p, '[data-port=reed]');
  await wait(p, `${lens}[data-goal=reed][data-wide=no]`);
  await tap(p, '#skyTime');
  await wait(p, `${lens}[data-theme=dusk]`);
  await tap(p, '#skyTime');
  await wait(p, `${lens}[data-theme=night]`);
  await p.setViewportSize({ width: 960, height: 652 });
  await glide(p, 'reed');
  await check(p, fieldFit);
  await shot(p, 'windmill');
  await dock(p);
  await check(p, fieldFit);
  if (mode === 'sky-fit') await fitAll(p, () => check(p, fieldFit));
  await tap(p, '[data-note="2"]');
  await wait(p, `${bell}[data-moves="1"]`);
  await tap(p, '[data-act=resetBell]');
  await wait(p, `${bell}[data-moves="0"]`);
  await shot(p, 'beacon');
  await solve(p, 'reed');
  await shot(p, 'thistle');
  if (mode === 'sky-fit') await fitAll(p, () => check(p, fieldFit));
  await tap(p, '#skyNext');
  await wait(p, lens);
  await close(p);
  await tap(p, '#dock [data-panel=garden]');
  await tap(p, '[data-act=harvest][data-slot="1"]');
  await close(p);
  await launch(p);
  await tap(p, '#skyLog');
  await tap(p, '[data-act=plumes][data-id=rose]');
  await tap(p, '[data-roost=reed]');
  await tap(p, '[data-act=tendDragon]');
  await wait(p, '[data-rank="1"]');
  await tap(p, '[data-act=tendDragon]');
  await wait(p, '[data-rank="2"]');
  await check(p, fieldFit);
  await shot(p, 'dragon');
  await close(p);
  await p.reload();
  await tap(p, '#solo');
  await ready(p);
  if (!flat) await wait(p, 'canvas[data-dragon=reed]');
  await shot(p, 'village');
  await launch(p);
  await wait(p, `${lens}[data-lit="1"]`);
  await tap(p, '#skyLog');
  await wait(p, '[data-act=plumes][data-id=rose]:disabled');
  await tap(p, '[data-roost=reed]');
  await wait(p, '[data-rank="2"]');
  assert.equal(sockets, 0);
  console.log(
    'Map and night flight, first beacon reset, first dragon, harvest and two gifts, village and kit restored.',
  );
  await p.close();
}
