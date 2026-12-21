import { items, places, plans, crops } from '../content/world.js';
import { dyes, spots } from '../content/lantern.js';
export const journalVersion = 2;
function additions() {
  return {
    positions: {},
    dyes: ['classic'],
    dye: 'classic',
    tea: 0,
    warm: false,
    flights: 0,
    best: 0,
    lanterns: false,
  };
}
// New keys are explicit: never conceal a missing v1 item by overlaying a fresh bag.
function upgrade(old) {
  const positions = Object.fromEntries(old.built.map((id) => [id, plans[id]?.spot]));
  return {
    ...old,
    ...additions(),
    positions,
    version: journalVersion,
    bag: { ...old.bag, mint: 0, cap: 0, pie: 0, tea: 0, bun: 0, soup: 0, silk: 0 },
  };
}
export function fresh(now) {
  return {
    version: journalVersion,
    ...additions(),
    day: 1,
    place: 'meadow',
    bag: Object.fromEntries(Object.keys(items).map((id) => [id, 0])),
    built: [],
    shown: [],
    friends: [],
    pet: null,
    visited: ['meadow'],
    bite: 0,
    forage: 0,
    stats: { harvest: 0, fish: 0, ruins: 0 },
    beds: [{ id: 'potato', ready: now }, { id: 'carrot', ready: now }, null],
  };
}
export function restore(record) {
  if (
    record?.version === 1 &&
    Array.isArray(record.built) &&
    record.built.every((id) => typeof id === 'string')
  )
    record = upgrade(record);
  const count = (n) => Number.isSafeInteger(n) && n >= 0;
  const list = (arr, table) =>
    Array.isArray(arr) && arr.every((x) => typeof x === 'string' && Object.hasOwn(table, x));
  if (
    !(
      record?.version === journalVersion &&
      count(record.tea) &&
      record.tea <= 3 &&
      typeof record.warm === 'boolean' &&
      typeof record.lanterns === 'boolean' &&
      count(record.flights) &&
      count(record.best) &&
      list(record.dyes, dyes) &&
      record.dyes.includes('classic') &&
      record.dyes.includes(record.dye) &&
      count(record.day) &&
      count(record.bite) &&
      count(record.forage) &&
      list(record.visited, places) &&
      record.visited.includes(record.place) &&
      list(record.built, plans) &&
      Array.isArray(record.shown) &&
      record.shown.every((id) => record.built.includes(id)) &&
      new Set(record.built).size === record.built.length &&
      record.positions &&
      typeof record.positions === 'object' &&
      !Array.isArray(record.positions) &&
      Object.keys(record.positions).length === record.built.length &&
      list(
        record.built.map((id) => record.positions[id]),
        spots,
      ) &&
      new Set(record.shown.map((id) => record.positions[id])).size === record.shown.length &&
      list(record.friends, places) &&
      (record.pet === null || record.friends.includes(record.pet)) &&
      Array.isArray(record.beds) &&
      record.beds.length === 3 &&
      record.beds.every((b) => b === null || (list([b?.id], crops) && count(b.ready))) &&
      ['harvest', 'fish', 'ruins'].every((k) => count(record.stats?.[k])) &&
      Object.keys(items).every((k) => count(record.bag?.[k]))
    )
  )
    throw Error('Unknown journal. Your old save was kept.');
  return structuredClone(record);
}
