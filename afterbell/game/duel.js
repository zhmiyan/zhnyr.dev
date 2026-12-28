import { stationFor } from "./station.js";
import { hatch } from "./moths.js";
export const masks = 2;
export const guardian = (s) => s.enemies.find((e) => e.boss);
export function openDuel(s) {
  const { kind, x, z } = stationFor(s.line).guardian;
  const boss = hatch(s, kind, x, z, true);
  // Lock the budget at departure. A seat leaving mid-act never resets the boss.
  boss.hp += 2 * ((s.crew?.length ?? 1) - 1);
  boss.maxHp = boss.hp;
  boss.masked = true;
  s.duel = true;
}

// A bell clears the supporting cast, not the guardian. Let players close the gap.
export function unmask(s) {
  const e = guardian(s);
  e.masked = false;
  e.mode = "rest";
  e.t = 1.8;
  s.enemies = [e];
  if (s.lit === masks && !s.rescue?.safe) s.rescue = null;
  s.events.push("unmask");
}
export function exposed(s) {
  return s.duel && guardian(s)?.masked === false;
}
export function curtainDown(s, actors) {
  if (!s.duel || !s.guardianDefeated || s.phase !== "play") return false;
  s.phase = "boarding";
  s.enemies.length = 0;
  s.rings.length = 0;
  s.drops.length = 0;
  for (const a of actors) a.note = false;
  s.events.push("tram");
  return true;
}
