// One renderer, real input, no save editing. With BASE do not pick, spend or build.
import assert from 'node:assert/strict';
import { trip, checkRelease } from './trip.mjs';
import { vale } from '../content/vale.js';
import { pond } from '../content/stillwater.js';
import { travelers } from './travelers.mjs';
const { app, p, base, browser, mobile, ready, tap, move, action, shot, wait, errors } =
  await trip();
await p.addInitScript(() => {
  const get = HTMLCanvasElement.prototype.getContext;
  window.contexts = new Set();
  window.draws = 0;
  HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
    const c = get.call(this, kind, ...args);
    if (kind === 'webgl2' && c && !contexts.has(c)) {
      contexts.add(c);
      for (const name of ['drawElements', 'drawArrays']) {
        const orig = c[name];
        c[name] = function (...args) {
          draws++;
          return orig.apply(this, args);
        };
      }
    }
    return c;
  };
});
const open = async () => {
  if (mobile) await tap('#places');
  else await p.keyboard.press('m');
  await p.locator('#atlas').waitFor();
  await wait(
    () =>
      document.querySelector('#terrain').width >= innerWidth * 0.77 &&
      document.querySelectorAll('#sigils button').length > 0,
  );
};
const title = () => p.locator('#spot-name').textContent();
const close = async () => {
  await tap('#close');
  await wait(() => !document.querySelector('#bag').open);
};
async function hit(selector) {
  const msg = await p.locator(selector).evaluate((b) => {
    const a = b.getBoundingClientRect(),
      x = a.x + a.width / 2,
      y = a.y + a.height / 2,
      e = document.elementFromPoint(x, y);
    return b.contains(e) &&
      a.width >= 43.9 &&
      a.height >= 43.9 &&
      a.left >= 0 &&
      a.top >= 0 &&
      a.right <= innerWidth + 0.1 &&
      a.bottom <= innerHeight + 0.1
      ? null
      : [b.id, a.x, a.y, a.width, a.height, e?.id, e?.outerHTML.slice(0, 123)];
  });
  assert.equal(msg, null, `${selector} inaccessible: ${JSON.stringify(msg)}`);
}
async function find(query, id) {
  await p.fill('#finder', query);
  await tap(`[data-result="${id}"]`);
  await hit('#track-spot');
}
async function fit() {
  await p.waitForTimeout(180);
  for (const s of [
    '#map-plus',
    '#map-minus',
    '#map-center',
    '#map-fit',
    '#close',
    '#row-guide',
    '[data-layer=homes]',
    '[data-layer=pins]',
  ])
    await hit(s);
  assert.ok(
    await p.evaluate(() => {
      const r = document.querySelector('#atlas').getBoundingClientRect();
      return (
        r.width === innerWidth &&
        Math.abs(r.height - innerHeight) <= 1 &&
        document.querySelector('#layers').scrollWidth <=
          document.querySelector('#layers').clientWidth + 1
      );
    }),
  );
}
async function anchor(id) {
  return p.locator(`[data-pin="${id}"]`).evaluate((b) => {
    const a = b.getBoundingClientRect();
    return [a.x + a.width / 2, a.y + a.height / 2];
  });
}
async function paint() {
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
async function checks() {
  if (app) await p.goto(base);
  else {
    await p.goto(new URL('/', base).href);
    await tap('nav.shelf-games a[href="/farlands/"]');
    await p.waitForURL(base);
  }
  await ready();
  await checkRelease(p, tap);
  await hit('#places');
  const label = () => p.locator('#places').getAttribute('aria-label');
  assert.match(await label(), /Heading 0°/);
  if (!mobile) {
    await p.keyboard.down('ArrowRight');
    await wait(
      () => !document.querySelector('#places').getAttribute('aria-label').includes('Heading 0°'),
    );
    await p.keyboard.up('ArrowRight');
    await p.reload();
    await ready();
  }
  if (!mobile && app) {
    await p.locator('#field canvas').click({ position: { x: 496, y: 306 } });
    await wait(() => !!document.pointerLockElement);
  }
  await open();
  await fit();
  assert.equal(await p.evaluate(() => !!document.pointerLockElement), false);
  const freeze = await p.evaluate(() => [draws, snap.me.pos, snap.now]);
  await p.keyboard.down('w');
  await paint();
  await p.waitForTimeout(650);
  await paint();
  await p.keyboard.up('w');
  const then = await p.evaluate(() => [draws, snap.me.pos, snap.now]);
  assert.ok(freeze[0] > 0, 'Must see the initial WebGL render');
  assert.ok(then[2] > freeze[2]);
  assert.deepEqual(then[1], freeze[1]);
  assert.equal(then[0], freeze[0], 'Do not draw the hidden 3D world behind the fullscreen map');
  await wait(() =>
    ['meadow', 'woodcuts', 'shallows'].every((file) =>
      performance
        .getEntriesByType('resource')
        .some((r) => r.name.endsWith('/client/' + file + '.webp')),
    ),
  );
  await paint();
  await shot('atlas');
  const [a, b] = await anchor('reed'),
    [x, y] = await anchor('lily');
  const reed = vale.stations.find((s) => s.id === 'reed'),
    lily = vale.stations.find((s) => s.id === 'lily');
  assert.ok(
    a > x && b < y && Math.abs((a - x) / (y - b) - (reed.x - lily.x) / (lily.z - reed.z)) < 0.045,
    'piers at correct bearing and aspect',
  );
  // Register painted water and a second player's dot against the two known pier coordinates.
  const k = (a - x) / (reed.x - lily.x);
  const pixel = (pnt) => ({ x: a + (pnt.x - reed.x) * k, y: b + (pnt.z - reed.z) * k });
  const water = await p.evaluate(({ x, y }) => {
    const c = document.querySelector('#terrain'),
      r = c.getContext('2d'),
      sample = r.getImageData(
        Math.round((x * c.width) / innerWidth) - 7,
        Math.round((y * c.height) / innerHeight) - 7,
        14,
        14,
      ).data;
    let blue = 0;
    for (let i = 0; i < sample.length; i += 4) if (sample[i + 2] > sample[i] + 10) blue++;
    return blue;
  }, pixel(pond));
  assert.ok(water > 80, `Lake texture not over actual pond: ${water}`);
  if (app && !mobile) {
    const peer = await travelers(app).connect();
    try {
      await peer.go('x', 8.4);
      await wait(() => snap.others.length === 1 && snap.others[0].pos.x > 8);
      const at = pixel(peer.state.me.pos);
      const hasDot = ({ x, y, visible }) => {
        const c = document.querySelector('#ink'),
          [r, g, b, a] = c
            .getContext('2d')
            .getImageData(
              Math.round((x * c.width) / innerWidth),
              Math.round((y * c.height) / innerHeight),
              1,
              1,
            ).data;
        return (a > 200 && g > 210 && b > 175 && r < 190) === visible;
      };
      await wait(hasDot, { ...at, visible: true });
      peer.ws.close();
      await wait(() => snap.others.length === 0);
      await wait(hasDot, { ...at, visible: false });
      console.log(
        'A second online traveler appeared at their measured position, then vanished on disconnect.',
      );
    } finally {
      peer.ws.close();
    }
  }
  if (mobile) {
    const cdp = await p.context().newCDPSession(p);
    const pinch = (type, dist) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: dist
          ? [
              { id: 1, x: 195 - dist, y: 380 },
              { id: 2, x: 195 + dist, y: 380 },
            ]
          : [],
      });
    await pinch('touchStart', 44);
    await pinch('touchMove', 60);
    await pinch('touchMove', 76);
    await pinch('touchEnd', 0);
  } else {
    await p.mouse.move(495, 351);
    await p.mouse.wheel(0, -172);
  }
  await paint();
  const [u] = await anchor('reed'),
    [i] = await anchor('lily');
  assert.ok(u - i > (a - x) * 1.16, 'pinch/wheel changes distance');
  const { width, height } = p.viewportSize();
  const sx = Math.floor(width * 0.52),
    sy = Math.floor(height * 0.55);
  await p.mouse.move(sx, sy);
  await p.mouse.down();
  await p.mouse.move(sx + 49, sy - 23, { steps: 5 });
  await p.mouse.up();
  await paint();
  assert.equal(await p.locator('#map-card').isVisible(), false, 'pan must not drop a pin');
  const [m] = await anchor('reed');
  assert.ok(Math.abs(m - u - 49) < 2, 'pan moves actual markers');
  await tap('#map-fit');
  await paint();
  await shot('valley');
  await tap('#map-center');
  await tap('[data-layer=fish]');
  await paint();
  await hit('[data-pin=reed]');
  await tap('[data-pin=reed]');
  assert.equal(await title(), 'Reed Pier');
  await hit('#track-spot');
  await shot('pier');
  await tap('#dismiss-spot');
  await find('bank', 'nell');
  assert.match(await title(), /Nell/);
  await tap('#dismiss-spot');
  await find('moon koi', 'lily');
  assert.equal(await title(), 'Lily Pier');
  await tap('#dismiss-spot');
  await tap('[data-layer=homes]');
  await paint();
  await tap('[data-pin=alder]');
  assert.equal(await title(), 'Alder');
  await tap('#dismiss-spot');
  await tap('[data-layer=forage]');
  await paint();
  await find('Sunberry', 'brook');
  assert.match(await title(), /Sunberry/i);
  await tap('#dismiss-spot');
  await tap('[data-layer=pins]');
  await paint();
  const click = (x, y) => (mobile ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
  await click(Math.floor(width * 0.58), Math.floor(height * 0.57));
  await p.fill('#map-mark', 'Meet at 5');
  await hit('#track-spot');
  await tap('#track-spot');
  await wait(() => !document.querySelector('#bag').open);
  await p.reload();
  await ready();
  await open();
  await hit('#locate-goal');
  await tap('#locate-goal');
  assert.equal(await p.locator('#map-mark').inputValue(), 'Meet at 5');
  await tap('#remove-spot');
  await tap('#map-center');
  await find('Reed Pier', 'reed');
  await tap('#track-spot');
  await wait(() => document.querySelector('#hint').textContent.includes('Reed Pier'));
  await shot('route');
  await move('z', 5);
  await move('x', -13.4);
  await action('reed');
  await p.locator('#cast').waitFor();
  assert.equal(await p.locator('#cast').isEnabled(), true);
  await close();
  await open();
  await tap('#locate-goal');
  await tap('#track-spot');
  await open();
  await wait(() => document.querySelector('#locate-goal').hidden);
  if (mobile) {
    for (const [width, height] of [
      [844, 390],
      [568, 320],
      [320, 568],
      [768, 1024],
      [1024, 768],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await paint();
      await fit();
      await tap('[data-layer=fish]');
      await paint();
      await hit('[data-pin=reed]');
      await tap('[data-pin=reed]');
      await hit('#track-spot');
      if (width === 844) await shot('landscape');
      await tap('#dismiss-spot');
      await close();
      await hit('#places');
      await hit('#wardrobe');
      await hit('#gestures');
      await open();
    }
  }
  await close();
  assert.equal(await p.evaluate(() => contexts.size), 1);
  assert.deepEqual(errors, []);
  console.log(
    app ? 'loopback' : 'public homepage',
    mobile ? 'touch, pinch + six rotations' : 'desktop, wheel + heading',
    'north-up piers, drag, search, filters, pin restore, guide to Reed Pier, live clock, no background 3D draws, one WebGL context',
  );
}
try {
  await checks();
} catch (e) {
  console.error(
    errors.slice(-3),
    await p
      .evaluate(() => [
        document.body.innerText.slice(-380),
        window.snap?.me.pos,
        document.activeElement?.id,
      ])
      .catch(() => null),
  );
  await shot('issue').catch(() => {});
  throw e;
} finally {
  await browser.close();
  await app?.close();
}
