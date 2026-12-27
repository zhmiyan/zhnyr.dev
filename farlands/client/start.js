import { vale } from '../content/vale.js';
import { validate } from '../core/harvest.js';
import { interfaceFor } from './hud.js';
import { bind } from './controls.js';
import { createView } from './view.js';

const $ = (id) => document.getElementById(id);
$('retry').onclick = () => location.reload();
function fail(message) {
  $('message').textContent = message;
  $('retry').hidden = false;
  $('loading').hidden = false;
  $('hud').hidden = true;
  $('bag').close();
  if (document.pointerLockElement) document.exitPointerLock();
  document.body.dataset.ready = 'no';
}
async function start() {
  const book = validate(vale);
  const view = createView($('field'), book);
  if (!view)
    return fail(
      'This valley needs WebGL 2. Enable hardware acceleration or try a different browser.',
    );
  let state,
    last = 0,
    painted = false,
    stopped = false,
    reason = 'The trail went quiet. Reconnect to your save.';
  const response = await fetch('./session', { method: 'POST', signal: AbortSignal.timeout(12000) });
  if (!response.ok) return fail('The valley is unavailable. Please try again in a moment.');
  const url = new URL('./socket', location.href);
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const socket = new WebSocket(url);
  const deadline = setTimeout(() => {
    if (!state) {
      reason = 'Connection timed out. Check cookies and retry.';
      socket.close();
    }
  }, 16000);
  const send = (message) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  };
  const ui = interfaceFor(book, send, view.sites),
    controls = bind(view.canvas, { send, ...ui });
  ui.setClear(controls.clear);
  view.canvas.addEventListener('webglcontextlost', () => {
    reason = 'Graphics paused. Reopen your saved trail.';
    socket.close();
  });
  socket.onclose = () => {
    clearTimeout(deadline);
    stopped = true;
    controls.clear();
    fail(reason);
  };
  socket.onmessage = (e) => {
    const packet = JSON.parse(e.data);
    if (packet.type === 'busy')
      reason = 'Your traveler is already here. Close the other tab before rejoining.';
    else if (packet.type === 'full') reason = 'The vale is full. Come back in a little while.';
    else if (packet.type === 'state') {
      if (!state) {
        clearTimeout(deadline);
        requestAnimationFrame(frame);
      }
      state = packet;
      ui.refresh(state);
    } else ui.event(packet);
  };
  function frame(time) {
    if (stopped) return;
    const dt = Math.min(0.15, (time - last) * 0.001);
    last = time;
    try {
      controls.turn(dt);
      const info = view.draw(state, controls.state, dt, time, ui.getTarget());
      ui.draw(info, controls.state.yaw);
      document.body.dataset.camera = info.first ? 'first' : 'third';
      if (!painted) {
        $('hud').hidden = false;
        $('loading').hidden = true;
        painted = true;
        document.body.dataset.ready = 'yes';
      }
      requestAnimationFrame(frame);
    } catch (error) {
      console.error(error);
      reason = 'The valley could not render. Try a reload.';
      socket.close();
    }
  }
  window.addEventListener('pagehide', () => socket.close());
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
}
start().catch((error) => {
  console.error(error);
  fail('Unable to open the valley. Check your connection and graphics settings.');
});
