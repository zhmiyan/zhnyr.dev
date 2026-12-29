import { readyPair } from "./workshop.js";
// Pure data. Each keeper receives a fresh copy of the resolved stats.
export const classes = {
  keeper: {
    name: "Keeper",
    skill: "peal",
    hint: "Balanced · 4 hearts",
    color: 0x74dcc0,
  },
  courier: {
    name: "Courier",
    skill: "express",
    costume: "scarf",
    hint: "Quick feet · 3 hearts",
    color: 0xf4b95d,
    stats: { maxHp: 3, speed: 6.15, cool: 0.94 },
  },
  bellguard: {
    name: "Bellguard",
    skill: "shelter",
    costume: "helm",
    hint: "Wide swing · 6 hearts",
    color: 0xc1a0e9,
    stats: { maxHp: 6, speed: 4.03, reach: 2.85 },
  },
  pip: {
    name: "Pip · Medic",
    hint: "Light swing · 4 hearts",
    color: 0xff94a8,
    skill: "mend",
    costume: "medic",
    stats: { speed: 4.95, reach: 1.8 },
  },
  nox: {
    name: "Nox · Chimer",
    hint: "Long reach · 3 hearts",
    color: 0x87d0ff,
    skill: "hush",
    costume: "moon",
    stats: { maxHp: 3, reach: 2.65, speed: 4.85 },
  },
  lumi: {
    name: "Lumi · Starcaller",
    hint: "Quick, short swing · 3 hearts",
    color: 0xffec94,
    skill: "starfall",
    costume: "star",
    stats: { maxHp: 3, speed: 5.1, reach: 1.85 },
  },
  mica: {
    name: "Mica · Mechanic",
    hint: "Stout · 5 hearts",
    color: 0xffb25b,
    skill: "sentry",
    costume: "visor",
    stats: { maxHp: 5, speed: 4.45, reach: 2.05 },
  },
  echo: {
    name: "Echo · Illusionist",
    hint: "Quick feet · 4 hearts",
    color: 0xc9a0ff,
    skill: "double",
    costume: "prism",
    stats: { speed: 5.25, reach: 1.82 },
  },
  fern: {
    name: "Fern · Lamplighter",
    hint: "Quick feet · 4 hearts",
    skill: "foxfire",
    costume: "sprout",
    color: 0xd8f280,
    stats: { speed: 5.1, reach: 1.95 },
  },
  wren: {
    name: "Wren · Postrunner",
    hint: "Light feet · 4 hearts",
    skill: "address",
    costume: "postcap",
    color: 0x70ddff,
    stats: { speed: 5.35, reach: 1.85 },
  },
  vesper: {
    name: "Vesper · Duelist",
    skill: "riposte",
    costume: "plume",
    hint: "Fast fork · 4 hearts",
    color: 0xff8aab,
    stats: { reach: 1.88, recovery: 0.34 },
  },
  rook: {
    name: "Rook · Tinker",
    hint: "Heavy boots · 5 hearts",
    color: 0xff895f,
    skill: "salvage",
    costume: "wrench",
    stats: { maxHp: 5, speed: 4.3, reach: 2 },
  },
};
const standard = {
  maxHp: 4,
  speed: 4.7,
  reach: 2.1,
  cool: 1.12,
  recovery: 0.43,
  pickup: 0.95,
  skillRate: 1,
  guard: 1.25,
};
export const roleId = (id) => (Object.hasOwn(classes, id) ? id : "keeper");
export function outfit(role) {
  const id = roleId(role);
  const stats = { ...standard, ...classes[id].stats };
  return { role: id, stats, hp: stats.maxHp };
}

