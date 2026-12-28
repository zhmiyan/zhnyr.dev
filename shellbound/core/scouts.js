import { fields, babies, homeFlag, regions } from '../content/scouts.js';
import { check, lookup } from './rules.js';
import { pace, reach, distance } from './stride.js';
const walker = (now) => ({ x: 0, z: 0, clock: now, credit: 100, seq: 0, trail: [], saved: 0 });
function active(s, i, id) {
  const w = s.roam;
  check(w && id === w.id && !w.end && w.players[i], 'This search has ended.');
  return w;
}
export function waiting(w, slot) {
  return !w.safe.includes(slot) && !w.players.some((p) => p?.trail.includes(slot));
}
function award(h, place) {
  if (h.rescues.includes(place)) return false;
  h.rescues.push(place);
  h.bag.pearl += 2;
  h.camp.biscuits++;
  if (h.rescues.length === regions.length && !h.dyes.includes('aurora')) h.dyes.push('aurora');
  if (h.rescues.length === 1) h.rider = fields[place].babies[0].id;
  return true;
}
export const passengers = {
  rideAlong(h, { id }) {
    if (id === null) {
      h.rider = null;
      return 'Your passenger is resting.';
    }
    const little = lookup(babies, id);
    check(h.rescues.includes(little.place), 'Bring that family home first.');
    h.rider = id;
    return `${little.name} is riding with Puddle!`;
  },
};
export const scouting = {
  tagAlong(s, i, { id }, now) {
    const w = s.roam;
    check(
      s.linked && w && !w.end && w.id === id && !w.players[i],
      'Bridge your homes to join this search.',
    );
    w.players[i] = walker(now);
    return 'Follow your own compass!';
  },
  leaveSearch(s, i, { id }) {
    const w = active(s, i, id);
    w.players[i] = null;
    if (!w.players.some(Boolean)) s.roam = null;
    return 'Back at the village.';
  },
  whistle(s, i, { id, slot }) {
    const w = active(s, i, id),
      p = w.players[i],
      baby = fields[w.place].babies[slot];
    check(
      Number.isInteger(slot) && baby && waiting(w, slot),
      'That little one already has a guide.',
    );
    check(distance(baby, p) <= reach, 'Come a little closer.');
    p.trail.push(slot);
    return `${baby.name} is following you!`;
  },
  shelter(s, i, { id }) {
    const w = active(s, i, id),
      p = w.players[i];
    check(distance(p, homeFlag) <= reach && p.trail.length, 'Lead a little one to the gold flag.');
    p.saved += p.trail.length;
    w.safe.push(...p.trail.splice(0));
    if (w.safe.length !== fields[w.place].babies.length)
      return `${w.safe.length} safe at the flag!`;
    w.end = true;
    w.players.forEach((guide, k) => {
      if (guide?.saved) guide.prize = award(s.homes[k], w.place);
    });
    return 'The whole family is home!';
  },
  scout(s, i, { after, place }, now) {
    lookup(fields, place);
    check(s.homes[i].place === place, 'Start where Puddle is.');
    check((s.roam?.id ?? 0) === after && (!s.roam || s.roam.end), 'A search is already underway.');
    s.roam = { id: ++s.serial, place, players: [null, null], safe: [], end: false };
    s.roam.players[i] = walker(now);
    return null;
  },
  pace(s, i, cmd, now) {
    const w = active(s, i, cmd.id);
    pace(w, w.players[i], cmd, now);
    return null;
  },
};
export function scoutView(w, seat) {
  if (!w) return null;
  const { id, place, players, safe, end } = w;
  return {
    id,
    place,
    safe,
    end,
    prize: !!players[seat]?.prize,
    players: players.map(
      (p) => p && { x: p.x, z: p.z, seq: p.seq, trail: p.trail, saved: p.saved },
    ),
  };
}

// Unescorted little ones go back to their hiding spots. Only the remaining cat keeps its trail.
export function departScouts(s, seat) {
  const w = s.roam;
  if (!w) return;
  const other = w.players[1 - seat];
  if (!other) {
    s.roam = null;
    return;
  }
  w.players = [other, null];
}
