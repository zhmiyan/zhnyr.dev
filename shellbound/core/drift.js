import { lakes, spirits } from '../content/moon.js';
import { check, lookup } from './rules.js';
import { sail, directions } from './pond.js';
import { record, litLakes } from './atlas.js';
export const stargazing = {
  skyFriend(h, { id }) {
    check(id === null || litLakes(h, id).length, 'Bring that spirit home first.');
    h.moon.spirit = id;
    return id ? `${spirits[id].name} floats beside Puddle.` : 'Back to the night sky.';
  },
};

// Shared boats alternate from the inviter; the input tape also determines whose turn it is after undo.
const rowing = (b, i) => !b.pair || (b.first + b.path.length) % 2 === i;
const free = (b) => !b || b.prize;
export function boatView(s, i) {
  const b = s.ferry ?? s.boats[i];
  if (!b) return null;
  const { id, turn, lake, path, pair, prize } = b;
  const invite = b.waiting ? (b.first === i ? 'sent' : 'received') : null;
  return { id, turn, lake, path, pair, prize, invite, mine: !invite && !prize && rowing(b, i) };
}
function current(s, i, { id, turn }, cancel = false) {
  const b = s.ferry ?? s.boats[i];
  check(
    b && b.id === id && b.turn === turn && !b.prize && (cancel || !b.waiting),
    'The boat has moved.',
  );
  return b;
}
export const drifting = {
  driftOut(s, i, { after, lake, pair, bridge }) {
    lookup(lakes, lake);
    const old = s.boats[i];
    check(
      typeof pair === 'boolean' && !s.ferry && free(old) && (old?.id ?? 0) === after,
      'Check the landing.',
    );
    const b = { id: ++s.serial, lake, path: '', turn: 0, prize: null, pair };
    if (pair) {
      check(s.linked && bridge === s.bridgeId && s.homes[1 - i], 'Build a bridge first.');
      check(free(s.boats[1 - i]), 'Your neighbor is still on the water.');
      s.ferry = { ...b, first: i, waiting: true };
      return 'A boat for two! Open Drift to hop in.';
    }
    s.boats[i] = b;
  },
  boardBoat(s, i, { id }) {
    const b = s.ferry;
    check(b?.waiting && s.linked && b.id === id && b.first !== i, 'Check the invitation.');
    b.waiting = false;
    b.turn++;
  },
  paddle(s, i, cmd) {
    const b = current(s, i, cmd);
    check(rowing(b, i), 'Your neighbor has the oar.');
    check(directions.includes(cmd.dir));
    b.path += cmd.dir;
    b.turn++;
    if (!sail(lakes[b.lake], b.path).done) return;
    // Keep independent receipts so either traveler can replay or go back to shore.
    for (const seat of b.pair ? [0, 1] : [i])
      s.boats[seat] = { ...b, prize: record(s.homes[seat], b.lake, b.path) };
    if (b.pair) s.ferry = null;
  },
  moor(s, i, cmd) {
    const b = current(s, i, cmd, true);
    if (!b.pair) {
      s.boats[i] = null;
      return;
    }
    if (!b.waiting) detach(s, i);
    s.ferry = null;
  },
  resetPond(s, i, cmd) {
    const b = current(s, i, cmd);
    check(rowing(b, i));
    b.path = '';
    b.turn++;
  },
  undoPaddle(s, i, cmd) {
    const b = current(s, i, cmd);
    check(b.path.length && rowing(b, i));
    b.path = b.path.slice(0, -1);
    b.turn++;
  },
};
function detach(s, i) {
  // No replacement can board mid-lake. Invalidate queued commands, keep the survivor's stars.
  s.boats[1 - i] = { ...s.ferry, pair: false, turn: s.ferry.turn + 1 };
}
export function departDrift(s, seat) {
  if (s.ferry && !s.ferry.waiting) detach(s, seat);
  s.ferry = null;
  s.boats = [s.boats[1 - seat], null];
}
