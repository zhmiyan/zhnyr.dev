import { parcels, postRun } from '../content/lost.js';
import { islands, rings } from '../content/sky.js';
import { items } from '../content/world.js';
import { check, lookup } from './rules.js';
import { cruise, glideAir, catchRadius, landing } from './airspace.js';
import { pace, distance } from './stride.js';
import { readyPort, awaken } from './roost.js';
import { strike, pattern, allLit } from './sun.js';
const goods = {
  reed: 'wood',
  petal: 'reed',
  ember: 'honey',
  glacier: 'opal',
  dusk: 'cap',
  reef: 'conch',
};
function flying(s, i, id) {
  const p = s.pilots[i];
  check(p && p.id === id && !p.board && !p.result, 'Return to the sky first.');
  return p;
}
const position = (p) => p && { id: p.id, x: p.x, z: p.z, seq: p.seq };
export function airView(s, i) {
  const p = s.pilots[i];
  if (!p) return null;
  const b = s.beacons.find((b) => b.id === p.board);
  return {
    ...position(p),
    bell: b
      ? {
          id: b.id,
          turn: b.turn,
          key: b.key,
          mask: b.mask,
          moves: b.moves,
          joined: s.pilots[1 - i]?.board === b.id,
          helped: b.by.includes(i),
          other: b.by.includes(1 - i),
        }
      : null,
    result: p.result,
    speed: cruise(s.homes[i].air),
    peer: s.linked ? position(s.pilots[1 - i]) : null,
  };
}
export const sailing = {
  takeOff(s, i, cmd, now) {
    check(!s.pilots[i], 'Already in flight.');
    const { x, z } = islands[s.homes[i].air.dock];
    s.pilots[i] = {
      id: ++s.serial,
      x,
      z,
      seq: 0,
      clock: now,
      credit: 110,
      board: null,
      result: null,
    };
  },
  soar(s, i, cmd, now) {
    const p = flying(s, i, cmd.id);
    pace({ place: cruise(s.homes[i].air) }, p, cmd, now, glideAir);
  },
  windCatch(s, i, { id, slot }) {
    const p = flying(s, i, id),
      h = s.homes[i],
      r = rings[slot];
    check(
      Number.isInteger(slot) && r && !h.air.rings.includes(slot) && distance(r, p) <= catchRadius,
      'Fly through an unlit ring first.',
    );
    h.air.rings.push(slot);
    const item = goods[r.key];
    h.bag[item]++;
    return `+1 ${items[item]}`;
  },
  recover(s, i, { id, key }) {
    const p = flying(s, i, id),
      parcel = lookup(parcels, key),
      h = s.homes[i];
    check(
      !h.air.letters.includes(key) && distance(p, parcel) <= 1.49,
      'Come alongside the mail balloon.',
    );
    h.air.letters.push(key);
    h.bag[parcel.item]++;
    return `+1 ${items[parcel.item]} · ${h.air.letters.length === postRun.length ? 'Love letters wings!' : 'Letter saved in Log'}`;
  },
  tune(s, i, { id, key }) {
    const p = flying(s, i, id),
      isle = lookup(islands, key);
    check(
      readyPort(s.homes[i].air, key) && distance(isle, p) <= landing,
      'Gather the wind and fly closer.',
    );
    // Only pilots who have gathered their own ring set can enter a duet.
    const other = s.pilots[1 - i];
    const duet = s.linked && other && s.beacons.find((b) => b.id === other.board && b.key === key);
    if (duet) {
      p.board = duet.id;
      duet.turn++;
      return;
    }
    const b = { key, id: ++s.serial, turn: 0, mask: pattern(key), moves: 0, by: [] };
    s.beacons.push(b);
    p.board = b.id;
  },
  ringBell(s, i, { id, turn, slot }) {
    const b = board(s, i, id, turn);
    check(b.moves < 99, 'Reset the beacon to keep playing.');
    b.mask = strike(b.key, b.mask, slot);
    b.moves++;
    b.turn++;
    if (!b.by.includes(i)) b.by.push(i);
    if (b.mask !== allLit) return;
    for (const [seat, p] of s.pilots.entries()) {
      if (p?.board !== b.id) continue;
      if (b.by.includes(seat)) p.result = awaken(s.homes[seat], b.key, b.moves);
      p.board = null;
    }
    s.beacons = s.beacons.filter((other) => other !== b);
  },
  resetBell(s, i, { id, turn }) {
    const b = board(s, i, id, turn);
    b.mask = pattern(b.key);
    b.moves = 0;
    b.by = [];
    b.turn++;
  },
  undock(s, i, { id }) {
    const p = s.pilots[i];
    check(p && p.id === id && (p.result || p.board));
    detach(s, i);
    p.result = null;
  },
};
function board(s, i, id, turn) {
  const b = s.beacons.find((b) => b.id === id);
  check(b && b.turn === turn && s.pilots[i]?.board === id, 'The stars changed.');
  return b;
}
function detach(s, i) {
  const p = s.pilots[i];
  if (!p?.board) return;
  const b = s.beacons.find((b) => b.id === p.board);
  if (s.pilots[1 - i]?.board === p.board) {
    b.by = b.by.filter((k) => k !== i);
    b.turn++;
  } else s.beacons = s.beacons.filter((k) => k.id !== p.board);
  p.board = null;
}
export function departSky(s, i) {
  detach(s, i);
  s.pilots = [s.pilots[1 - i], null];
  for (const b of s.beacons) b.by = b.by.map(() => 0);
}