export const upgrades = {
  nine: {
    title: "Nine lives",
    detail: "Survive one knockout per keeper at 1 heart.",
    price: 4,
    shelf: "charms",
    apply: (p) => {
      p.spare = true;
    },
  },
  encore: {
    title: "Encore pin",
    detail: "Every bell refills all skills.",
    price: 3,
    shelf: "charms",
    apply: (p) => {
      p.stats.encore = true;
    },
  },
  milk: {
    title: "Milk glass",
    detail: "Catching a note shields you for 1.6s.",
    price: 3,
    shelf: "charms",
    apply: (p) => {
      p.stats.milk = 1.6;
    },
  },
  comet: {
    title: "Comet spurs",
    detail: "Dash through moths to hit each one once.",
    price: 4,
    shelf: "charms",
    apply: (p) => {
      p.stats.comet = 0.95;
    },
  },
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
    shelf: "kit",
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
    shelf: "kit",
    title: "Safety whistle",
    detail: "A hit grants two seconds of protection.",
    price: 2,
    apply: (p) => (p.stats.guard = 2),
  },
  clockwork: {
    shelf: "kit",
    title: "Clockwork key",
    detail: "Skills recharge 30% sooner.",
    price: 4,
    apply(p) {
      p.stats.skillRate *= 0.7;
      p.skillCool *= 0.7;
    },
  },
  magnet: {
    shelf: "kit",
    title: "Lodestone",
    detail: "Collect drops within 2.6 m.",
    price: 3,
    apply: (p) => (p.stats.pickup = 2.6),
  },
  pennant: {
    shelf: "relics",
    title: "Tailwind pennant",
    detail: "Skills give you and allies within 3 m a 1s sprint.",
    price: 4,
    apply: (p) => (p.stats.pennant = 3),
  },
  alarm: {
    shelf: "relics",
    title: "Alarm spring",
    detail: "Skills cast at one heart recharge 25% sooner.",
    price: 3,
    apply: (p) => (p.stats.alarm = 0.75),
  },
  mitt: {
    shelf: "relics",
    title: "Duelist mitt",
    detail: "Walk 10% faster, swing 15% sooner. Lose 0.35 m reach.",
    price: 3,
    apply(p) {
      p.stats.reach -= 0.35;
      p.stats.speed *= 1.1;
      p.stats.recovery *= 0.85;
    },
  },
  fox: {
    title: "Fox mask",
    price: 3,
    shelf: "masks",
    detail: "Sprint for 1.5s on catching a note.",
    apply: (p) => (p.stats.fox = 1.5),
  },
  owl: {
    title: "Owl mask",
    price: 4,
    shelf: "masks",
    detail: "Your kills cut 2s off your skill cooldown.",
    apply: (p) => (p.stats.owl = 2),
  },
  hare: {
    title: "Hare mask",
    price: 3,
    shelf: "masks",
    detail: "Save a chain from one hit per keeper per stop.",
    apply: (p) => (p.hare = true),
  },
  tiger: {
    title: "Tiger mask",
    price: 4,
    shelf: "masks",
    detail: "Swing hits twice against full-health moths.",
    apply: (p) => (p.stats.tiger = true),
  },
  gyro: {
    title: "Gyro",
    price: 3,
    shelf: "gizmos",
    detail: "Dash to reset swing recovery.",
    apply: (p) => (p.stats.gyro = true),
  },
  buckle: {
    title: "Wind buckle",
    price: 3,
    shelf: "gizmos",
    detail: "Dash recharges 50% faster with a note.",
    apply: (p) => (p.stats.buckle = true),
  },
  coil: {
    title: "Copper coil",
    price: 3,
    shelf: "gizmos",
    detail: "Catch a note to cut 1s off skill recharge.",
    apply: (p) => (p.stats.coil = true),
  },
  starter: {
    title: "Starter crank",
    price: 3,
    shelf: "gizmos",
    detail: "Each bell gives the crew a 1.2s sprint.",
    apply: (p) => (p.stats.starter = true),
  },
  brake: {
    shelf: "relics",
    title: "Brake lantern",
    detail: "Cast while dash recharges for a 1s shield.",
    price: 3,
    apply: (p) => (p.stats.brake = 1),
  },
};
export function equip(s, id, players = s.crew?.map((a) => a.p) ?? [s.p]) {
  if (!Object.hasOwn(upgrades, id) || s.gear.includes(id)) return false;
  const pair = readyPair(s.gear, id);
  s.gear.push(id);
  for (const p of players) {
    upgrades[id].apply(p);
    if (pair) p.stats[pair] = true;
  }
  if (pair) {
    s.lastPair = { id: pair, at: s.clock };
    s.events.push("pair");
  }
  return true;
}
