import { check } from './rules.js';

export const side = 5,
  digLimit = 5,
  quickLimit = 3;
export function sandDistance(a, b) {
  return Math.abs((a % side) - (b % side)) + Math.abs(Math.floor(a / side) - Math.floor(b / side));
}

export const sandbar = {
  chart(state, seat, cmd, now, draw) {
    check(state.homes[seat].visited.includes('cove'), 'Visit the cove first.');
    check(!state.sandbar || state.sandbar.end, 'Finish the current hunt first.');
    state.sandbar = {
      id: ++state.serial,
      owner: seat,
      treasure: Math.floor(draw() * side ** 2),
      clues: [],
      moves: [0, 0],
      end: null,
    };
    return null;
  },
  dig({ sandbar: b, linked, homes }, seat, { slot, id, step }) {
    check(b && !b.end && b.id === id && b.clues.length === step, 'The sand has shifted.');
    check(linked || b.owner === seat, 'Build a bridge to dig together.');
    check(
      Number.isInteger(slot) &&
        slot >= 0 &&
        slot < side ** 2 &&
        !b.clues.some((c) => c.slot === slot),
      'Pick fresh sand.',
    );
    const distance = sandDistance(slot, b.treasure);
    b.clues.push({ slot, distance });
    b.moves[seat]++;
    if (distance && b.clues.length < digLimit) return null;

    const won = distance === 0;
    const pearls = won ? (b.clues.length <= quickLimit ? 2 : 1) : 0;
    b.end = { won, pearls };
    if (!won) return 'The tide washed over the sandbar.';
    homes.forEach((home, i) => {
      if (!b.moves[i]) return;
      home.bag.pearl += pearls;
      home.hunts++;
    });
    return `Treasure found! +${pearls} ${pearls === 1 ? 'Pearl' : 'Pearls'} per digger.`;
  },
};

// Clues belong to the chart, credit belongs to the traveler who dug.
export function departSandbar(state, seat) {
  const b = state.sandbar;
  if (!b) return;
  if (!state.linked && b.owner === seat) {
    state.sandbar = null;
    return;
  }
  b.moves = [b.moves[1 - seat], 0];
  b.owner = 0;
}

// Whitelist the information available to *either* player, including in solo.
export function visibleSandbar(board) {
  if (!board) return null;
  const { id, owner, clues, moves, end } = board;
  return {
    id,
    owner,
    clues: clues.map(({ slot, distance }) => ({ slot, distance })),
    moves: [...moves],
    end: end && { won: end.won, pearls: end.pearls },
  };
}
