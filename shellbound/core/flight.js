import { check } from './rules.js';
// Lay a collectable route through the wind first, then shuffle the other lanes.
// Every sky can reach gold (11) even without spending the one double step.
function sky(draw) {
  let lane = 2;
  const take = (a) => a.splice(Math.floor(draw() * a.length), 1)[0];
  const route = [2, 2, 2, 2, 1, 1, 1];
  return Array.from({ length: 7 }, () => {
    lane = take([lane - 1, lane, lane + 1].filter((i) => i >= 0 && i < 5));
    const value = take(route),
      others = [3 - value, 0, 0, -2];
    return Array.from({ length: 5 }, (_, i) => (i === lane ? value : take(others)));
  });
}
export function canSteer(f, col) {
  return (
    !!f &&
    !f.end &&
    Number.isInteger(col) &&
    col >= 0 &&
    col < 5 &&
    Math.abs(col - f.col) <= (f.gust ? 2 : 1)
  );
}
export const flights = {
  launch(state, seat, cmd, now, draw) {
    check(state.homes[seat].visited.includes('hollow'), 'Visit Glowcap Hollow first.');
    check(!state.flight || state.flight.end, 'A lantern is already flying.');
    state.flight = {
      id: ++state.serial,
      owner: seat,
      rows: sky(draw),
      col: 2,
      score: 0,
      path: [],
      moves: [0, 0],
      gust: true,
      end: null,
    };
    return 'Catch the lights!';
  },
  steer(state, seat, { col, id, step }) {
    const f = state.flight;
    check(f && f.id === id && f.path.length === step, 'The lantern has moved.');
    check(state.linked || seat === f.owner, 'Build a bridge to help steer.');
    check(canSteer(f, col), 'Pick a lit lane.');
    if (Math.abs(col - f.col) === 2) f.gust = false;
    f.col = col;
    f.path.push(col);
    f.moves[seat]++;
    f.score = Math.max(0, f.score + f.rows[step][col]);
    if (f.path.length === f.rows.length) return settle(state);
    return null;
  },
};

function settle({ flight: f, homes }) {
  const relay = f.moves.every((n) => n >= 2);
  const base = f.score >= 11 ? 3 : f.score >= 8 ? 2 : f.score >= 5 ? 1 : 0;
  const silk = base ? base + Number(relay) : 0;
  f.end = { silk, relay };
  homes.forEach((h, i) => {
    if (!f.moves[i]) return;
    h.best = Math.max(h.best, f.score);
    if (!silk) return;
    h.flights++;
    h.lanterns = true;
    h.bag.silk += silk;
  });
  return silk ? `Lanterns aloft! +${silk} silk per pilot.` : 'The wick went out. Try a fresh sky!';
}

// Seat numbers are local to this room. A replacement must never inherit moves.
export function departFlight(state, seat) {
  const f = state.flight;
  if (!f) return;
  const left = 1 - seat;
  if (!state.linked && f.owner === seat) {
    state.flight = null;
    return;
  }
  f.moves = [f.moves[left], 0];
  f.owner = 0;
}
