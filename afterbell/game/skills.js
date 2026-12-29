import { deploy } from "./devices.js";
import { classes } from "./loadout.js";
import { dist, edge, limit } from "./station.js";
import { hit } from "./combat.js";

export const skills = {
  sentry: {
    name: "Sentry",
    kind: "sentry",
    detail:
      "Place a turret for 5s. It hits the nearest exposed moth within 4.25 m once a second.",
    radius: 4.25,
    cooldown: 10,
    duration: 5,
    effect: "deploy",
  },
  double: {
    name: "Double",
    kind: "double",
    detail:
      "Leave a decoy for 5s. It draws new attacks from ordinary moths within 6 m. Step away!",
    radius: 6,
    cooldown: 8,
    duration: 5,
    effect: "deploy",
  },
  foxfire: {
    name: "Foxfire",
    detail:
      "Plant light for 5s. Inside, allies sprint and Dash recharges 3× faster.",
    radius: 2.75,
    cooldown: 10,
    effect: "foxfire",
    duration: 5,
  },
  address: {
    name: "Mark",
    detail: "Mark your spot. Use again within 8s to return with your cargo.",
    cooldown: 12,
    radius: 1.04,
    effect: "address",
    duration: 8,
  },
  riposte: {
    name: "Riposte",
    detail: "Parry the next hit within 1.5s and strike back twice.",
    cooldown: 6,
    radius: 1.2,
    effect: "parry",
    duration: 1.5,
  },
  express: {
    name: "Express",
    detail: "Refill dash and sprint for 2.5s.",
    cooldown: 7,
    radius: 1.4,
    effect: "sprint",
    duration: 2.5,
  },
  shelter: {
    name: "Shelter",
    detail: "Shield yourself and nearby allies for 2.5s.",
    cooldown: 9,
    radius: 4,
    effect: "shield",
    duration: 2.5,
  },
  mend: {
    name: "Mend",
    detail: "Restore a heart to yourself and nearby allies.",
    cooldown: 9,
    radius: 4.5,
    effect: "heal",
    amount: 1,
  },
  hush: {
    name: "Hush",
    detail: "Stop nearby moths mid-attack for 3s.",
    cooldown: 8,
    radius: 5.5,
    effect: "stun",
    duration: 3,
  },
  starfall: {
    name: "Starfall",
    detail: "Call a gold wave at your feet. Dash through it to catch.",
    cooldown: 10,
    radius: 0.18,
    effect: "pulse",
  },
  salvage: {
    name: "Salvage",
    detail: "Pull drops and shove non-boss moths within 4 m.",
    cooldown: 8,
    radius: 4,
    effect: "repel",
  },
  peal: {
    name: "Peal",
    detail: "Hit every moth within 3.6 m.",
    cooldown: 6,
    radius: 3.6,
    effect: "strike",
  },
};
export const skillFor = (role) => skills[classes[role].skill];
export const effects = {
  deploy,
  foxfire(s, p, allies, skill) {
    p.fire = { x: p.x, z: p.z, until: s.clock + skill.duration };
  },
  address(s, p, allies, skill) {
    p.anchor = { x: p.x, z: p.z, until: s.clock + skill.duration };
  },
  parry(s, p, allies, skill) {
    p.riposte = skill.duration;
  },
  sprint(s, p, allies, skill) {
    p.cool = 0;
    p.haste = skill.duration;
  },
  shield(s, p, allies, skill) {
    for (const a of allies)
      if (dist(p, a) <= skill.radius)
        a.guard = Math.max(a.guard, skill.duration);
  },
  heal(s, p, allies, skill) {
    for (const a of allies)
      if (dist(p, a) <= skill.radius)
        a.hp = Math.min(a.stats.maxHp, a.hp + skill.amount);
  },
  stun(s, p, allies, skill) {
    for (const e of s.enemies)
      if (dist(p, e) <= skill.radius) {
        e.mode = "rest";
        e.t = skill.duration;
      }
  },
  pulse(s, p, allies, skill) {
    // A real, shared wave: the usual dash, spent flag and per-leg cap still apply.
    s.rings.push({
      id: ++s.serial,
      x: p.x,
      z: p.z,
      r: skill.radius,
      spent: false,
    });
  },
  repel(s, p, allies, skill) {
    // Move the drops, not the balance. Normal pickup handles sharing and full hearts.
    for (const drop of s.drops) {
      if (dist(p, drop) > skill.radius) continue;
      drop.x = p.x;
      drop.z = p.z;
    }
    for (const e of s.enemies) {
      const d = dist(p, e);
      if (e.boss || d > skill.radius) continue;
      const dx = d ? (e.x - p.x) / d : p.fx;
      const dz = d ? (e.z - p.z) / d : p.fz;
      e.x = limit(e.x + 2 * dx, -edge.x, edge.x);
      e.z = limit(e.z + 2 * dz, -edge.z, edge.z);
      e.t = e.mode === "rest" ? Math.max(e.t, 0.55) : 0.55;
      e.mode = "rest";
    }
  },
  strike(s, p, allies, skill) {
    for (const e of s.enemies) if (dist(e, p) <= skill.radius) hit(s, e, p);
    s.enemies = s.enemies.filter((e) => e.hp > 0);
  },
};
export function stepSkill(s, p, players, pressed, dt) {
  if (p.riposte) p.riposte = Math.max(0, p.riposte - dt);
  p.haste = Math.max(0, p.haste - dt);
  p.skillCool = Math.max(0, p.skillCool - dt);
  if (p.anchor && (s.phase !== "play" || s.clock + 1e-9 >= p.anchor.until))
    delete p.anchor;
  if (!pressed || s.phase !== "play" || !p.hp) return;
  // A return finishes the original cast. Relics, boosts and cooldown costs trigger only on marking.
  if (p.anchor) {
    for (const { x, z } of [p, p.anchor])
      s.effects.push({
        id: ++s.serial,
        x,
        z,
        duration: 0.42,
        life: 0.42,
        color: 0x75e3ff,
        radius: 1.4,
      });
    p.x = p.anchor.x;
    p.z = p.anchor.z;
    p.dash = 0;
    delete p.anchor;
    s.events.push("return");
    return;
  }
  if (p.skillCool > 0) return;
  const skill = skillFor(p.role);
  if (!skill) return;
  // Check relics before Mend changes hearts or Express refills dash.
  const alarm = p.hp === 1 && p.stats.alarm ? p.stats.alarm : 1;
  if (p.stats.brake && p.cool > 0) p.guard = Math.max(p.guard, p.stats.brake);
  p.skillCool = skill.cooldown * p.stats.skillRate * alarm;
  effects[skill.effect](s, p, players, skill);
  if (p.stats.pennant)
    for (const ally of players)
      if (dist(p, ally) <= p.stats.pennant)
        ally.haste = Math.max(ally.haste, 1);
  s.events.push("skill");
  s.effects.push({
    id: ++s.serial,
    x: p.x,
    z: p.z,
    life: 0.52,
    duration: 0.52,
    radius: skill.radius,
    color: classes[p.role].color,
  });
}

// Resolve after every cast, before anyone walks. Overlapping pools never multiply the boost.
export function tendFires(s, actors, dt) {
  const lit = ({ p }) => p.fire && p.hp > 0;
  for (const { p } of actors)
    if (
      p.fire &&
      (!p.hp || s.phase !== "play" || s.clock >= p.fire.until - 1e-9)
    )
      delete p.fire;
  if (!actors.some(lit)) return;
  for (const { p } of actors) {
    if (
      !p.hp ||
      !actors.some((a) => lit(a) && dist(p, a.p.fire) <= skills.foxfire.radius)
    )
      continue;
    p.haste = Math.max(p.haste, 1.5);
    p.cool = Math.max(0, p.cool - 2 * dt);
  }
}
