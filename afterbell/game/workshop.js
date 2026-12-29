// Blueprints name real equipment, not a second source of free items. Each part belongs to at most one pair.
export const pairs = {
  orbit: {
    name: "Orbit",
    items: ["sweep", "gyro"],
    detail: "Swing in a full circle.",
  },
  slipstream: {
    name: "Slipstream",
    items: ["stride", "buckle"],
    detail: "Catch a note to refill Dash.",
  },
  overclock: {
    name: "Overclock",
    items: ["clockwork", "coil"],
    detail: "A catch cuts 3s off your skill timer instead of 1s.",
  },
  greenlight: {
    name: "Green Light",
    items: ["boots", "starter"],
    detail: "Each bell refills Dash and gives a 3s sprint.",
  },
  warm: {
    name: "Warm Milk",
    items: ["lining", "milk"],
    detail: "Your first catch per bell restores one heart.",
  },
  watch: {
    name: "Night Watch",
    items: ["owl", "alarm"],
    detail: "Defeat a moth to shield yourself for 0.75s.",
  },
};
const ids = Object.keys(pairs);
export const activePairs = (gear) =>
  ids.filter((id) => pairs[id].items.every((k) => gear.includes(k)));
export const pairFor = (part) =>
  ids.find((id) => pairs[id].items.includes(part));
export function readyPair(gear, part) {
  const id = pairFor(part);
  if (
    id &&
    !gear.includes(part) &&
    pairs[id].items.every((k) => k === part || gear.includes(k))
  )
    return id;
}
export function onCatch(p, bell) {
  if (p.stats.slipstream) p.cool = 0;
  if (p.stats.coil)
    p.skillCool = Math.max(0, p.skillCool - (p.stats.overclock ? 3 : 1));
  if (p.stats.warm && p.warmBell !== bell) {
    p.warmBell = bell;
    p.hp = Math.min(p.stats.maxHp, p.hp + 1);
  }
}
export function onBell(p) {
  if (!p.stats.starter || !p.hp) return;
  p.haste = Math.max(p.haste, p.stats.greenlight ? 3 : 1.2);
  if (p.stats.greenlight) p.cool = 0;
}
