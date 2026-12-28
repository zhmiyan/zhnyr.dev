import assert from 'node:assert/strict';

const field = '[data-lens=roam]';
const wait = (p, s) => p.waitForSelector(field + s);
const walkTo = async (p, id) => {
  const mark = p.locator(`[data-waypoint="${id}"]`);
  if (!(await mark.isVisible())) await p.tap('#overview');
  await mark.tap({ timeout: 7500 });
  await p.waitForSelector(`#guide[data-ready="${id}"]:enabled`);
};
async function bring(p, id) {
  await walkTo(p, id);
  await p.tap('#guide');
  await wait(p, '[data-towing="1"]');
  await walkTo(p, 'home');
  await p.tap('#guide');
}
async function openField(p) {
  await p.tap('#roam');
  await p.waitForSelector(field);
  if (!process.env.FLAT) await p.waitForSelector('canvas[data-roam=meadow]');
}
export async function scouts({ open, ready, panel, close, page, fit, shot }, pair) {
  const a = await open(pair ? 944 : 390, pair ? 614 : 844, true);
  let sockets = 0;
  a.on('websocket', () => sockets++);
  assert.match(await a.innerText('#title'), /Little Wanderers · v1\.5\.0/);
  if (!pair) {
    await shot(a, 'wanderers');
    await a.tap('#solo');
    await ready(a);
    await fit(a);
    await openField(a);
    await shot(a, 'downs');
    await a.keyboard.down('d');
    await a.waitForFunction(
      () => Number(document.querySelector('[data-lens=roam]').dataset.x) > 0.2,
    );
    await a.keyboard.up('d');
    await a.keyboard.down('a');
    await a.evaluate(() => window.dispatchEvent(new Event('blur')));
    const x = await a.getAttribute(field, 'data-x');
    await a.waitForTimeout(290);
    assert.equal(await a.getAttribute(field, 'data-x'), x);
    await a.keyboard.up('a');
    await a.tap('#overview');
    await wait(a, '[data-wide=true]');
    await shot(a, 'field-map');
    await walkTo(a, 'pea');
    await a.keyboard.press('e');
    await wait(a, '[data-towing="1"]');
    await a.setViewportSize({ width: 844, height: 390 });
    await shot(a, 'escort');
    await walkTo(a, 'home');
    await a.tap('#guide');
    await wait(a, '[data-banked="1"]');
    await close(a);
    await openField(a);
    await wait(a, '[data-banked="1"]');
    await a.setViewportSize({ width: 1050, height: 670 });
    await bring(a, 'purl');
    await wait(a, '[data-banked="2"]');
    await bring(a, 'rosie');
    await a.waitForSelector('[data-rescued=meadow]');
    await page(a, 'scoutbook');
    await a.tap('[data-act=rideAlong][data-id=purl]');
    await a.waitForSelector('[data-riding=purl]');
    await a.reload();
    await a.tap('#solo');
    await ready(a);
    await shot(a, 'passenger');
    await a.tap('[aria-label="Field journal"]');
    await page(a, 'scoutbook');
    await a.waitForSelector('[data-riding=purl]');
    assert.equal(sockets, 0);
    await a.close();
    console.log('Saved three little ones, reloaded with Purl, no solo sockets.');
    return;
  }
  const b = await open(390, 844, true);
  let held = [],
    hold = false,
    ack = 0;
  if (!process.env.BASE)
    await a.routeWebSocket('**/socket', (ws) => {
      const server = ws.connectToServer();
      server.onMessage((data) => {
        if (JSON.parse(data).kind === 'motion') {
          if (hold) {
            held.push(() => ws.send(data));
            return;
          }
          ack++;
        }
        ws.send(data);
      });
    });
  const make = async (p) => {
    await p.tap('#online');
    await p.getByText('Create caravan').tap();
    await p.waitForSelector('#crew');
  };
  await make(a);
  await a.tap('#crew');
  const id = (await a.locator('#pages .note').first().innerText()).split(' ')[1];
  assert.match(id, /^[a-f0-9]{8}$/);
  await close(a);
  await b.bringToFront();
  await b.tap('#online');
  await b.locator('.rooms .row').filter({ hasText: id }).getByText('Join').tap();
  await b.tap('#crew');
  await b.tap('[data-act=bridge]');
  await b.waitForSelector('[data-act=cross]');
  await close(b);
  await openField(a);
  await b.waitForSelector('#roam.ping');
  await b.tap('#roam');
  await b.tap('[data-act=tagAlong]');
  await wait(a, '[data-pair=true]');
  await wait(b, '[data-pair=true]');
  if (!process.env.BASE) {
    hold = true;
    await a.keyboard.down('d');
    await a.waitForFunction(
      () => Number(document.querySelector('[data-lens=roam]').dataset.x) > 0.5,
    );
    await a.keyboard.up('d');
    await b.waitForFunction(
      () => Number(document.querySelector('[data-lens=roam]').dataset.peerX) > 0.35,
    );
    assert.equal(ack, 0);
    assert.ok(held.length);
    console.log('Moved locally and on guest while host motion replies were withheld:', held.length);
    hold = false;
    for (const release of held) release();
  }
  await Promise.all([a.tap('#overview'), b.tap('#overview')]);
  await Promise.all([walkTo(a, 'pea'), walkTo(b, 'purl')]);
  await Promise.all([a.tap('#guide'), b.tap('#guide')]);
  await wait(a, '[data-towing="1"]');
  await wait(b, '[data-towing="1"]');
  await shot(a, 'split');
  for (const p of [a, b]) {
    await walkTo(p, 'home');
    await p.tap('#guide');
    await wait(p, '[data-towing="0"]');
  }
  await wait(a, '[data-banked="2"]');
  await bring(b, 'rosie');
  for (const p of [a, b]) await p.waitForSelector('[data-rescued=meadow][data-earned=true]');
  await Promise.all([a.reload(), b.reload()]);
  for (const p of [a, b]) {
    await make(p);
    await p.tap('[aria-label="Field journal"]');
    assert.equal(
      await p.locator('.bag .line').filter({ hasText: 'Pearl' }).locator('b').innerText(),
      '2',
    );
    await page(p, 'scoutbook');
    await p.waitForSelector('[data-riding=pea]');
    await p.close();
  }
  console.log('Two independent guides split up and both restored their rewards.');
}

