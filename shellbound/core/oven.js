import { flavors, batches } from '../content/fireside.js';
import { check } from './rules.js';

function current(s, seat, { id, turn }) {
  const b = s.oven;
  check(b && !b.end && b.id === id && b.turn === turn, 'The bowl has changed.');
  check(b.owner === seat || s.linked, 'Build a bridge to bake together.');
  return b;
}
function taste(s, b) {
  const marks = b.dough.map((f, i) =>
    b.secret[i] === f ? 'right' : b.secret.includes(f) ? 'move' : 'out',
  );
  b.rows.push({ mix: b.dough, marks });
  b.dough = [];
  const won = marks.every((m) => m === 'right');
  if (!won && b.rows.length < batches) return;
  b.end = won ? 'won' : 'lost';
  const base = b.rows.length <= 3 ? 2 : 1;
  if (won)
    s.homes.forEach((h, i) => {
      if (!b.by.includes(i)) return;
      b.awards[i] = base + Number(b.by.includes(1 - i));
      h.camp.biscuits += b.awards[i];
      h.camp.bakes++;
    });
}
export const baking = {
  kindle(s, seat, { after }, now, draw) {
    check((!s.oven || s.oven.end) && (s.oven?.id ?? 0) === after, 'Use the current bowl.');
    const choices = [...flavors];
    const secret = Array.from(
      { length: 3 },
      () => choices.splice(Math.floor(draw() * choices.length), 1)[0],
    );
    s.oven = {
      id: ++s.serial,
      owner: seat,
      secret,
      turn: 0,
      dough: [],
      rows: [],
      end: null,
      by: [],
      awards: [0, 0],
    };
    return null;
  },
  scoop(s, seat, cmd) {
    const b = current(s, seat, cmd);
    check(b.dough.length, 'The bowl is empty.');
    b.turn++;
    b.dough.pop();
    b.by.pop();
    return null;
  },
  mix(s, seat, cmd) {
    const b = current(s, seat, cmd),
      f = cmd.flavor;
    check(flavors.includes(f) && !b.dough.includes(f), 'Use three different ingredients.');
    b.turn++;
    b.dough.push(f);
    b.by.push(seat);
    if (b.dough.length === 3) taste(s, b);
    return null;
  },
};
export function ovenView(b, seat) {
  if (!b) return null;
  const { id, owner, turn, dough, rows, end } = b;
  return {
    id,
    owner,
    turn,
    dough,
    rows,
    end,
    helped: b.by.includes(seat),
    together: b.by.includes(0) && b.by.includes(1),
    prize: b.awards[seat],
    answer: end ? b.secret : null,
  };
}

export function departOven(s, seat) {
  const b = s.oven;
  if (!b) return;
  if (!s.linked && b.owner === seat) {
    s.oven = null;
    return;
  }
  b.turn++;
  b.owner = 0;
  b.by = b.by.map((n) => (n === 1 - seat ? 0 : -1));
  b.awards = [b.awards[1 - seat], 0];
}
