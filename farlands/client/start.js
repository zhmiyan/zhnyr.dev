import { timeOfDay } from '../world/village.js';
import { vale } from '../content/vale.js';
import { validate } from '../core/harvest.js';
import { interfaceFor } from './hud.js';
import { bind } from './controls.js';
import { createView } from './view.js';
import { predictor } from './predict.js';
import { peers } from './peers.js';
import { connect } from './session.js';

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
  const book = validate(vale),
    view = createView($('field'), book);
  if (!view)
    return fail(
      'This valley needs WebGL 2. Enable hardware acceleration or try a different browser.',
    );
  const response = await fetch('./session', { method: 'POST', signal: AbortSignal.timeout(12000) });
  if (!response.ok) return fail('The valley is unavailable. Please try again in a moment.');
  let receivedAt = 0;
  let state,
    local,
    remote,
    last = 0,
    running = false,
    paused = true,
    request = null,
    frameID;
  const ui = interfaceFor(book, act, view.world, view.preview, view.sketch);
  const controls = bind(view.canvas, {
    ...ui,
    drive: (axis) => {
      if (!paused) local.input(axis, performance.now());
    },
  });
  ui.setClear(controls.clear);
  // The movement timer is independent of frame rate. Do not let a slow draw postpone a stop or a pickup.
  const timer = setInterval(() => {
    if (!paused && !document.hidden) controls.motion();
  }, 25);
  function pause(message) {
    paused = true;
    local?.halt();
    ui.waiting({ type: 'offline' });
    controls.clear();
    $('connection').textContent = message;
    $('connection').hidden = false;
  }
  function finish(message) {
    paused = true;
    running = false;
    clearInterval(timer);
    cancelAnimationFrame(frameID);
    connection.stop();
    controls.clear();
    if (message) fail(message);
  }
  function act(command) {
    if (paused || !state || request) return;
    // TCP preserves this order. The server resolves interaction range after the final walk slice.
    local.beforeAction(performance.now());
    if (connection.send(command)) {
      request = command;
      ui.waiting(request);
    }
  }
  const connection = connect({
    onFail: finish,
    onPause: pause,
    onLatency: (ms) => {
      $('network').textContent = `Round trip · ${ms} ms`;
    },
    onState(packet, now, fresh) {
      if (fresh) {
        local = predictor(view.world, connection.send, connection.online);
        remote = peers();
        request = null;
        ui.waiting(null);
      }
      view.world.applyPlots(packet.plots);
      if (!local.accept(packet, now)) return;
      if (paused) {
        controls.clear();
        ui.waiting(request);
      }
      paused = false;
      $('connection').hidden = true;
      state = packet;
      receivedAt = now;
      remote.push(packet, now);
      ui.refresh(packet, local.position());
      if (!running) {
        running = true;
        frameID = requestAnimationFrame(frame);
      }
    },
    onEvent(packet) {
      const previous = request;
      request = null;
      ui.waiting(null);
      ui.event(packet, previous);
      if (state) ui.target(local.position());
    },
  });
  view.canvas.addEventListener('webglcontextlost', () =>
    finish('Graphics paused. Reopen your saved trail.'),
  );
  function frame() {
    if (!running) return;
    // Keep the network running behind the journal but avoid drawing an obscured world at full rate.
    if ($('bag').open && performance.now() - last < 180) {
      frameID = requestAnimationFrame(frame);
      return;
    }
    const time = performance.now(),
      dt = Math.min(0.15, (time - last) * 0.001);
    last = time;
    try {
      if (!paused) controls.turn(dt);
      const pose = local.sample(time);
      const visible = {
        ...state,
        now: state.now + Math.max(0, time - receivedAt),
        skyTime: state.skyTime + Math.max(0, time - receivedAt),
        me: { ...state.me, pos: pose.pos },
        angle: pose.angle,
        moving: pose.moving,
        others: remote.sample(time),
      };
      // The instrument has its own backdrop and is driven by live snapshots.
      // No world frames while turning a channel; do not pause the room clock.
      if ($('bag').open && !$('quarry').hidden) {
        connection.painted();
        frameID = requestAnimationFrame(frame);
        return;
      }
      // A full-screen chart needs position, time and nearby peers, not the 3D framebuffer.
      // Leave input, prediction, heartbeat and room snapshots alive while it is open.
      if ($('bag').open && !$('atlas').hidden) {
        ui.route(visible);
        ui.readMap(visible, controls.state.yaw, timeOfDay(visible.skyTime, book.cycleMs));
        connection.painted();
        frameID = requestAnimationFrame(frame);
        return;
      }
      const info = view.draw(
        visible,
        controls.state,
        dt,
        time,
        ui.target(local.position()),
        ui.reach(time),
        ui.route(visible),
      );
      ui.draw(info, info.yaw, visible);
      document.body.dataset.camera = info.first ? 'first' : 'third';
      if ($('hud').hidden) {
        $('hud').hidden = false;
        $('loading').hidden = true;
        document.body.dataset.ready = 'yes';
      } else connection.painted();
      frameID = requestAnimationFrame(frame);
    } catch (error) {
      console.error(error);
      finish('The valley could not render. Try a reload.');
    }
  }
  window.addEventListener('pagehide', () => {
    controls.clear();
    finish();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
}
start().catch((error) => {
  console.error(error);
  fail('Unable to open the valley. Check your connection and graphics settings.');
});
