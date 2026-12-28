import { moves, ground, tracks } from '../content/derby.js';
import { lookup, check } from './rules.js';
export const tank = 4,
  startEnergy = 2;
export function stride(tile, move, energy, rival) {
  const step = lookup(moves, move),
    land = lookup(ground, tile);
  check(energy + step.energy >= 0, 'Save up two energy to dash.');
  const draft = move === 'g' && rival === 'd';
  return {
    meters: step.meters + (land.boost[move] ?? 0) + (draft ? 2 : 0),
    energy: Math.min(tank, energy + step.energy),
    draft,
  };
}
// Simultaneous turns: both projections use the same two revealed moves. Never trust a supplied score.
export function runPlan(course, plan, other) {
  const { route } = lookup(tracks, course);
  check(
    typeof plan === 'string' &&
      typeof other === 'string' &&
      plan.length === other.length &&
      plan.length <= route.length,
  );
  let energy = startEnergy,
    meters = 0;
  const splits = [];
  for (let k = 0; k < plan.length; k++) {
    const step = stride(route[k], plan[k], energy, other[k]);
    energy = step.energy;
    meters += step.meters;
    splits.push({ ...step, total: meters, move: plan[k] });
  }
  return { energy, meters, splits };
}
