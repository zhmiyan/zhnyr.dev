import { items, places, plans, crops } from '../content/world.js';
export function fresh(now) {
  return {
    version: 1,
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
  const count = (n) => Number.isSafeInteger(n) && n >= 0;
  const list = (arr, table) =>
    Array.isArray(arr) && arr.every((x) => typeof x === 'string' && Object.hasOwn(table, x));
  if (
    !(
      record?.version === 1 &&
      count(record.day) &&
      count(record.bite) &&
      count(record.forage) &&
      list(record.visited, places) &&
      record.visited.includes(record.place) &&
      list(record.built, plans) &&
      Array.isArray(record.shown) &&
      record.shown.every((id) => record.built.includes(id)) &&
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
