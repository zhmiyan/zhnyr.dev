// Wire format: ordered [east, south, milliseconds] spans. Never a position or a client clock.
export const batchMs = 40,
  maxMs = 100,
  maxSpans = 12;
export function validWalk({ seq, spans, stop }, ack) {
  if (
    !Number.isSafeInteger(seq) ||
    seq !== ack + 1 ||
    typeof stop !== 'boolean' ||
    !Array.isArray(spans) ||
    spans.length > maxSpans ||
    (!spans.length && !stop)
  )
    return false;
  let total = 0;
  for (const span of spans) {
    if (!Array.isArray(span) || span.length !== 3) return false;
    const [x, z, ms] = span;
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(z) ||
      Math.abs(x) > 1 ||
      Math.abs(z) > 1 ||
      !Number.isInteger(ms) ||
      ms < 1
    )
      return false;
    total += ms;
  }
  return total <= maxMs;
}
// Collision uses the same axis order and small substeps on the server, in prediction and on replay.
export function integrate(map, from, spans, budget = maxMs) {
  let pos = from,
    used = 0,
    angle;
  for (const [x, z, duration] of spans) {
    let left = Math.min(duration, budget - used);
    if (left <= 0) break;
    used += left;
    if (x || z) angle = Math.atan2(-x, -z);
    while (left > 0) {
      const slice = Math.min(10, left);
      pos = map.step(pos, { x, z }, slice * 0.001);
      left -= slice;
    }
  }
  return { pos, angle, used, moved: from.x !== pos.x || from.z !== pos.z };
}
