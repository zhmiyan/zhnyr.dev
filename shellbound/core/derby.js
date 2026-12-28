import { racers, tracks, moves, circuits } from '../content/derby.js';
import { fields } from '../content/scouts.js';
import { check, lookup } from './rules.js';
import { runPlan, stride } from './sprint.js';
export const emptyDerby = () => ({ records: {}, flag: null });
const plain = (v) => !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
export function best(h, course) {
  const old = h.derby.records[course];
  return old ? runPlan(course, old.plan, old.other).meters : 0;
}
export function golds(h) {
  return circuits.filter((k) => best(h, k) >= tracks[k].gold);
}
export function validDerby(h) {
  const d = h.derby;
  if (!plain(d) || !plain(d.records) || Object.keys(d).length !== 2 || !Array.isArray(h.dyes))
    return false;
  try {
    for (const [k, row] of Object.entries(d.records)) {
      if (
        !Object.hasOwn(tracks, k) ||
        !plain(row) ||
        Object.keys(row).length !== 3 ||
        !eligible(h, row.racer) ||
        row.plan?.length !== tracks[k].route.length
      )
        return false;
      runPlan(k, row.plan, row.other);
      runPlan(k, row.other, row.plan);
    }
  } catch {
    return false;
  }
  const wins = golds(h);
  return (
    (d.flag === null || wins.includes(d.flag)) &&
    h.dyes.includes('victory') === (wins.length === circuits.length)
  );
}
function award(h, course, me, them) {
  const before = best(h, course),
    meters = runPlan(course, me.plan, them.plan).meters;
  const improved = meters > before,
    pearl = Number(!before),
    biscuit = Number(before < tracks[course].gold && meters >= tracks[course].gold);
  if (improved) h.derby.records[course] = { racer: me.racer, plan: me.plan, other: them.plan };
  h.bag.pearl += pearl;
  h.camp.biscuits += biscuit;
  if (biscuit) {
    const n = golds(h).length;
    if (n === 1) h.derby.flag = course;
    if (n === circuits.length) h.dyes.push('victory');
  }
  return { improved, pearl, biscuit };
}
export const ribbons = {
  pennant(h, { id }) {
    check(id === null || golds(h).includes(id), 'Win gold here first.');
    h.derby.flag = id;
    return id ? `${tracks[id].name} flag flying!` : 'Flag packed.';
  },
};

export const eligible = (h, id) =>
  typeof id === 'string' &&
  Object.hasOwn(racers, id) &&
  (id === 'sprig' || h.rescues.includes(racers[id].place));
const runner = (racer) => ({ racer, plan: '' });
export function raceView(s, i) {
  const race = s.meet ?? s.sprints[i];
  if (!race) return null;
  const { id, course, mode, runners } = race,
    k = s.meet ? i : 0;
  const invite = s.meet && runners.includes(null) ? (race.host === i ? 'sent' : 'received') : null;
  // Only released move tapes cross the wire. A sealed move is private to its owner.
  return {
    id,
    course,
    mode,
    invite,
    mine: runners[k],
    rival: runners[1 - k],
    pick: race.picks?.[i] ?? null,
    ready: !!race.picks?.[1 - i],
    prize: race.prize ?? null,
  };
}
const free = (r) => !r || !!r.prize;
function resolve(s, r, i, move) {
  const duo = !!s.meet;
  if (duo) {
    check(!r.picks[i], 'Your move is already locked.');
    r.picks[i] = move;
    if (!r.picks[1 - i]) return;
    r.runners.forEach((player, seat) => (player.plan += r.picks[seat]));
    r.picks = [null, null];
  } else {
    const [a, b] = r.runners;
    b.plan += r.pace[a.plan.length];
    a.plan += move;
  }
  if (r.runners[0].plan.length !== tracks[r.course].route.length) return;
  for (const seat of duo ? [0, 1] : [i]) {
    const k = duo ? seat : 0,
      mine = r.runners[k],
      rival = r.runners[1 - k];
    const prize = award(s.homes[seat], r.course, mine, rival);
    s.sprints[seat] = { id: r.id, course: r.course, mode: r.mode, runners: [mine, rival], prize };
  }
  if (duo) s.meet = null;
}
export const racing = {
  lineUp(s, i, { after, course, mode, racer, bridge }) {
    const h = s.homes[i],
      track = lookup(tracks, course),
      old = s.sprints[i];
    check(!s.meet && free(old) && (old?.id ?? 0) === after, 'Check the race tent.');
    check(eligible(h, racer), 'Bring that family home first.');
    if (mode === 'duel') {
      check(s.linked && s.bridgeId === bridge && s.homes[1 - i], 'Build a bridge first.');
      check(free(s.sprints[1 - i]), 'Your neighbor is already racing.');
      const runners = [null, null];
      runners[i] = runner(racer);
      s.meet = { id: ++s.serial, course, mode, host: i, runners, picks: [null, null] };
      return 'A Derby challenge! Open Derby to see it.';
    }
    const record = mode === 'echo' ? h.derby.records[course] : null;
    check(mode === 'solo' || record, 'Finish here before challenging your best.');
    const rival = record?.racer ?? fields[course].babies.find((b) => b.id !== racer).id;
    s.sprints[i] = {
      id: ++s.serial,
      course,
      mode,
      runners: [runner(racer), runner(rival)],
      pace: record?.plan ?? track.pace,
    };
    return null;
  },
  joinDerby(s, i, { id, racer }) {
    const r = s.meet;
    check(r && s.linked && id === r.id && !r.runners[i], 'Check the race tent.');
    check(eligible(s.homes[i], racer), 'Bring that family home first.');
    r.runners[i] = runner(racer);
    return null;
  },
  scrubRace(s, i, { id }) {
    const r = s.meet ?? s.sprints[i];
    check(r && id === r.id && !r.prize, 'That race has closed.');
    if (s.meet) s.meet = null;
    else s.sprints[i] = null;
    return 'Back at the race tent.';
  },
  raceStep(s, i, { id, leg, move }) {
    const r = s.meet ?? s.sprints[i];
    check(r && r.id === id && !r.prize && !r.runners.includes(null), 'This race is not running.');
    lookup(moves, move);
    const k = s.meet ? i : 0,
      me = r.runners[k],
      other = r.runners[1 - k],
      track = tracks[r.course];
    check(me.plan.length === leg && leg < track.route.length, 'This leg is over.');
    stride(track.route[leg], move, runPlan(r.course, me.plan, other.plan).energy);
    resolve(s, r, i, move);
    return null;
  },
};

// A bridge match never transfers to a replacement. Independent runs stay with their owners.
export function departDerby(state, seat) {
  state.meet = null;
  state.sprints = [state.sprints[1 - seat], null];
}
