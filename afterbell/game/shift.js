import { stationFor, edge, gate, dist, limit } from "./station.js";
import { catchBand } from "./pulse.js";
import { swat, moths } from "./moths.js";
import { outfit, equip } from "./loadout.js";
import { collect } from "./fares.js";
export function newShift({ role = "keeper", line = "mothline" } = {}) {
  return {
    phase: "play",
    line: stationFor(line).id,
    beat: 0,
    p: {
      x: 0,
      z: 3.3,
      fx: 0,
      fz: -1,
      ...outfit(role),
      dash: 0,
      cool: 0,
      guard: 0,
      swing: 0,
      rest: 0,
    },
    serial: 0,
    fares: 0,
    drops: [],
    rings: [],
    enemies: [],
    effects: [],
    clock: 0,
    nextRing: 0.8,
    spawn: 2.3,
    number: 0,
    lit: 0,
    note: false,
    caught: 0,
    swats: 0,
    kit: null,
    gear: [],
    train: 0,
    events: [],
  };
}
export function choose(s, id) {
  if (s.phase !== "choice" || !equip(s, id)) return false;
  s.kit = id;
  s.phase = "play";
  s.events.push("equip");
  return true;
}
function delivery(s) {
  const { route } = stationFor(s.line);
  const bell = route[s.lit];
  if (!bell || !s.note || dist(s.p, bell) > 1.15) return;
  s.note = false;
  s.lit++;
  s.fares += 2;
  s.p.hp = Math.min(s.p.stats.maxHp, s.p.hp + 1);
  s.enemies.length = 0;
  s.rings.length = 0;
  s.nextRing = 0.65;
  s.spawn = 1.7;
  s.events.push("bell");
  if (s.lit === 1) s.phase = "choice";
  else if (s.lit === 2 && s.lit < route.length) s.phase = "shop";
  else if (s.lit === route.length) {
    s.phase = "boarding";
    s.events.push("tram");
  }
}
export function tick(s, i = {}, dt = 1 / 60) {
  if (!["play", "boarding"].includes(s.phase)) return;
  const p = s.p;
  s.clock += dt;
  const was = { x: p.x, z: p.z },
    level = stationFor(s.line);
  let x = Number(i.x) || 0,
    z = Number(i.z) || 0;
  const len = Math.hypot(x, z);
  if (len > 1) {
    x /= len;
    z /= len;
  }
  p.cool = Math.max(0, p.cool - dt);
  p.guard = Math.max(0, p.guard - dt);
  if (i.dash && p.cool <= 0) {
    if (len > 0.05) {
      p.fx = x / Math.min(1, len);
      p.fz = z / Math.min(1, len);
    }
    p.dash = 0.22;
    p.cool = p.stats.cool;
    s.events.push("dash");
  }
  const fast = p.dash > 0;
  if (!fast && len > 0.05) {
    p.fx = x / Math.min(1, len);
    p.fz = z / Math.min(1, len);
  }
  const mx = fast ? p.fx * 13.8 : x * p.stats.speed,
    mz = fast ? p.fz * 13.8 : z * p.stats.speed;
  p.x = limit(p.x + dt * mx, -edge.x, edge.x);
  p.z = limit(p.z + dt * mz, -edge.z, edge.z);
  p.dash = Math.max(0, p.dash - dt);
  if (s.phase === "boarding") {
    s.train = Math.min(1, s.train + dt / 0.95);
    if (s.train === 1 && dist(p, gate) < 1.15) {
      s.phase = "won";
      s.events.push("win");
    }
    return;
  }
  s.nextRing -= dt;
  if (s.nextRing <= 0) {
    const source = level.sources[s.beat % level.sources.length];
    s.rings.push({ id: ++s.serial, ...source, r: 0.18, spent: false });
    s.nextRing += Math.max(
      0.85,
      level.beats[s.beat % level.beats.length] - 0.15 * s.lit,
    );
    s.beat++;
    s.events.push("pulse");
  }
  for (const r of s.rings) {
    const prev = r.r;
    const source = r.x === undefined ? level.sources[0] : r;
    r.r += dt * (level.speed + s.lit * 0.28);
    if (
      !r.spent &&
      !s.note &&
      catchBand(dist(was, source), dist(p, source), prev, r.r, fast)
    ) {
      r.spent = true;
      s.note = true;
      s.caught++;
      s.events.push("catch");
    }
  }
  s.rings = s.rings.filter((r) => r.r < 15);
  delivery(s);
  if (s.phase !== "play") return;
  swat(s, Boolean(i.swing), dt);
  moths(s, dt);
  collect(s);
  s.effects = s.effects.filter((e) => (e.life -= dt) > 0);
  if (p.hp <= 0) {
    s.phase = "lost";
    s.events.push("lose");
  }
}
