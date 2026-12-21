import { species } from "./bestiary.js";
import { dist } from "./station.js";
export function dropLoot(s, enemy) {
  const reward = species[enemy.kind];
  s.drops.push({
    id: ++s.serial,
    x: enemy.x,
    z: enemy.z,
    kind: "fare",
    value: reward.fares,
  });
  if (reward.repair)
    s.drops.push({
      id: ++s.serial,
      x: enemy.x + 0.27,
      z: enemy.z - 0.2,
      kind: "repair",
      value: 1,
    });
  if (s.drops.length > 20) s.drops.splice(0, s.drops.length - 20);
}
export function collect(s, players = [s.p]) {
  s.drops = s.drops.filter((d) => {
    const p = players.find(
      (p) =>
        p.hp > 0 &&
        dist(p, d) <= p.stats.pickup &&
        (d.kind !== "repair" || p.hp < p.stats.maxHp),
    );
    if (!p) return true;
    if (d.kind === "fare") s.fares += d.value;
    else p.hp = Math.min(p.stats.maxHp, p.hp + d.value);
    s.events.push(d.kind);
    return false;
  });
}

import { upgrades, equip } from "./loadout.js";
export function canBuy(s, id) {
  return (
    s.phase === "shop" &&
    Object.hasOwn(upgrades, id) &&
    !s.gear.includes(id) &&
    s.fares >= upgrades[id].price
  );
}
export function canAffordAnother(s) {
  return Object.keys(upgrades).some((id) => canBuy(s, id));
}
export function buy(s, id, players = s.crew?.map((a) => a.p) ?? [s.p]) {
  if (!canBuy(s, id) || !equip(s, id, players)) return false;
  s.fares -= upgrades[id].price;
  s.events.push("purchase");
  return true;
}
export function leaveShop(s) {
  if (s.phase !== "shop") return false;
  s.phase = "play";
  return true;
}
