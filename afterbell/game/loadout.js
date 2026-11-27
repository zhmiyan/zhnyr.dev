// Pure data. Each keeper receives a fresh copy of the resolved stats.
export const classes = {
  keeper: { name: "Keeper", hint: "Balanced · 4 hearts", color: 0x74dcc0 },
  courier: {
    name: "Courier",
    hint: "Quick feet · 3 hearts",
    color: 0xf4b95d,
    stats: { maxHp: 3, speed: 6.15, cool: 0.94 },
  },
  bellguard: {
    name: "Bellguard",
    hint: "Wide swing · 6 hearts",
    color: 0xc1a0e9,
    stats: { maxHp: 6, speed: 4.03, reach: 2.85 },
  },
};
const standard = {
  maxHp: 4,
  speed: 4.7,
  reach: 2.1,
  cool: 1.12,
  recovery: 0.43,
  pickup: 0.95,
  guard: 1.25,
};
export const roleId = (id) => (Object.hasOwn(classes, id) ? id : "keeper");
export function outfit(role) {
  const id = roleId(role);
  const stats = { ...standard, ...classes[id].stats };
  return { role: id, stats, hp: stats.maxHp };
}

export const upgrades = {
  stride: {
    title: "Spring heels",
    detail: "Dash recharges twice as fast.",
    price: 4,
    apply: (p) => (p.stats.cool *= 0.5),
  },
  sweep: {
    title: "Choir fork",
    detail: "Add 1.35 m to swing reach.",
    price: 4,
    apply: (p) => (p.stats.reach += 1.35),
  },
  tempo: {
    title: "Ratchet grip",
    detail: "Swing again 28% sooner.",
    price: 3,
    apply: (p) => (p.stats.recovery *= 0.72),
  },
  lining: {
    title: "Padded coat",
    detail: "Gain and refill two extra hearts.",
    price: 3,
    apply: (p) => {
      p.stats.maxHp += 2;
      p.hp += 2;
    },
  },
  boots: {
    title: "Express soles",
    detail: "Walk 22% faster.",
    price: 3,
    apply: (p) => (p.stats.speed *= 1.22),
  },
  ward: {
    title: "Safety whistle",
    detail: "A hit grants two seconds of protection.",
    price: 2,
    apply: (p) => (p.stats.guard = 2),
  },
};
export function equip(s, id, players = s.crew?.map((a) => a.p) ?? [s.p]) {
  if (!Object.hasOwn(upgrades, id) || s.gear.includes(id)) return false;
  s.gear.push(id);
  for (const p of players) upgrades[id].apply(p);
  return true;
}
