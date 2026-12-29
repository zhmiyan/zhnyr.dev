import { reefs } from '../content/reef.js';
import { plot, sonar } from './tides.js';
import { land } from './reef.js';
import { lookup, check } from './rules.js';
const idle = (d) => !d || d.prize;
export function diveView(s, i) {
  const d = s.sub ?? s.dives[i];
  if (!d) return null;
  const { id, turn, key, path, guide, prize, hull } = d;
  return {
    id,
    turn,
    key,
    path,
    guide,
    prize,
    hull,
    pair: !!s.sub,
    mine: !prize && !d.waiting && (!s.sub || d.pilot === i),
    invite: d.waiting ? (d.pilot === i ? 'sent' : 'received') : null,
  };
}
function active(s, i, cmd, crew = false) {
  const d = s.sub ?? s.dives[i];
  check(
    d && !d.prize && !d.waiting && cmd.id === d.id && cmd.turn === d.turn,
    'Check the latest dive.',
  );
  check(crew || !s.sub || d.pilot === i, 'Your neighbor has the wheel.');
  d.turn++;
  return d;
}
export const diving = {
  submerge(s, i, { key, pair, after, bridge }) {
    lookup(reefs, key);
    check(
      typeof pair === 'boolean' && !s.sub && idle(s.dives[i]) && (s.dives[i]?.id ?? 0) === after,
      'Check your dive log.',
    );
    const d = {
      id: ++s.serial,
      turn: 0,
      key,
      path: [],
      guide: null,
      prize: null,
      hull: s.homes[i].reef.hull,
    };
    if (pair) {
      check(s.linked && bridge === s.bridgeId && s.homes[1 - i], 'Build the bridge first.');
      check(idle(s.dives[1 - i]), 'Your neighbor is underwater.');
      s.sub = { ...d, pilot: i, waiting: true };
      return 'Two seats! Open Reef to dive together.';
    }
    s.dives[i] = d;
  },
  boardSub(s, i, { id, turn }) {
    const d = s.sub;
    check(
      s.linked && d?.waiting && d.pilot !== i && id === d.id && turn === d.turn,
      'Check the invitation.',
    );
    d.turn++;
    d.waiting = false;
  },
  passWheel(s, i, cmd) {
    const d = active(s, i, cmd);
    check(s.sub);
    d.pilot = 1 - i;
  },
  propel(s, i, cmd) {
    const d = active(s, i, cmd),
      r = reefs[d.key],
      before = plot(r, d.path);
    d.path.push(cmd.to);
    d.guide = null;
    const after = plot(r, d.path);
    if (after.done) {
      for (const seat of s.sub ? [0, 1] : [i])
        s.dives[seat] = { ...d, prize: land(s.homes[seat], d.key, after) };
      s.sub = null;
      return;
    }
    if (s.sub && after.caught !== before.caught) d.pilot = 1 - i;
  },
  echo(s, i, cmd) {
    const d = active(s, i, cmd, true);
    check(d.guide === null, 'Follow the marked spot.');
    const r = reefs[d.key];
    d.guide = sonar(r, plot(r, d.path))?.[0] ?? -1;
  },
  rewindSub(s, i, cmd) {
    const d = active(s, i, cmd),
      r = reefs[d.key];
    check(d.path.length, 'Nothing to undo.');
    const { caught } = plot(r, d.path);
    d.path.pop();
    d.guide = null;
    if (s.sub && plot(r, d.path).caught !== caught) d.pilot = 1 - i;
  },
  retrySub(s, i, cmd) {
    const d = active(s, i, cmd);
    d.path = [];
    d.guide = null;
  },
  surface(s, i, cmd) {
    const d = s.sub ?? s.dives[i];
    check(d && d.id === cmd.id && d.turn === cmd.turn, 'Check the latest dive.');
    if (!s.sub) s.dives[i] = null;
    else detach(s, i);
  },
};

// Seat changes cannot give a replacement pilot the old dive or its receipt.
function detach(s, i) {
  const d = s.sub;
  if (d && !d.waiting) s.dives[1 - i] = { ...d, turn: d.turn + 1 };
  s.sub = null;
}
export function departDive(s, i) {
  detach(s, i);
  s.dives = [s.dives[1 - i], null];
}
