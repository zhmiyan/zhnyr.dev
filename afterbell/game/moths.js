import { dist, limit, edge } from "./station.js";
import { dropLoot } from "./fares.js";
const arrivals = [
  [-8.3, -2],
  [8.35, 2.3],
  [-3, -4.5],
  [3.5, 4.45],
  [7.9, -3.7],
  [-6.6, 3.8],
];
export function moths(s, dt, players = [s.p]) {
  s.spawn -= dt;
  if (s.spawn <= 0) {
    const [x, z] = arrivals[s.number++ % arrivals.length];
    if (s.enemies.length < Math.min(9, 2 + players.length + s.lit))
      s.enemies.push({
        id: ++s.serial,
        x,
        z,
        hp: s.lit > 0 && s.number % 3 === 0 ? 2 : 1,
        kind: s.lit > 0 && s.number % 3 === 0 ? "velvet" : "ink",
        mode: "drift",
        t: 0,
        aimX: 0,
        aimZ: 1,
      });
    s.spawn = 3.35 - 0.43 * s.lit;
  }
  for (const e of s.enemies) {
    e.t -= dt;
    const target = players.reduce(
      (best, p) =>
        p.hp > 0 && (!best || dist(p, e) < dist(best, e)) ? p : best,
      null,
    );
    if (!target) continue;
    let d = dist(e, target);
    let dx = (target.x - e.x) / (d || 1),
      dz = (target.z - e.z) / (d || 1);
    if (e.mode === "drift") {
      if (d < 1.55) {
        e.mode = "warn";
        e.t = 0.65;
        e.aimX = dx;
        e.aimZ = dz;
      } else {
        const speed = e.kind === "velvet" ? 1.35 : 1.68,
          flutter = Math.sin(s.clock * 2.6 + e.id) * 0.32;
        e.x += (dx * speed - dz * flutter) * dt;
        e.z += (dz * speed + dx * flutter) * dt;
      }
    } else if (e.mode === "warn" && e.t <= 0) {
      e.mode = "lunge";
      e.t = 0.23;
    } else if (e.mode === "lunge") {
      e.x += e.aimX * 5.8 * dt;
      e.z += e.aimZ * 5.8 * dt;
      for (const p of players) {
        if (p.hp > 0 && dist(p, e) < 0.84 && p.guard <= 0 && p.dash <= 0) {
          p.hp = Math.max(0, p.hp - 1);
          p.guard = p.stats.guard;
          s.events.push("hurt");
        }
      }
      if (e.t <= 0) {
        e.mode = "rest";
        e.t = 0.65;
      }
    } else if (e.mode === "rest" && e.t <= 0) e.mode = "drift";
    e.x = limit(e.x, -edge.x, edge.x);
    e.z = limit(e.z, -edge.z, edge.z);
  }
}
export function swat(s, pressed, dt, p = s.p) {
  p.rest = Math.max(0, p.rest - dt);
  if (pressed && p.rest <= 0 && !p.dash) {
    p.swing = 0.34;
    p.rest = p.stats.recovery;
    const near = s.enemies
      .filter((e) => dist(e, p) < 2.6)
      .sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (near) {
      const d = dist(near, p) || 1;
      p.fx = (near.x - p.x) / d;
      p.fz = (near.z - p.z) / d;
    }
    p.sx = p.fx;
    p.sz = p.fz;
    s.events.push("swing");
  }
  const before = p.swing;
  p.swing = Math.max(0, p.swing - dt);
  if (before > 0.235 && p.swing <= 0.235) {
    for (const e of s.enemies) {
      const x = e.x - p.x,
        z = e.z - p.z,
        d = Math.hypot(x, z),
        reach = p.stats.reach;
      if (d > reach || (d > 0.6 && (x * p.sx + z * p.sz) / d < -0.12)) continue;
      e.hp--;
      s.effects.push({ id: ++s.serial, x: e.x, z: e.z, life: 0.32 });
      if (e.hp > 0) {
        e.x += (x / (d || 1)) * 0.65;
        e.z += (z / (d || 1)) * 0.65;
        e.mode = "rest";
        e.t = 0.55;
      } else {
        s.swats++;
        dropLoot(s, e);
      }
      s.events.push("swat");
    }
    s.enemies = s.enemies.filter((e) => e.hp > 0);
  }
}
