import { dist, lines } from "./station.js";
import { award } from "./score.js";
// The last shift is a separate service. Neither route cards nor the prize pool come from the browser in crew play.
export const firstStop = "mothline",
  lastStop = 6,
  bellSeconds = 3,
  sandSeconds = 5,
  sandRadius = 0.94;
const spot = (x, z) => ({ x, z });
export const sand = {
  mothline: spot(5.25, -3),
  exchange: spot(0, -0.25),
  glassroof: spot(-3.5, 0.25),
  pier: spot(7.5, 0.75),
  moonrail: spot(-2.5, -0.25),
  apricot: spot(-3.25, -3.5),
  kite: spot(6, 3),
  crown: spot(7.5, 3.25),
  theatre: spot(-6, 0),
  cloudpost: spot(-7.25, -1.5),
  lilypond: spot(-3.25, -3.5),
  grove: spot(0, -0.75),
};
export const opening = {
  key: "start",
  line: firstStop,
  rule: "standard",
  seconds: Math.ceil(lines[firstStop].par * 1.25),
  bonus: 0,
};
export function overtime(s, card = opening, previous) {
  s.deadline = card.seconds;
  s.run = {
    total: previous?.total ?? 0,
    log: previous?.log.slice() ?? [],
    used: previous
      ? [...previous.used, ...previous.offers.map((o) => o.line)]
      : [firstStop],
    card,
    offers: [],
    votes: {},
    banked: false,
    sand: false,
  };
  return s;
}
export function wind(s, seconds) {
  s.deadline += seconds;
  s.run.gain = { seconds, at: s.clock };
}
export function collectSand(s, live) {
  if (s.run.sand || s.phase !== "play") return;
  const at = sand[s.line];
  if (!at || !live.some((a) => a.p.hp > 0 && dist(at, a.p) <= sandRadius))
    return;
  s.run.sand = true;
  wind(s, sandSeconds);
  award(s, 250, false);
  s.events.push("sand");
}

export const risks = ["tide", "swarm", "cargo", "static"];
// Draw without replacement. Even the unchosen stop is retired for this shift.
function deals(run, random) {
  const pool = Object.keys(sand).filter((id) => !run.used.includes(id));
  const draw = () => pool.splice(Math.floor(random() * pool.length), 1)[0];
  const depth = run.log.length;
  const cruise = draw(),
    dare = draw();
  return [
    {
      key: "cruise",
      line: cruise,
      rule: "standard",
      seconds: Math.max(15, Math.ceil(lines[cruise].par * 1.2) - depth),
      bonus: 0,
    },
    {
      key: "dare",
      line: dare,
      rule: risks[Math.floor(random() * risks.length)],
      seconds: Math.max(11, Math.ceil(lines[dare].par * 0.84) - depth),
      bonus: 1000,
    },
  ];
}
export function closeLeg(s, random = Math.random) {
  const run = s.run;
  if (!run || s.phase !== "won" || run.log.some((row) => row.line === s.line))
    return;
  const score = s.score + run.card.bonus;
  run.total += score;
  run.log.push({
    line: s.line,
    key: run.card.key,
    rule: s.rule,
    score,
    ms: Math.round(s.clock * 1000),
    sand: run.sand,
    cat: !!s.rescue?.safe,
  });
  if (run.log.length >= lastStop) run.banked = true;
  else run.offers = deals(run, random);
}
export const choosing = (s) =>
  !!(s?.run && s.phase === "won" && !s.run.banked && s.run.offers.length === 2);
export function offer(s, key) {
  return choosing(s) ? s.run.offers.find((v) => v.key === key) : undefined;
}
export function bank(s) {
  if (!choosing(s)) return false;
  s.run.banked = true;
  s.run.offers = [];
  s.run.votes = {};
  return true;
}

// Signals are advisory. The server supplies the seat number and checks the last boarded stop.
export function signal(s, slot, key, stop) {
  if (
    !choosing(s) ||
    s.run.log.length !== stop ||
    !s.crew?.some((a) => a.slot === slot)
  )
    return false;
  if (key !== "bank" && !offer(s, key)) return false;
  if (s.run.votes[slot] === key) return false;
  s.run.votes[slot] = key;
  return true;
}
