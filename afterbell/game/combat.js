import { dist, limit, edge } from "./station.js";
import { dropLoot } from "./fares.js";
import { award, breakChain, guardianBonus } from "./score.js";
import { dropMail } from "./post.js";
import { loseEscort } from "./rescue.js";
import { species } from "./bestiary.js";

// Waiting in a corner for moths must not beat delivering notes.
export const killCap = 6;
export function hurt(s, p, foe) {
  if (p.hp <= 0 || p.guard > 0 || p.dash > 0) return;
  if (foe && p.riposte > 0) {
    p.riposte = 0;
    p.guard = 0.7;
    p.counterAt = s.clock;
    // Each blow obeys the normal KO and mask gates, even on a multi-hit counter.
    hit(s, foe, p);
    hit(s, foe, p);
    s.effects.push({
      id: ++s.serial,
      x: p.x,
      z: p.z,
      life: 0.45,
      duration: 0.45,
      radius: 2.1,
      color: 0xffabc8,
    });
    s.events.push("counter");
    return;
  }
  p.hp--;
  if (p.hp === 0 && p.spare) {
    p.hp = 1;
    p.spare = false;
    p.savedAt = s.clock;
    s.events.push("nine");
  }
  if (!p.hp) {
    delete p.anchor;
    delete p.device;
  }
  p.hitAt = s.clock;
  const slot = s.crew ? s.crew.find((a) => a.p === p)?.slot : 0;
  loseEscort(s, slot);
  dropMail(s, slot);
  s.hits++;
  if (p.hare && s.chain > 0) {
    p.hare = false;
    p.savedChainAt = s.clock;
    s.events.push("hare");
  } else breakChain(s);
  p.guard = p.stats.guard;
  s.events.push("hurt");
}

// Shared hit resolution keeps interruptions, loot and counts identical across attacks.
export function hit(s, e, p) {
  if (e.hp <= 0 || e.masked) return;
  e.hp--;
  // Resolve the lock inside the hit, before a second keeper or a combo can strike again.
  if (s.duel && e.boss && s.lit === 1 && e.hp === Math.floor(e.maxHp / 2)) {
    e.masked = true;
    s.nextRing = 0.4;
    s.events.push("mask");
  }
  s.effects.push({ id: ++s.serial, x: e.x, z: e.z, life: 0.32 });
  if (e.hp > 0) {
    const d = dist(e, p) || 1;
    e.x = limit(e.x + ((e.x - p.x) / d) * 0.65, -edge.x, edge.x);
    e.z = limit(e.z + ((e.z - p.z) / d) * 0.65, -edge.z, edge.z);
    e.mode = "rest";
    e.t = 0.55;
  } else {
    if (e.boss) {
      s.guardianDefeated = true;
      s.events.push("guardian");
      award(s, guardianBonus, false);
    }
    s.swats++;
    if (p.stats?.watch) p.guard = Math.max(p.guard, 0.75);
    if (p.stats?.owl) p.skillCool = Math.max(0, p.skillCool - p.stats.owl);
    if (s.legKills < killCap) {
      s.legKills++;
      award(s, 50 * species[e.kind].fares);
    }
    dropLoot(s, e);
  }
  s.events.push("swat");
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
      if (
        d > reach ||
        (!p.stats.orbit && d > 0.6 && (x * p.sx + z * p.sz) / d < -0.12)
      )
        continue;
      const opening = p.stats.tiger && e.hp === (e.maxHp ?? species[e.kind].hp);
      hit(s, e, p);
      if (opening) hit(s, e, p);
    }
    s.enemies = s.enemies.filter((e) => e.hp > 0);
  }
}

// The dash spans several simulation steps. A two-heart target must not take a hit per tick.
export function dashStrike(s, p) {
  for (const e of s.enemies) {
    if (dist(p, e) > p.stats.comet || p.trail.includes(e.id)) continue;
    p.trail.push(e.id);
    hit(s, e, p);
  }
  s.enemies = s.enemies.filter((e) => e.hp > 0);
}
