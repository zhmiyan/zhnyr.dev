import { check } from './rules.js';
// Each pair is a fragment of the same night sky. Only exposed tiles go over the wire.
export const symbols = ['Moon', 'Star', 'Sun', 'Leaf', 'Cloud'];
export const ruins = {
  enter(state, seat, cmd, now, draw) {
    check(!state.ruin || state.ruin.end, 'The vault is already open.');
    const deck = [...symbols, ...symbols];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(draw() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    state.ruin = {
      deck,
      open: [],
      found: [],
      light:
        7 + (state.homes[seat].warm ? 2 : 0) + Number(state.homes.some((h) => h.pet === 'peak')),
      end: null,
    };
    state.homes[seat].warm = false;
    return 'The stone doors swing open.';
  },
  flip({ ruin: r, homes }, seat, { slot }) {
    check(
      r && !r.end && Number.isInteger(slot) && r.deck[slot] && !r.found.includes(slot),
      'Pick a hidden stone.',
    );
    if (r.open.length === 2) r.open = [];
    check(!r.open.includes(slot), 'Choose a second stone.');
    r.open.push(slot);
    if (r.open.length === 1) return 'One more stone…';
    if (r.deck[r.open[0]] === r.deck[slot]) {
      r.found.push(...r.open);
      r.open = [];
      if (r.found.length !== r.deck.length) return 'A pair!';
      r.end = 'won';
      for (const home of homes) {
        home.bag.relic++;
        home.stats.ruins++;
      }
      return 'The vault opens! +1 Star shard each.';
    }
    if (!--r.light) {
      r.end = 'lost';
      return 'Out of light. Try a new vault.';
    }
    return 'The lantern dims…';
  },
};
export function visibleRuin(r) {
  if (!r) return null;
  const { deck, ...publicState } = r;
  return {
    ...publicState,
    tiles: deck.map((v, i) => (r.open.includes(i) || r.found.includes(i) ? v : null)),
  };
}
