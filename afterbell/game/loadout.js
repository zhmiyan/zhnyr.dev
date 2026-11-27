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
