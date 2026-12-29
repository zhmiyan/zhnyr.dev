import { layers, menu, awnings } from '../content/cafe.js';
import { check, lookup, spend } from './rules.js';
import { stamp, stamps } from './guestbook.js';
// One private work surface per home, or one joint ticket by mutual agreement.
const free = (t) => !t || t.prize;
const needsCrop = (h, t) => t.team || !h.cafe.book[t.ticket];
export function trayView(s, i) {
  const t = s.counter ?? s.trays[i];
  if (!t) return null;
  const hostSeat = s.counter?.owner ?? i,
    host = hostSeat === i;
  const { id, ticket, team, plate, turn, marks, tastes, prize } = t;
  return {
    id,
    ticket,
    team,
    plate,
    turn,
    marks,
    tastes,
    prize,
    host,
    invite: t.waiting ? (host ? 'sent' : 'received') : null,
    mine: t.by.map((seat) => seat === i),
    due: !prize && needsCrop(s.homes[hostSeat], t),
    awning: s.homes[hostSeat].cafe.awning,
  };
}
function current(s, i, { id, turn }, cancel = false) {
  const t = s.counter ?? s.trays[i];
  check(
    t && id === t.id && t.turn === turn && !t.prize && (cancel || !t.waiting),
    'That ticket changed.',
  );
  return t;
}
export const service = {
  takeTicket(s, i, { team, ticket, after, bridge }) {
    lookup(menu, ticket);
    const old = s.trays[i];
    check(
      typeof team === 'boolean' && !s.counter && free(old) && (old?.id ?? 0) === after,
      'Check the counter.',
    );
    const t = {
      id: ++s.serial,
      team,
      ticket,
      turn: 0,
      plate: [null, null, null],
      by: [null, null, null],
      marks: null,
      tastes: 0,
      prize: null,
    };
    if (!team) {
      s.trays[i] = t;
      return;
    }
    check(s.linked && s.bridgeId === bridge && s.homes[1 - i], 'Build a bridge first.');
    check(free(s.trays[1 - i]), 'Your neighbor is still cooking.');
    s.counter = { ...t, owner: i, waiting: true };
    return 'A shift for two! Open Café to join.';
  },
  helpCafe(s, i, { id }) {
    const t = s.counter;
    check(t?.waiting && id === t.id && t.owner !== i && s.linked, 'Check the invitation.');
    t.waiting = false;
    t.turn++;
  },
  setLayer(s, i, cmd) {
    const t = current(s, i, cmd),
      { slot, choice } = cmd;
    check(Number.isInteger(slot) && layers[slot]);
    lookup(layers[slot].choices, choice);
    check(t.plate[slot] !== choice);
    t.plate[slot] = choice;
    t.by[slot] = i;
    t.marks = null;
    t.turn++;
  },
  tastePlate(s, i, cmd) {
    const t = current(s, i, cmd);
    check(t.plate.every(Boolean) && !t.marks, 'Choose all three parts.');
    check(!t.team || [0, 1].every((k) => t.by.includes(k)), 'Both cooks need to choose a layer.');
    t.marks = t.plate.map((v, k) => menu[t.ticket].recipe[k] === v);
    t.tastes++;
    t.turn++;
  },
  servePlate(s, i, cmd) {
    const t = current(s, i, cmd);
    check(!t.team || i === t.owner, 'Only the host can serve.');
    check(t.marks?.every(Boolean), 'Try a taste first.');
    if (needsCrop(s.homes[i], t)) spend(s.homes[i], { [menu[t.ticket].crop]: 1 });
    t.turn++;
    for (const k of t.team ? [0, 1] : [i])
      s.trays[k] = { ...t, prize: stamp(s.homes[k], t.ticket, t.tastes === 1) };
    if (t.team) s.counter = null;
  },
  closeCafe(s, i, cmd) {
    const t = current(s, i, cmd, true);
    if (!t.team) {
      s.trays[i] = null;
      return;
    }
    release(s, i);
  },
};
// A departure must neither charge a bag nor bind the next neighbor to this ticket.
function release(s, i) {
  const t = s.counter;
  if (t && !t.waiting) s.trays[1 - i] = { ...t, team: false, turn: t.turn + 1 };
  s.counter = null;
}
export function departCafe(s, i) {
  release(s, i);
  s.trays = [s.trays[1 - i], null];
}
export const decor = {
  awning(h, { id }) {
    const a = lookup(awnings, id);
    check(stamps(h) >= a.need, 'Serve more guests first.');
    h.cafe.awning = id;
  },
};
