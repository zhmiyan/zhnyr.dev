import { stationFor, edge, gate, dist, limit } from "./station.js";
import { onCatch, onBell } from "./workshop.js";
import { devices } from "./devices.js";
import { wind, bellSeconds, collectSand, closeLeg } from "./overtime.js";
import { linkLights } from "./fireflies.js";
import { follow } from "./club.js";
import { unmask, guardian, exposed, curtainDown } from "./duel.js";
import { dispatch, deliverMail } from "./post.js";
import { meetStray, settleStray } from "./rescue.js";
import { stepSkill, tendFires } from "./skills.js";
import { catchBand } from "./pulse.js";
import { swat, dashStrike } from "./combat.js";
import { moths } from "./moths.js";
import { outfit, equip, upgrades } from "./loadout.js";
import { collect } from "./fares.js";
import { award, finish, tickChain } from "./score.js";
import { ruleFor, timeLimit } from "./rules.js";
function makeKeeperState(role) {
  return {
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
    skillCool: 0,
    haste: 0,
  };
}
export function newShift({ role = "keeper", line = "mothline", rule } = {}) {
  const level = stationFor(line),
    night = ruleFor(rule);
  return {
    phase: "play",
    line: level.id,
    ...(level.lanterns ? { lamps: { first: null, until: 0, lit: false } } : {}),
    rule: night.id,
    deadline: timeLimit(level, night),
    expired: false,
    rescue: level.stray ? { lead: null, safe: false } : null,
    legCatches: 0,
    score: 0,
    chain: 0,
    chainLeft: 0,
    bestChain: 0,
    result: null,
    legKills: 0,
    beat: 0,
    p: makeKeeperState(role),
    serial: 0,
    fares: 0,
    drops: [],
    rings: [],
    enemies: [],
    effects: [],
    clock: 0,
    nextRing: 0.8,
    spawn: 2.3 * night.spawn,
    number: 0,
    waveIndex: 0,
    lit: 0,
    note: false,
    caught: 0,
    swats: 0,
    hits: 0,
    guardianDefeated: false,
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
function delivery(s, a) {
  if (s.duel && !guardian(s)?.masked) return;
  const { route } = stationFor(s.line);
  const bell = route[s.lit];
  if (!bell || !a.note || dist(a.p, bell) > 1.15) return;
  a.note = false;
  s.lit++;
  if (s.run) wind(s, bellSeconds);
  if (s.lit === 1 && s.lit < route.length) dispatch(s);
  s.fares += 2;
  settleStray(s);
  award(s, 250);
  a.p.hp = Math.min(a.p.stats.maxHp, a.p.hp + 1);
  if (s.duel) unmask(s);
  else s.enemies.length = 0;
  s.rings.length = 0;
  s.effects.length = 0;
  s.nextRing = 0.65;
  s.spawn =
    !s.duel && s.lit === route.length - 1 && stationFor(s.line).guardian
      ? 0
      : 1.7 * ruleFor(s.rule).spawn;
  s.legCatches = 0;
  s.waveIndex = 0;
  s.legKills = 0;
  if (a.p.stats.encore) {
    for (const ally of s.crew ?? [s]) ally.p.skillCool = 0;
    s.events.push("encore");
  }
  for (const ally of s.crew ?? [s]) onBell(ally.p);
  s.events.push("bell");
  if (s.lit === route.length) {
    s.phase = "boarding";
    s.events.push("tram");
  } else if (s.lit === 1 && s.gear.length < Object.keys(upgrades).length)
    s.phase = "choice";
  else if (s.lit === 2) s.phase = "shop";
}
// Both runtimes use exactly one world step per tick, regardless of crew size.
function walk(s, p, i, dt, carry, loaded) {
  const was = { x: p.x, z: p.z };
  let x = Number(i.x) || 0,
    z = Number(i.z) || 0;
  const len = Math.hypot(x, z);
  if (len > 1) {
    x /= len;
    z /= len;
  }
  p.cool = Math.max(0, p.cool - dt * (loaded && p.stats.buckle ? 1.5 : 1));
  p.guard = Math.max(0, p.guard - dt);
  if (i.dash && p.cool <= 0) {
    if (len > 0.05) {
      p.fx = x / Math.min(1, len);
      p.fz = z / Math.min(1, len);
    }
    if (p.stats.gyro) p.rest = 0;
    p.dash = 0.22;
    if (p.stats.comet) p.trail = [];
    p.cool = p.stats.cool;
    s.events.push("dash");
  }
  const fast = p.dash > 0;
  if (!fast && len > 0.05) {
    p.fx = x / Math.min(1, len);
    p.fz = z / Math.min(1, len);
  }
  const pace = p.stats.speed * (p.haste > 0 ? 1.45 : 1) * carry;
  const mx = fast ? p.fx * 13.8 : x * pace,
    mz = fast ? p.fz * 13.8 : z * pace;
  p.x = limit(p.x + dt * mx, -edge.x, edge.x);
  p.z = limit(p.z + dt * mz, -edge.z, edge.z);
  p.dash = Math.max(0, p.dash - dt);
  if (fast && p.stats.comet && s.phase === "play") dashStrike(s, p);
  return { was, fast };
}
function advance(s, actors, inputs, dt) {
  if (!["play", "boarding"].includes(s.phase)) return;
  s.clock += dt;
  tickChain(s, dt);
  if (s.deadline && s.clock >= s.deadline - 1e-9) {
    s.clock = s.deadline;
    s.expired = true;
    s.phase = "lost";
    s.events.push("lose");
    return;
  }
  const night = ruleFor(s.rule);
  const level = stationFor(s.line),
    live = actors.filter((a) => a.p.hp > 0);
  if (!live.length) {
    s.phase = "lost";
    s.events.push("lose");
    return;
  }
  const bodies = live.map((a) => a.p);
  for (const a of live)
    stepSkill(s, a.p, bodies, inputs[a.slot]?.skill === true, dt);
  tendFires(s, actors, dt);
  const motions = live.map((a) =>
    walk(s, a.p, inputs[a.slot] || {}, dt, a.note ? night.carry : 1, a.note),
  );
  for (const a of actors) {
    if (a.p.hp > 0) continue;
    a.note = false;
    a.help = live.some((b) => dist(b.p, a.p) < 1.4) ? (a.help || 0) + dt : 0;
    if (a.help >= 0.85) {
      a.help = 0;
      a.p.hp = Math.min(2, a.p.stats.maxHp);
      a.p.guard = 2;
      s.events.push("revive");
    }
  }
  devices(s, actors);
  if (curtainDown(s, actors)) return;
  if (s.phase === "boarding") {
    s.train = Math.min(1, s.train + dt / 0.95);
    if (s.train === 1 && live.every((a) => dist(a.p, gate) < 1.15)) {
      s.phase = "won";
      finish(s);
      if (s.run) closeLeg(s);
      s.events.push("win");
    }
    return;
  }
  if (!exposed(s)) s.nextRing -= dt;
  if (s.nextRing <= 0) {
    const sources = level.duet
      ? level.sources
      : [level.sources[s.beat % level.sources.length]];
    for (const source of sources)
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
    r.r += dt * (level.speed + s.lit * 0.28) * night.speed;
    for (let k = 0; k < live.length && !r.spent; k++) {
      const a = live[k],
        m = motions[k];
      if (
        !a.note &&
        catchBand(dist(m.was, source), dist(a.p, source), prev, r.r, m.fast)
      ) {
        a.note = true;
        onCatch(a.p, s.lit);
        if (a.p.stats.fox) a.p.haste = Math.max(a.p.haste, a.p.stats.fox);
        if (a.p.stats.milk) a.p.guard = Math.max(a.p.guard, a.p.stats.milk);
        r.spent = true;
        s.caught++;
        // Repeated drops and revives should not create unlimited scoring catches.
        if (s.legCatches++ < 4) award(s, 100);
        s.events.push("catch");
      }
    }
  }
  s.rings = s.rings.filter((r) => r.r < 15);
  if (s.run) collectSand(s, live);
  if (s.lamps) linkLights(s, level.lanterns, live);
  meetStray(s, live, level.stray);
  deliverMail(s, live);
  for (const a of live) {
    const n = s.lit;
    delivery(s, a);
    if (s.lit !== n) return;
  }
  if (s.phase !== "play") return;
  for (const a of live) swat(s, !!inputs[a.slot]?.swing, dt, a.p);
  if (s.job) follow(s, live, motions);
  if (curtainDown(s, actors)) return;
  moths(s, dt, bodies);
  if (curtainDown(s, actors)) return;
  if (night.fragile)
    for (const a of live)
      if (a.note && a.p.hitAt === s.clock) {
        a.note = false;
        a.p.droppedAt = s.clock;
        s.events.push("fumble");
      }
  collect(s, bodies);
  s.effects = s.effects.filter((e) => (e.life -= dt) > 0);
  if (bodies.every((p) => p.hp <= 0)) {
    s.phase = "lost";
    s.events.push("lose");
  }
}
export function tick(s, i = {}, dt = 1 / 60) {
  const actor = { p: s.p, note: s.note, slot: 0 };
  advance(s, [actor], { 0: i }, dt);
  s.note = actor.note;
}
export function newCrew(line, seats, rule) {
  const s = newShift({ line, rule });
  const starts = [
    [-0.8, 3.3],
    [0.8, 3.3],
    [-1.5, 2.6],
    [1.5, 2.6],
  ];
  if (seats.length < 1 || seats.length > starts.length)
    throw Error("Crew size");
  s.crew = seats.map(({ slot, role }, i) => ({
    slot,
    note: false,
    help: 0,
    p: { ...makeKeeperState(role), x: starts[i][0], z: starts[i][1] },
  }));
  s.p = s.crew[0].p;
  return s;
}
export function tickCrew(s, inputs = {}, dt = 1 / 60) {
  advance(s, s.crew, inputs, dt);
}
export function seatView(s, slot) {
  const a = s.crew.find((v) => v.slot === slot);
  if (!a) return null;
  const { crew, p: ignored, note: oldNote, ...shared } = s;
  return {
    ...shared,
    events: [],
    p: a.p,
    note: a.note,
    peers: crew
      .filter((v) => v !== a)
      .map((v) => ({ slot: v.slot, p: v.p, note: v.note })),
    you: slot,
  };
}
