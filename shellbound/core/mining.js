import { caves } from '../content/grotto.js';
import { group, crack, dig } from './gemfall.js';
import { rescue } from './jewels.js';
import { check, lookup } from './rules.js';
const free = (g) => !g || g.prize;
export function mineView(s, i) {
  const g = s.shaft ?? s.mines[i];
  if (!g) return null;
  const { id, turn, key, path, prize } = g;
  return {
    id,
    turn,
    key,
    path,
    prize,
    pair: !!s.shaft,
    invite: g.waiting ? (g.host === i ? 'sent' : 'received') : null,
    held: g.picks[i],
    partner: g.picks[1 - i],
  };
}
function current(s, i, c, allow = false) {
  const g = s.shaft ?? s.mines[i];
  check(
    g && g.id === c.id && g.turn === c.turn && (allow || (!g.prize && !g.waiting)),
    'The crystals shifted. Look again.',
  );
  return g;
}
function settle(s, i, g, state, hits) {
  const next = crack(state, hits);
  g.path.push(hits);
  g.picks = [null, null];
  g.turn++;
  if (next.left) return;
  for (const seat of s.shaft ? [0, 1] : [i])
    s.mines[seat] = { ...g, prize: rescue(s.homes[seat], g.key, next.moves) };
  s.shaft = null;
}
export const mining = {
  digIn(s, i, { key, pair, bridge, after }) {
    lookup(caves, key);
    check(
      !s.shaft && free(s.mines[i]) && typeof pair === 'boolean' && after === (s.mines[i]?.id ?? 0),
      'Check your cart.',
    );
    const g = { id: ++s.serial, key, path: [], turn: 0, picks: [null, null], prize: null };
    if (!pair) {
      s.mines[i] = g;
      return;
    }
    check(s.linked && bridge === s.bridgeId && s.homes[1 - i], 'Cross the current bridge first.');
    check(free(s.mines[1 - i]), 'Your friend is still mining.');
    s.shaft = { ...g, host: i, waiting: true };
    return 'A cart for two! Open Gems to join.';
  },
  joinMine(s, i, c) {
    const g = current(s, i, c, true);
    check(s.shaft && g.waiting && g.host !== i && s.linked, 'Check your invitation.');
    g.waiting = false;
    g.turn++;
    s.mines = [null, null];
  },
  unpick(s, i, c) {
    const g = current(s, i, c);
    check(s.shaft && g.picks[i] !== null);
    g.picks[i] = null;
    g.turn++;
  },
  chip(s, i, c) {
    const g = current(s, i, c),
      state = dig(caves[g.key].tiles, g.path),
      slots = group(state.tiles, c.slot);
    check(slots.length > 0, 'Choose two or more touching crystals.');
    if (!s.shaft) return settle(s, i, g, state, [slots[0]]);
    // Lock one cluster per seat. The second player sees the same pre-gravity board.
    check(g.picks[i] === null, 'Your pick is already set.');
    g.picks[i] = slots[0];
    if (g.picks[1 - i] !== null) settle(s, i, g, state, g.picks);
  },
  rewindGem(s, i, c) {
    const g = current(s, i, c);
    check(g.picks.every((p) => p === null));
    check(g.path.length, 'Nothing to undo.');
    g.path.pop();
    g.turn++;
  },
  resetGem(s, i, c) {
    const g = current(s, i, c);
    check(g.picks.every((p) => p === null));
    g.path = [];
    g.turn++;
  },
  leaveMine(s, i, c) {
    current(s, i, c, true);
    if (s.shaft) split(s, i);
    else s.mines[i] = null;
  },
};

function split(s, i) {
  const g = s.shaft;
  if (g && !g.waiting) s.mines[1 - i] = { ...g, picks: [null, null], turn: g.turn + 1 };
  s.shaft = null;
}
export function departMine(s, i) {
  split(s, i);
  s.mines = [s.mines[1 - i], null];
}
