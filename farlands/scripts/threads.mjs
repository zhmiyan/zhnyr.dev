// One renderer plus a real socket-only traveler in an isolated valley. Never invite a bystander.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { WebSocket } from 'ws';
import { once } from 'node:events';
import { launch } from '../server/app.js';
import { current } from '../core/threads.js';
import { vale } from '../content/vale.js';
const out = process.env.QA_OUTPUT || 'qa-output',
  touch = !!process.env.TOUCH;
const app = process.env.BASE
  ? null
  : await launch({ port: 0, file: ':memory:', skyClock: () => vale.cycleMs / 2 });
const url = process.env.BASE || `http://127.0.0.1:${app.port}/farlands/`;
const origin = new URL(url).origin;
let browser, friend;
try {
  assert.ok((await (await fetch(url)).text()).includes('id="wardrobe"'), 'missing wardrobe entry');
  await mkdir(out, { recursive: true });
  browser = await chromium.launch({
    args: [
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-dev-shm-usage',
      '--renderer-process-limit=1',
    ],
  });
  const p = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1120, height: 710 },
    deviceScaleFactor: Number(process.env.QA_DPR || 0.8),
    hasTouch: touch,
    isMobile: touch,
  });
  p.setDefaultTimeout(35000);
  p.setDefaultNavigationTimeout(90000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await p.addInitScript(() => {
    const gl = new Set(),
      ctx = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args) {
      const g = ctx.apply(this, args);
      if (g && args[0] === 'webgl2') gl.add(g);
      window.glCount = gl.size;
      return g;
    };
    window.WebSocket = class extends WebSocket {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (e) => {
          const m = JSON.parse(e.data);
          if (m.type === 'state') window.snap = m;
          else if (m.type === 'error') window.refusal = m.message;
        });
      }
    };
  });
  const hit = (sel) => (touch ? p.tap(sel) : p.click(sel));
  const ready = () => p.waitForSelector('body[data-ready=yes] #field canvas', { timeout: 85000 });
  const shot = async (tag) => {
    if (!process.env.NO_SHOTS)
      await p.screenshot({ path: `${out}/${tag}.png`, scale: 'css', timeout: 45000 });
  };
  const fit = async () => {
    const drift = await p.evaluate(() => {
      const d = document.querySelector('#bag');
      const box = d.getBoundingClientRect();
      const off = [...d.querySelectorAll('button,input,canvas')]
        .filter((e) => e.offsetWidth > 0)
        .filter((e) => {
          const b = e.getBoundingClientRect();
          return b.right > box.right + 1 || b.x < box.x - 1;
        });
      return [Math.max(0, d.scrollWidth - d.clientWidth), ...off.map((e) => e.id || e.textContent)];
    });
    assert.deepEqual(drift, [0]);
  };
  if (app) await p.goto(url);
  else {
    await p.goto(origin + '/');
    const link = p.locator('nav.shelf-games a[href*="farlands"]').first();
    await link.click();
    await p.waitForURL(url);
  }
  await ready();
  assert.equal(await p.locator('#loading small').textContent(), 'v0.6.0');
  await hit('#help');
  assert.match(await p.innerText('#bag footer'), /v0\.4\.0/i);
  await hit('#close');
  const open = () => (touch ? hit('#wardrobe') : p.keyboard.press('t'));
  await open();
  await p.waitForSelector('#mirror[data-painted]');
  await fit();
  const picture = () => p.evaluate(() => document.querySelector('#mirror').toDataURL());
  const old = await picture();
  await hit('[data-choice=ears]');
  await hit('[data-choice=festival]');
  await hit('[data-choice=ribbon]');
  await hit('[data-tab=features]');
  await p.fill('#traveler-name', '');
  await p.locator('#traveler-name').pressSequentially('Blue Moss');
  await hit('[data-choice=braids]');
  await hit('[data-choice=blue]');
  await hit('[data-choice=freckles]');
  await hit('[data-tab=dyes]');
  await hit('[data-field=coat][data-choice=sapphire]');
  await hit('[data-field=trim][data-choice=blush]');
  await hit('#rotate-right');
  await hit('#rotate-left');
  await p.waitForFunction(() =>
    document.querySelector('#mirror').dataset.painted.includes('sapphire'),
  );
  assert.notEqual(await picture(), old);
  assert.ok(!(await p.evaluate(() => !!snap.me.look)));
  await fit();
  await shot(touch ? 'phone' : 'fitting');
  if (touch)
    for (const [width, height] of [
      [844, 390],
      [768, 1024],
      [1024, 768],
      [360, 740],
    ]) {
      await p.setViewportSize({ width, height });
      await fit();
      if (width === 844) await shot('landscape');
    }
  await hit('[data-tab=saved]');
  await hit('[data-store="0"]');
  await p.waitForFunction(() => snap.me.styles?.[0]?.coat === 'sapphire');
  await p.waitForSelector('#bag:not([open])', { state: 'attached' });
  assert.equal(await p.evaluate(() => snap.me.name), 'Blue Moss');
  await open();
  await hit('[data-tab=gear]');
  await hit('[data-gear=field]');
  await p.waitForFunction(() => snap.me.gear?.hands === 'field');
  await hit('#close');
  await open();
  await hit('[data-choice=beret]');
  await hit('#wear');
  await p.waitForFunction(() => snap.me.look.hat === 'beret');
  await open();
  await hit('[data-tab=saved]');
  await hit('[data-recall="0"]');
  await p.waitForFunction(() => snap.me.look.hat === 'ears');
  assert.equal(await p.evaluate(() => snap.me.gear.hands), 'field');
  await open();
  await hit('[data-choice=bare]');
  await hit('#close');
  assert.equal(await p.evaluate(() => snap.me.look.hat), 'ears');
  if (app) {
    await hit('#pick');
    await p.waitForFunction(() => snap.me.bag.sunberry === 1);
    assert.equal(await p.evaluate(() => snap.me.xp.gathering), 12);
  }
  await p.reload();
  await ready();
  assert.equal(await p.evaluate(() => snap.me.styles[0].coat), 'sapphire');
  assert.equal(await p.evaluate(() => snap.me.gear.hands), 'field');
  assert.equal(await p.evaluate(() => snap.me.name), 'Blue Moss');
  if (app) assert.equal(await p.evaluate(() => snap.me.bag.sunberry), 1);
  await hit('#gestures');
  await hit('[data-emote=wave]');
  await p.waitForFunction(() => snap.gesture?.id === 'wave');
  await p.waitForFunction(() => !snap.gesture);
  await shot('trail');
  if (app) {
    const res = await fetch(url + 'session', { method: 'POST', headers: { origin } });
    const cookie = res.headers.get('set-cookie').split(';')[0];
    friend = new WebSocket(url.replace('http:', 'ws:') + 'socket', { origin, headers: { cookie } });
    const packet = async (check) => {
      const until = Date.now() + 12000;
      while (Date.now() < until) {
        const [buf] = await once(friend, 'message', { signal: AbortSignal.timeout(12000) });
        const m = JSON.parse(buf);
        if (m.type === 'error') throw Error(m.message);
        if (m.type === 'state' && check(m)) return m;
      }
      throw Error('peer timeout');
    };
    const send = (m) => friend.send(JSON.stringify(m));
    const first = await packet((m) => !!m.me);
    send({
      type: 'dress',
      name: 'Maple',
      look: { ...current(vale, first.me), cut: 'apron', hat: 'beret', coat: 'rose' },
    });
    for (let seq = 1; seq <= 5; seq++) {
      await new Promise((r) => setTimeout(r, 100));
      send({ type: 'walk', seq, spans: [[0.58, -0.8, 92]], stop: seq === 5 });
    }
    const peer = await packet((m) => m.ack === 5);
    assert.equal(peer.others[0].look.hat, 'ears');
    assert.ok(!('gear' in peer.others[0]));
    send({ type: 'invite', number: peer.others[0].number });
    await p.waitForSelector('#dance:not([hidden])');
    await hit('#dance');
    await hit('[data-accept]');
    const dancing = await packet((m) => m.gesture?.id === 'duet');
    assert.equal(dancing.gesture.start, dancing.others[0].gesture.start);
    await p.waitForFunction(() => snap.gesture?.id === 'duet');
    await p.waitForSelector('.peer');
    await p.waitForFunction(() => document.querySelector('.peer')?.textContent.includes('Maypole'));
    assert.equal(
      await p.locator('#labels .marker:not(.peer):visible').count(),
      0,
      'do not draw an objective label on the dancers',
    );
    assert.equal(
      await p.locator('#toast:visible').count(),
      0,
      'the partner nameplate already announces the dance',
    );
    await shot('duet');
    friend.close();
    await p.waitForFunction(() => !snap.gesture && !snap.others.length);
  }
  assert.equal(await p.evaluate(() => window.glCount), 1);
  assert.deepEqual(errors, []);
  console.log(
    'v0.6.0',
    touch ? 'touch + rotation' : 'desktop',
    app ? 'loopback + guest dance' : 'public shelf',
    'preview, saved look, recall, gear, discard, reload, wave, one WebGL context, clean console',
  );
} finally {
  friend?.close();
  await browser?.close();
  await app?.close();
}
