import { items, places, plans, crops } from '../content/world.js';
import { dyes, spots } from '../content/lantern.js';
import { hats, routes, wishes } from '../content/post.js';
import { freshBook, validBook } from './shoals.js';
import { walks, size } from '../content/walks.js';
import { emptyCamp, validCamp } from './camp.js';
import { fields, babies, regions } from '../content/scouts.js';
import { validHaven } from './haven.js';
import { emptyDerby, validDerby } from './derby.js';
import { emptyMoon, validMoon } from './atlas.js';
import { newCafe, validCafe } from './guestbook.js';
import { emptyAir, validAir } from './roost.js';
import { moveIn, validNook } from './nook.js';
import { emptyReef, validReef } from './reef.js';
import { emptyGem, validGem } from './jewels.js';
export const journalVersion = 14;
function validPress(press) {
  return (
    !!press &&
    typeof press === 'object' &&
    Object.getPrototypeOf(press) === Object.prototype &&
    Object.entries(press).every(
      ([id, n]) =>
        Object.hasOwn(walks, id) &&
        Number.isInteger(n) &&
        n >= walks[id].par &&
        n < size * size &&
        (n - walks[id].par) % 2 === 0,
    )
  );
}
function seaside() {
  return {
    book: freshBook(),
    hat: 'none',
    hats: ['none'],
    stamps: [],
    inbox: [],
    hunts: 0,
    orders: 0,
    orderDay: 0,
    pass: 0,
    chowder: 0,
  };
}
function toV3(old) {
  return {
    ...old,
    ...seaside(),
    version: 3,
    bag: { ...old.bag, corn: 0, conch: 0, pearl: 0, chowder: 0, taffy: 0 },
  };
}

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
    version: 2,
    bag: { ...old.bag, mint: 0, cap: 0, pie: 0, tea: 0, bun: 0, soup: 0, silk: 0 },
  };
}
export function fresh(now) {
  return {
    version: journalVersion,
    derby: emptyDerby(),
    moon: emptyMoon(),
    cafe: newCafe(),
    air: emptyAir(),
    nook: moveIn(),
    reef: emptyReef(),
    gem: emptyGem(),
    haven: {},
    rescues: [],
    rider: null,
    camp: emptyCamp(),
    press: {},
    ...additions(),
    ...seaside(),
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
  if (record?.version === 2) record = toV3(record);
  if (record?.version === 3) record = { ...record, version: 4, press: {} };
  if (record?.version === 4) record = { ...record, version: 5, camp: emptyCamp() };
  if (record?.version === 5) record = { ...record, version: 6, rescues: [], rider: null };
  if (record?.version === 6) record = { ...record, version: 7, haven: {} };
  if (record?.version === 7) record = { ...record, version: 8, derby: emptyDerby() };
  if (record?.version === 8) record = { ...record, version: 9, moon: emptyMoon() };
  if (record?.version === 9) record = { ...record, version: 10, cafe: newCafe() };
  if (record?.version === 10) record = { ...record, version: 11, air: emptyAir() };
  if (record?.version === 11) record = { ...record, version: 12, nook: moveIn() };
  if (record?.version === 12) record = { ...record, version: 13, reef: emptyReef() };
  if (record?.version === 13) record = { ...record, version: 14, gem: emptyGem() };
  const count = (n) => Number.isSafeInteger(n) && n >= 0;
  const list = (arr, table) =>
    Array.isArray(arr) && arr.every((x) => typeof x === 'string' && Object.hasOwn(table, x));
  if (
    !(
      record?.version === journalVersion &&
      list(record.rescues, fields) &&
      validHaven(record) &&
      validDerby(record) &&
      validMoon(record) &&
      validCafe(record) &&
      validAir(record) &&
      validNook(record) &&
      validReef(record) &&
      validGem(record) &&
      new Set(record.rescues).size === record.rescues.length &&
      (record.rider === null ||
        (typeof record.rider === 'string' &&
          Object.hasOwn(babies, record.rider) &&
          record.rescues.includes(babies[record.rider].place))) &&
      validPress(record.press) &&
      validCamp(record) &&
      list(record.hats, hats) &&
      record.hats.includes('none') &&
      record.hats.includes(record.hat) &&
      new Set(record.hats).size === record.hats.length &&
      list(record.stamps, routes) &&
      new Set(record.stamps).size === record.stamps.length &&
      record.stamps.every((id) => record.visited?.includes(id)) &&
      Array.isArray(record.inbox) &&
      record.inbox.every((c) => list([c?.id], routes) && list([c?.wish], wishes)) &&
      new Set(record.inbox.map((c) => c.id)).size === record.inbox.length &&
      validBook(record.book) &&
      count(record.hunts) &&
      count(record.orders) &&
      count(record.orderDay) &&
      record.orderDay <= record.day &&
      count(record.pass) &&
      record.pass <= 2 &&
      count(record.chowder) &&
      record.chowder <= 3 &&
      count(record.tea) &&
      record.tea <= 3 &&
      typeof record.warm === 'boolean' &&
      typeof record.lanterns === 'boolean' &&
      count(record.flights) &&
      count(record.best) &&
      list(record.dyes, dyes) &&
      record.dyes.includes('aurora') === (record.rescues.length === regions.length) &&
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
