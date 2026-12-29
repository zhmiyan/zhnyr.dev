import { batchMs, maxMs, maxSpans, integrate } from '../core/walk.js';
import { distance } from '../core/harvest.js';
const idle = { x: 0, z: 0 };
const quantize = (n) => Math.max(-1, Math.min(1, Math.round(n * 1000) / 1000));
const active = ({ x, z }) => !!(x || z);

// One predictor per connection. There are three distinct positions: confirmed (packet),
// simulated (pos, used for targeting), and cosmetic (sample, used by the camera).
export function predictor(map, send, online = () => true) {
  let pos,
    angle = 0,
    axis = idle,
    moving = false,
    seq = 0,
    ack = 0,
    last = 0,
    received = 0;
  let unsent = [],
    duration = 0,
    offset = null;
  const queue = [];
  function flush(stop = false) {
    if (!unsent.length && !stop) return;
    if (queue.length >= 64) return;
    const packet = { type: 'walk', seq: ++seq, spans: unsent, stop };
    unsent = [];
    duration = 0;
    if (send(packet) === false) {
      seq--;
      halt();
      return;
    }
    queue.push(packet);
  }
  function halt() {
    // Never manufacture a stop sequence on a dead transport. Discard the unsent tail;
    // an intact link will reconcile on the next snapshot, a new link starts at ack zero.
    axis = idle;
    moving = false;
    duration = 0;
    unsent = [];
    offset = null;
  }
  function advance(now) {
    if (!pos) return;
    // CLOSING can precede the close event by several frames. Don't integrate
    // an unsendable step into the camera or map while waiting for the event.
    if (!online()) return halt();
    const at = Math.max(last, Math.floor(now));
    let ms = Math.min(maxMs, at - last);
    last = at;
    if (!active(axis)) return;
    if (at - received > 1500 || queue.length >= 62) {
      axis = idle;
      moving = false;
      flush(true);
      return;
    }
    while (ms > 0) {
      const part = Math.min(ms, maxMs - duration);
      const span = [axis.x, axis.z, part];
      const step = integrate(map, pos, [span]);
      pos = step.pos;
      moving = step.moved;
      angle = step.angle ?? angle;
      unsent.push(span);
      duration += part;
      ms -= part;
      if (duration >= batchMs || unsent.length >= maxSpans) flush();
    }
  }
  function input(direction, now) {
    advance(now);
    if (!pos || !online() || now - received > 1500 || queue.length >= 62) return;
    const next = { x: quantize(direction.x), z: quantize(direction.z) };
    if (active(axis) && !active(next)) {
      moving = false;
      flush(true);
    }
    axis = next;
  }
  function display(now) {
    if (!offset) return pos;
    const f = Math.exp(-Math.max(now - offset.at, 0) / 46);
    if (f < 0.003) {
      offset = null;
      return pos;
    }
    const x = pos.x + offset.x * f,
      z = pos.z + offset.z * f;
    if (!map.canStand(x, z)) {
      offset = null;
      return pos;
    }
    return { x, z };
  }
  function accept(state, now) {
    if (state.ack < ack || state.ack > seq) return false;
    if (!pos) {
      pos = state.me.pos;
      angle = state.angle;
      last = Math.floor(now);
    }
    advance(now);
    received = now;
    ack = state.ack;
    while (queue.length && queue[0].seq <= ack) queue.shift();
    // Replay only unacknowledged slices, including the not-yet-sent fraction of a batch.
    let replay = state.me.pos,
      heading = state.angle;
    for (const spans of [...queue.map((m) => m.spans), unsent]) {
      const s = integrate(map, replay, spans);
      replay = s.pos;
      heading = s.angle ?? heading;
    }
    if (distance(replay, pos) > 1e-7) {
      const previous = display(now);
      offset =
        distance(replay, previous) < 0.64
          ? { x: previous.x - replay.x, z: previous.z - replay.z, at: now }
          : null;
    }
    pos = replay;
    angle = heading;
    return true;
  }
  return {
    input,
    accept,
    advance,
    halt,
    position: () => pos,
    pending: () => queue.length,
    beforeAction(now) {
      advance(now);
      flush();
    },
    sample(now) {
      advance(now);
      return { pos: display(now), angle, moving };
    },
  };
}
