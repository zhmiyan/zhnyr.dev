import { integrate, validWalk } from '../core/walk.js';

// A connection starts with zero travel allowance. Brief batching and jitter can catch up,
// but idle time cannot be banked for a sprint. Only monotonic server time refills credit.
export function stride(now) {
  return { ack: 0, credit: 0, last: Math.floor(now), until: 0 };
}
export function walk(map, actor, command, now) {
  const s = actor.stride;
  if (!validWalk(command, s.ack)) return false;
  const at = Math.max(s.last, Math.floor(now));
  const available = Math.min(160, s.credit + at - s.last);
  const state = integrate(map, actor.player.pos, command.spans, available);
  s.last = at;
  s.credit = available - state.used;
  s.ack = command.seq;
  s.until = at + 160;
  actor.player.pos = state.pos;
  actor.moving = !command.stop && state.moved;
  if (state.angle !== undefined) actor.angle = state.angle;
  return true;
}
