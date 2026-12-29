// Hold one response on the browser side. The preview must stay editable but
// Wear cannot be offered until the previous receipt or a fresh state arrives.
import { trip } from './trip.mjs';
import assert from 'node:assert/strict';
assert.ok(!process.env.BASE, 'loopback only');
const { app, base, browser, p, ready, tap, wait, errors } = await trip();
try {
  await p.addInitScript(() => {
    const Socket = window.WebSocket;
    window.WebSocket = class extends Socket {
      constructor(...args) {
        super(...args);
        window.held = [];
        window.release = () => {
          window.hold = false;
          for (const data of window.held.splice(0))
            this.dispatchEvent(new MessageEvent('message', { data }));
        };
        this.addEventListener(
          'message',
          (e) => {
            if (window.hold) {
              window.held.push(e.data);
              e.stopImmediatePropagation();
            }
          },
          { capture: true },
        );
      }
      send(data) {
        if (JSON.parse(data).type === 'pick') window.hold = true;
        super.send(data);
      }
    };
  });
  await p.goto(base);
  await ready();
  const disabled = await p.evaluate(() => {
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }));
    document.querySelector('#wardrobe').click();
    return [document.querySelector('#pick').disabled, document.querySelector('#wear').disabled];
  });
  assert.deepEqual(disabled, [true, true]);
  await wait(() => held.some((data) => JSON.parse(data).type === 'notice'));
  await p.evaluate(() => release());
  await wait(() => !document.querySelector('#wear').disabled);
  await tap('[data-choice=beret]');
  await tap('#wear');
  await wait(() => snap.me.look?.hat === 'beret');
  assert.equal(await p.evaluate(() => snap.me.bag.sunberry), 1);
  assert.deepEqual(errors, []);
  console.log(
    'Held pickup receipt: Wardrobe remained accessible, Wear waited, one wearable change and one berry.',
  );
} finally {
  await browser.close();
  await app.close();
}
