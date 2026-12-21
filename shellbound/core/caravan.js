import { items } from '../content/world.js';
import { check, lookup, spend } from './rules.js';

function current(state, id) {
  check(state.offer && state.offer.id === id, 'That offer has closed.');
  return state.offer;
}
export const caravan = {
  bridge(state) {
    check(state.homes.length === 2 && !state.linked, 'Wait for a neighbor.');
    state.linked = true;
    state.bridgeId = state.serial = (state.serial ?? 0) + 1;
    return 'A bridge between two homes!';
  },
  cross(state, seat) {
    check(state.linked, 'Build the bridge first.');
    state.visiting[seat] = !state.visiting[seat];
    return state.visiting[seat] ? 'Visiting next door.' : 'Back home.';
  },
  offer(state, seat, { give, want }) {
    check(state.linked && !state.offer, 'Check the bridge.');
    lookup(items, give);
    lookup(items, want);
    check(give !== want && state.homes[seat].bag[give] > 0, 'Offer something from your bag.');
    state.serial = (state.serial ?? 0) + 1;
    state.offer = { give, want, from: seat, id: state.serial };
    return 'Trade offered.';
  },
  cancel(state, seat, { id }) {
    current(state, id);
    state.offer = null;
    return 'Offer closed.';
  },
  accept(state, seat, { id }) {
    const { give, want, from } = current(state, id);
    check(from !== seat && state.linked, 'Wait for your neighbor.');
    const a = state.homes[from],
      b = state.homes[seat];
    spend(a, { [give]: 1 });
    spend(b, { [want]: 1 });
    a.bag[want]++;
    b.bag[give]++;
    state.offer = null;
    return `${items[give]} ⇄ ${items[want]} exchanged!`;
  },
};
