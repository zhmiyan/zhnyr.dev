import { animals, cols, rows, refill } from '../content/reef.js';
import { plot, countFish, swimmers, adjacent } from '../core/tides.js';
import { el, icon } from './ui.js';
const yes = (v) => (v ? 'yes' : 'no');
const labels = {
  stone: 'Rock',
  buoy: 'Surface ring',
  chest: 'Treasure',
  vent: `Air +${refill}`,
  sub: 'Wait',
  clear: 'Open water',
};
const marks = {
  stone: 'peak',
  buoy: 'dot',
  chest: 'crown',
  vent: 'air',
  sub: 'anchor',
  clear: null,
  friend: 'fish',
};
function bearing(pos, to) {
  return to === pos
    ? 'Wait here'
    : to === pos + 1
      ? 'Right'
      : to === pos - 1
        ? 'Left'
        : to < pos
          ? 'Up'
          : 'Down';
}
function squares(tray, b, r, d, act, flat) {
  const spot = swimmers(r, d.time),
    next = swimmers(r, d.time + 1);
  for (let to = 0; to < cols * rows; to++) {
    const i = spot.indexOf(to),
      animal = i >= 0 && !(d.caught & (1 << i)) ? animals[r.crew[i]] : null;
    const kind =
      d.at === to
        ? 'sub'
        : animal
          ? 'friend'
          : r.rocks.includes(to)
            ? 'stone'
            : to === r.start
              ? 'buoy'
              : to === r.vent && !d.used
                ? 'vent'
                : to === r.chest && !d.relic
                  ? 'chest'
                  : 'clear';
    const target = kind !== 'stone' && (to === d.at || adjacent(d.at, to)),
      active = b.mine && target && d.air > 0;
    const cell = active ? act('', 'propel', { id: b.id, turn: b.turn, to }, true, '') : el('span');
    cell.className = 'br-cell';
    cell.dataset.to = to;
    cell.dataset.kind = kind;
    cell.dataset.guide = yes(to === b.guide);
    cell.dataset.reach = yes(target);
    const label = animal ? animal.name : labels[kind],
      hint = active ? bearing(d.at, to) + ' · ' : '';
    cell.title = hint + label;
    cell.setAttribute('aria-label', cell.title);
    if (flat && marks[kind]) {
      const item = icon(marks[kind]);
      if (animal) item.style.color = '#' + animal.color.toString(16).padStart(6, '0');
      cell.append(item);
    }
    if (animal) {
      const delta = next[i] - to;
      cell.append(
        el('i', 'br-swim', delta === 1 ? '›' : delta === -1 ? '‹' : delta < 0 ? '↑' : '↓'),
      );
    }
    if (to === b.guide) cell.append(el('i', 'br-ping', icon('pin')));
    tray.append(cell);
  }
}
export function diveBoard({ act }, b, site) {
  const d = plot(site, b.path),
    n = countFish(d.caught),
    info = { id: b.id, turn: b.turn },
    flat = document.querySelector('#world').classList.contains('paper');
  const grid = el('div', 'br-grid');
  grid.sea = { key: b.key, hull: b.hull, pair: b.pair, d };
  Object.assign(grid.dataset, {
    lens: 'reef',
    mine: yes(b.mine),
    pair: yes(b.pair),
    steps: d.time,
    turn: b.turn,
  });
  squares(grid, b, site, d, act, flat);
  const stats = el(
    'div',
    'br-stats',
    el('b', d.air <= 4 ? 'br-low' : '', icon('air'), `${d.air} air`),
    el('b', '', icon('fish'), `${n}/3`),
    el('b', d.relic ? 'br-gold' : '', icon('crown'), d.relic ? 'Found' : 'Chest'),
  );
  const friends = el(
    'div',
    'br-friends',
    ...site.crew.map((k, i) =>
      el(
        'span',
        d.caught & (1 << i) ? 'br-safe' : '',
        icon(d.caught & (1 << i) ? 'check' : 'fish'),
        animals[k].name,
      ),
    ),
  );
  const controls = el(
    'div',
    'br-controls',
    act('Sonar', 'echo', info, d.air > 0 && b.guide === null, 'gold'),
    act('Undo', 'rewindSub', info, b.mine && !!d.time, ''),
    act('Retry', 'retrySub', info, b.mine && !!d.time, ''),
  );
  const footer = el('div', 'br-foot');
  if (b.pair) footer.append(act('Pass wheel', 'passWheel', info, b.mine));
  footer.append(act(b.pair ? 'Leave dive' : 'End dive', 'surface', info, true, ''));
  const hint = !d.air
    ? 'Out of air! Undo or retry for free.'
    : b.guide === -1
      ? 'Too far to return. Undo or retry.'
      : b.guide !== null
        ? `Sonar: ${bearing(d.at, b.guide)} · follow the gold pin.`
        : n === 3
          ? 'All safe! Go back to the red ring.'
          : !b.mine
            ? 'Your friend steers. Use Sonar to guide them.'
            : 'Tap beside the sub or tap it to wait.';
  const message = el('div', 'br-hint', hint);
  message.dataset.feedback = hint;
  message.setAttribute('role', 'status');
  const captain = b.pair ? (b.mine ? 'Your wheel' : 'You guide') : 'Solo';
  const heading = el(
    'div',
    'br-title',
    el('strong', '', site.name),
    el('small', '', `${captain} · ${d.time} ${d.time === 1 ? 'move' : 'moves'}`),
  );
  const panel = el('div', 'br-panel', stats, friends, message, controls, footer);
  const shell = el('section', 'br-dive', heading, grid, panel);
  shell.dataset.flat = yes(flat);
  return [shell];
}
export function reefKey(e, body) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const sub = body.querySelector('button[data-kind=sub]');
  const at = Number(sub?.dataset.to),
    k = e.key.toLowerCase();
  const step = {
    arrowleft: -1,
    a: -1,
    arrowright: 1,
    d: 1,
    arrowup: -cols,
    w: -cols,
    arrowdown: cols,
    s: cols,
    ' ': 0,
  }[k];
  const act = { h: 'echo', z: 'rewindSub', r: 'retrySub', p: 'passWheel' }[k];
  if (!act && (step === undefined || !sub)) return;
  const node = body.querySelector(
    act ? `button[data-act=${act}]` : `button[data-to="${at + step}"]`,
  );
  if (node && !node.disabled) {
    e.preventDefault();
    node.click();
  }
}
