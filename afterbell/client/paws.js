import { lines, edge, limit, dist } from "../game/station.js";
import { currentClue } from "../game/club.js";
// This visitor is not the station's waiting passenger. Only the lit clue accepts actions.
export function partner(s) {
  if (!s.job) return null;
  const pet = lines[s.job.id].stray,
    clue = currentClue(s);
  if (["boarding", "won"].includes(s.phase))
    return clue ? null : { pet, mode: "riding" };
  if (clue) return { pet, mode: "leading", point: clue };
  const p = s.p;
  return {
    pet,
    mode: "following",
    point: {
      x: limit(p.x - 0.92, -edge.x, edge.x),
      z: limit(p.z - 0.55, -edge.z, edge.z),
    },
  };
}

export function tracks() {
  let last = null,
    clock = 0,
    steps = [],
    side = 1,
    line;
  return (s) => {
    const { x, z } = s.p;
    const step = last ? dist(last, s.p) : 0;
    if (!last || line !== s.line || clock > s.clock || step > 2.4) {
      steps = [];
      last = { x, z };
    } else if (step >= 0.68) {
      side = -side;
      const dx = (x - last.x) / step,
        dz = (z - last.z) / step;
      steps.push({
        x: last.x + side * 0.13 * dz,
        z: last.z - side * 0.13 * dx,
        angle: Math.atan2(dx, -dz),
        at: s.clock,
      });
      last = { x, z };
    }
    clock = s.clock;
    line = s.line;
    while (steps.length > 8 || (steps.length && clock - steps[0].at > 1.25))
      steps.shift();
    return steps;
  };
}

// In station units, so both views face each print in the direction of travel.
const pads = [
  [0, 0.065, 0.132],
  [-0.165, -0.058, 0.052],
  [-0.065, -0.157, 0.061],
  [0.065, -0.157, 0.061],
  [0.165, -0.058, 0.052],
];
export function footprint(step, now, still, stamp) {
  const c = Math.cos(step.angle),
    s = Math.sin(step.angle),
    size = still ? 1 : Math.max(0.4, 1 - (now - step.at) * 0.48);
  for (const [x, z, r] of pads)
    stamp(
      step.x + size * (x * c - z * s),
      step.z + size * (x * s + z * c),
      r * size,
    );
}

// The paper cat is shorter. Keep the clue tag above its ears, below the bell one row back.
export const clueHeight = (mode) => (mode === "paper" ? 1.25 : 1.8);