// Real multi-touch through Chromium, including a held stick and a second thumb.
export async function scoutTouch({ open, ready, close, page }) {
  const p = await open(390, 844, true);
  await p.tap('#solo');
  await ready(p);
  await openField(p);
  const cdp = await p.context().newCDPSession(p);
  const mid = async (selector, id) => {
    const b = await p.locator(selector).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
  };
  const touch = (type, ...touchPoints) =>
    cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints });
  const pad = await mid('.range .pad', 1),
    east = { ...pad, x: pad.x + 37 };
  await touch('Start', pad);
  await touch('Move', east);
  await p.waitForFunction(
    () => Number(document.querySelector('[data-lens=roam]').dataset.x) > 0.45,
    null,
    { timeout: 6500 },
  );
  await touch('Cancel');
  await p.waitForTimeout(250);
  const first = await p.getAttribute(field, 'data-x');
  await p.waitForTimeout(250);
  assert.equal(await p.getAttribute(field, 'data-x'), first, 'touch cancel must stop movement');
  await touch('Start', pad);
  await touch('Move', east);
  await p.waitForSelector('#guide[data-ready=pea]', { timeout: 7500 });
  await touch('Move', pad);
  const thumb = await mid('#guide', 2);
  await touch('Start', pad, thumb);
  await touch('End', pad);
  await p.waitForTimeout(200);
  await touch('End');
  assert.equal(
    await p.getAttribute(field, 'data-towing'),
    '1',
    'second thumb should whistle once, without releasing the stick',
  );
  await page(p, 'scoutbook');
  await p.getByText('Leave this search', { exact: true }).tap();
  await p.getByText('Lose this run and leave?', { exact: true }).tap();
  await close(p);
  await openField(p);
  assert.equal(await p.getAttribute(field, 'data-towing'), '0');
  await p.close();
  console.log('Touch steering, cancellation, two-finger whistle, leaving and replay OK');
}
