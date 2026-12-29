import { dist, limit, edge, stationFor } from "./station.js";
import { species, attackFor } from "./bestiary.js";
import { ruleFor } from "./rules.js";
import { lure } from "./devices.js";
import { hurt } from "./combat.js";
const arrivals = [
  [-8.3, -2],
  [8.35, 2.3],
  [-3, -4.5],
  [3.5, 4.45],
  [7.9, -3.7],
  [-6.6, 3.8],
];

export function hatch(s, kind, x, z, boss = false) {
  const e = {
    id: ++s.serial,
    kind,
    boss,
    hp: species[kind].hp,
    x,
    z,
    mode: "drift",
    t: 0,
    turn: 0,
    aimX: 0,
    aimZ: 1,
  };
  s.enemies.push(e);
  return e;
}
function spawn(s, count) {
  const { waves, guardian } = stationFor(s.line);
  const wave = waves[s.lit];
  if (s.enemies.length < Math.min(9, 2 + count + s.lit)) {
    const finale = !s.duel && guardian && s.lit === waves.length - 1;
    const boss = finale && s.waveIndex === 0;
    const index = s.waveIndex - (finale ? 1 : 0);
    const kind = boss ? guardian.kind : wave[index % wave.length];
    const [x, z] = boss
      ? [guardian.x, guardian.z]
      : arrivals[s.number++ % arrivals.length];
    s.waveIndex++;
    hatch(s, kind, x, z, !!boss);
  }
  s.spawn = Math.max(1.6, 3.35 - 0.43 * s.lit) * ruleFor(s.rule).spawn;
}

function approach(s, e, target, move, dt) {
  const d = dist(e, target),
    dx = (target.x - e.x) / (d || 1),
    dz = (target.z - e.z) / (d || 1);
  e.aimX = dx;
  e.aimZ = d ? dz : 1;
  if (d <= move.range) {
    e.mode = "warn";
    e.t = move.windup;
    if (move.lock)
      e.track =
        target.kind === "double"
          ? null
          : (s.crew?.find((a) => a.p === target)?.slot ?? 0);
    const mark = move.at === "self" ? e : target;
    e.markX = mark.x;
    e.markZ = mark.z;
    return;
  }
  const speed = species[e.kind].speed,
    flutter = Math.sin(s.clock * 2.6 + e.id) * 0.32;
  e.x += (dx * speed - dz * flutter) * dt;
  e.z += (dz * speed + dx * flutter) * dt;
}
function rest(e, move) {
  e.mode = "rest";
  e.t = move.rest;
  e.turn = (e.turn ?? 0) + 1;
}
export function moths(s, dt, players = [s.p]) {
  s.spawn -= dt;
  if (s.spawn <= 0) spawn(s, players.length);
  for (const e of s.enemies) {
    const move = attackFor(e);
    e.t -= dt;
    if (e.mode === "drift") {
      const target =
        lure(e, players) ??
        players.reduce(
          (best, p) =>
            p.hp > 0 && (!best || dist(p, e) < dist(best, e)) ? p : best,
          null,
        );
      if (target) approach(s, e, target, move, dt);
    } else if (
      e.mode === "warn" &&
      move.lock &&
      e.t > move.lock &&
      e.track != null
    ) {
      // Seat ids survive host handoff. Freeze the last honest mark if the target leaves.
      const p = s.crew ? s.crew.find((a) => a.slot === e.track)?.p : s.p;
      if (p?.hp > 0) {
        e.markX = p.x;
        e.markZ = p.z;
      } else e.track = null;
    } else if (e.mode === "warn" && e.t <= 0) {
      if (move.shape === "disc") {
        const spot = { x: e.markX, z: e.markZ };
        for (const p of players) {
          const d = dist(p, spot);
          if (d >= (move.inner ?? 0) && d < move.radius) hurt(s, p, e);
        }
        s.effects.push({
          id: ++s.serial,
          ...spot,
          life: 0.32,
          radius: move.radius,
          color: 0xff694c,
        });
        s.events.push("flare");
        rest(e, move);
      } else {
        e.mode = "lunge";
        e.t = move.duration;
      }
    } else if (e.mode === "lunge") {
      const step = (Math.min(dt, e.t + dt) * move.distance) / move.duration;
      e.x += e.aimX * step;
      e.z += e.aimZ * step;
      for (const p of players) if (dist(p, e) < move.radius) hurt(s, p, e);
      if (e.t <= 0) rest(e, move);
    } else if (e.mode === "rest" && e.t <= 0) e.mode = "drift";
    e.x = limit(e.x, -edge.x, edge.x);
    e.z = limit(e.z, -edge.z, edge.z);
  }
  if (s.enemies.some((e) => e.hp <= 0))
    s.enemies = s.enemies.filter((e) => e.hp > 0);
}
