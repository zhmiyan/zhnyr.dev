import { side, digLimit, quickLimit, sandDistance } from '../core/sandbar.js';
import { el, button, icon, detail, line, link, note } from './ui.js';

const back = () => link('Tidepost', 'tide', 'lake');
const pearl = () => el('span', 'sandbar-pearl', icon('Spark'));
const address = (slot) => 'ABCDE'[slot % side] + (1 + Math.floor(slot / side));
const steps = (n) => `${n} step${n === 1 ? '' : 's'}`;
const prize = (n) => `${n} Pearl${n === 1 ? '' : 's'}`;
const unlock = 'Visit the cove once to chart your own sandbar.';

function lowTide({ h, state, act }) {
  const ready = h.visited.includes('cove');
  return [
    el(
      'div',
      'sandbar-shore',
      pearl(),
      el('h3', '', 'Low tide'),
      el('span', '', `${prize(h.bag.pearl)} in your bag`),
    ),
    note(
      `One pearl lies buried in the sand. You have ${digLimit} digs before the sea comes back. Each hole tells you how far away it is.`,
    ),
    note(`Find it in ${quickLimit} digs for 2 Pearls, or use the whole tide for 1.`),
    ready ? act('Chart sandbar', 'chart') : note(unlock),
    state.room
      ? note(
          'Across a bridge, either traveler can dig. Everyone who digs earns the prize on a win.',
        )
      : null,
    back(),
  ].filter(Boolean);
}

function readout(b, seat, trace) {
  const { clues, end } = b;
  const left = digLimit - clues.length;
  const last = clues.at(-1);
  const status = el('div', 'sandbar-meter');
  status.setAttribute('role', 'status');
  if (end) {
    const earned = b.moves[seat] ? end.pearls : 0;
    const title = !end.won
      ? 'High tide'
      : earned
        ? `+${prize(earned)}!`
        : 'Your neighbor found it!';
    const caption = end.won
      ? `Found at ${address(last.slot)} in ${clues.length} dig${clues.length === 1 ? '' : 's'}`
      : 'The sea covered the pearl. No prize this time.';
    status.dataset.pearls = earned;
    status.append(icon(end.won ? 'award' : 'lake'), detail(title, caption));
    return status;
  }
  const clue = trace || last;
  const caption = clue
    ? `${address(clue.slot)} · ${steps(clue.distance)} away`
    : 'Dig anywhere to start.';
  const shells = el('span', 'sandbar-shells');
  for (let i = 0; i < digLimit; i++) {
    const shell = icon('shell');
    if (i >= left) shell.classList.add('spent');
    shells.append(shell);
  }
  status.append(detail(`${left} dig${left === 1 ? '' : 's'} left`, caption), shells);
  return status;
}

function board(b, act, trace, select) {
  const grid = el('div', 'sandbar-grid');
  const step = b.clues.length;
  grid.dataset.step = step;
  grid.dataset.end = !b.end ? 'playing' : b.end.won ? 'won' : 'lost';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'Sandbar, five rows of five. Use arrow keys to move.');
  for (let slot = 0; slot < side ** 2; slot++) {
    const clue = b.clues.find((c) => c.slot === slot);
    const pos = address(slot);
    let tile;
    if (!clue && !b.end) {
      tile = act('', 'dig', { id: b.id, step, slot }, true, 'sandbar-cell');
      // Trace just the chosen clue, not the intersection or the hidden answer.
      const marked = trace && sandDistance(trace.slot, slot) === trace.distance;
      tile.classList.toggle('ring', !!marked);
      tile.setAttribute(
        'aria-label',
        `Dig ${pos}${marked ? ', in range of ' + address(trace.slot) : ''}`,
      );
    } else {
      tile = button('', b.end ? null : () => select(clue), 'sandbar-cell');
      tile.disabled = !!b.end;
      tile.dataset.slot = slot;
      let label = 'Undug';
      if (clue) {
        tile.dataset.distance = clue.distance;
        tile.append(clue.distance ? String(clue.distance) : pearl());
        label = clue.distance ? `${steps(clue.distance)} away` : 'Treasure found';
        if (!b.end) {
          tile.setAttribute('aria-pressed', String(trace === clue));
          label += ', trace distance';
        }
      }
      tile.setAttribute('aria-label', `${pos}: ${label}`);
    }
    grid.append(tile);
  }
  grid.onkeydown = (event) => {
    const delta = { ArrowUp: -side, ArrowDown: side, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!delta) return;
    event.preventDefault();
    const slot = Number(event.target.dataset.slot);
    if (sandDistance(slot, slot + delta) === 1) grid.children[slot + delta]?.focus();
  };
  return grid;
}

export function sandbar({ h, state, act, draft, refresh }) {
  const b = state.sandbar;
  if (!b) return lowTide({ h, state, act });
  if (!b.end && !state.linked && b.owner !== state.seat) {
    return [
      note('Your neighbor is digging. Build a bridge to share this hunt.'),
      link('Caravan', 'crew', 'crew'),
      back(),
    ];
  }
  const pick = draft.sandbarTrace;
  const trace =
    !b.end &&
    pick?.id === b.id &&
    pick.step === b.clues.length &&
    b.clues.find((c) => c.slot === pick.slot);
  function select(clue) {
    draft.sandbarTrace =
      trace === clue ? null : { id: b.id, step: b.clues.length, slot: clue.slot };
    refresh();
  }
  const guide = el('div', 'sandbar-guide');
  if (b.end) {
    if (!b.end.won)
      guide.append(
        note('Try digging at two corners on the same shore. Where do their ranges meet?'),
      );
    if (h.visited.includes('cove')) guide.append(line(act('Chart again', 'chart'), back()));
    else guide.append(note(unlock), back());
  } else {
    guide.append(
      note(
        'Numbers count steps to the pearl, across plus up or down. No diagonals. Tap a number to ring spots that far away.',
      ),
    );
    const n = b.clues.length < quickLimit ? 2 : 1;
    const count = state.linked
      ? `You ${b.moves[state.seat]} · Neighbor ${b.moves[1 - state.seat]}`
      : `In your bag: ${prize(h.bag.pearl)}`;
    guide.append(
      line(detail(`${prize(n)} ${state.linked ? 'per digger' : 'on a win'}`, count), back()),
    );
  }
  return [
    el(
      'section',
      'sandbar-round',
      readout(b, state.seat, trace),
      board(b, act, trace, select),
      guide,
    ),
  ];
}
