import { classes } from "./loadout.js";
import { dist } from "./station.js";
import { hit } from "./combat.js";

export const skills = {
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
  strike(s, p, allies, skill) {
    for (const e of s.enemies) if (dist(e, p) <= skill.radius) hit(s, e, p);
    s.enemies = s.enemies.filter((e) => e.hp > 0);
  },
};
export function stepSkill(s, p, players, pressed, dt) {
  p.haste = Math.max(0, p.haste - dt);
  p.skillCool = Math.max(0, p.skillCool - dt);
  if (!pressed || s.phase !== "play" || p.skillCool > 0 || !p.hp) return;
  const skill = skillFor(p.role);
  if (!skill) return;
  effects[skill.effect](s, p, players, skill);
  p.skillCool = skill.cooldown * p.stats.skillRate;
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
