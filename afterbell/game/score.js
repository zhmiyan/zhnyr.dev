import { stationFor } from "./station.js";
import { ruleFor } from "./rules.js";

// Catches, defeats and bells link into one shared chain; a hurt keeper breaks it.
export const chainWindow = 9,
  linkSize = 4,
  chainCap = 4,
  boardBonus = 500,
  guardianBonus = 500;
export const multiplier = (s) =>
  Math.min(chainCap, 1 + Math.floor(s.chain / linkSize));
const rate = (s) => ruleFor(s.rule).score;
export function award(s, base, link = true) {
  const was = multiplier(s),
    points = Math.round(base * was * rate(s));
  s.score += points;
  if (link) {
    s.chain++;
    s.chainLeft = chainWindow;
    s.bestChain = Math.max(s.bestChain, s.chain);
    if (multiplier(s) > was) s.events.push("combo");
  }
  return points;
}
export function breakChain(s) {
  s.chain = 0;
  s.chainLeft = 0;
}
export function tickChain(s, dt) {
  if (s.chain > 0 && (s.chainLeft -= dt) <= 0) breakChain(s);
}
// Boarding is paid once: a flat bonus plus the time left before one and a half par.
export function finish(s) {
  const left = Math.max(0, stationFor(s.line).par * 1.5 - s.clock);
  const board = Math.round(boardBonus * rate(s)),
    time = Math.round(left * 20 * rate(s));
  s.result = { board, time };
  s.score += board + time;
}
