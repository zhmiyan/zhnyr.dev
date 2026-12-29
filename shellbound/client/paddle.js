import { chart, lakes, spirits, side } from '../content/moon.js';
import { dyes } from '../content/lantern.js';
import { directions, glide, sail, guide, limit } from '../core/pond.js';
import { el, button, icon, line, link } from './ui.js';
const names = { N: 'Up', S: 'Down', E: 'Right', W: 'Left' };
const marks = { N: '↑', E: '→', S: '↓', W: '←' };
const keyMap = {
  arrowup: 'N',
  arrowdown: 'S',
  arrowleft: 'W',
  arrowright: 'E',
  w: 'N',
  s: 'S',
  a: 'W',
  d: 'E',
};
export function driftKey(e, body) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !body.querySelector('[data-lens=drift]'))
    return;
  const key = e.key.toLowerCase(),
    d = keyMap[key];
  const target = d ? `[data-oar=${d}]` : key === 'z' ? '#md-undo' : key === 'h' ? '#md-hint' : null;
  if (!target) return;
  e.preventDefault();
  body.querySelector(target)?.click();
}
function gesture(grid, at, move) {
  let start = null;
  grid.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    grid.setPointerCapture(e.pointerId);
  };
  grid.onpointercancel = grid.onlostpointercapture = (e) => {
    if (start?.id === e.pointerId) start = null;
  };
  grid.onpointerup = (e) => {
    if (start?.id !== e.pointerId) return;
    let dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    start = null;
    if (Math.hypot(dx, dy) < 18) {
      const r = grid.getBoundingClientRect();
      dx = Math.floor((side * (e.clientX - r.left)) / r.width) - (at % side);
      dy = Math.floor((side * (e.clientY - r.top)) / r.height) - Math.floor(at / side);
      if ((dx && dy) || (!dx && !dy)) return;
    }
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N');
  };
}
function surface(b, p, pos, tip, move) {
  const g = el('div', 'md-grid');
  Object.assign(g.dataset, {
    lens: 'drift',
    count: b.path.length,
    crew: b.pair ? 'pair' : 'solo',
    at: pos.at,
    par: p.par,
  });
  g.boat = { ...b, pos };
  const forecast = tip && glide(p, pos, tip)?.trail;
  const symbols = { D: 'light', '#': 'peak', '+': 'lily', '@': 'dot', '*': 'Star' };
  for (const [i, cell] of [...p.cells].entries()) {
    const t = cell === '*' && pos.stars & (1 << p.stars.indexOf(i)) ? '.' : cell;
    const tile = el('div', 'md-cell');
    tile.dataset.cell = i;
    const dir = directions['^>v<'.indexOf(t)];
    if (i === pos.at) {
      tile.classList.add('md-here');
      tile.append(el('span', 'md-flat md-player', icon('cove'), b.pair ? icon('cat') : null));
    } else if (dir) {
      tile.append(el('span', 'md-stream', marks[dir]));
    } else if (symbols[t]) {
      const face = el('span', 'md-flat', icon(symbols[t]));
      face.dataset.kind = symbols[t];
      tile.append(face);
    }
    if (forecast?.includes(i)) tile.classList.add('md-tip');
    g.append(tile);
  }
  if (b.mine) gesture(g, pos.at, move);
  return g;
}
function result({ draft, h, refresh }, b, p) {
  const prize = b.prize,
    friend = spirits[p.spirit],
    par = b.path.length === p.par;
  const headline =
    prize.found === 2
      ? `${friend.name} got a crown!`
      : prize.found === 1
        ? `Meet ${friend.name}!`
        : prize.improved
          ? 'New best!'
          : 'Back at the lantern';
  const earned = [
    prize.pearl && '+1 pearl',
    prize.silk && '+1 silk',
    ...prize.dyes.map((id) => dyes[id].name),
  ]
    .filter(Boolean)
    .join(' · ');
  const next =
    chart.find((k) => !h.moon.routes[k]) ??
    chart.find((k) => h.moon.routes[k].length > lakes[k].par);
  const shore = button(
    next ? 'Next lake' : 'All lakes',
    () => {
      draft.ashore = b.id;
      draft.lake = next ?? b.lake;
      refresh();
    },
    'green',
  );
  shore.id = 'md-shore';
  const again = button('Replay', () => {
    draft.ashore = b.id;
    draft.lake = b.lake;
    refresh();
  });
  const card = el(
    'div',
    'md-deck md-finish',
    el('strong', 'md-win', icon(prize.found === 2 ? 'crown' : 'Star'), headline),
    el('div', 'md-receipt', earned || `Best: ${h.moon.routes[b.lake].length} strokes`),
    el(
      'p',
      '',
      prize.found === 2
        ? 'Open Sky atlas for a new bedtime story.'
        : prize.found
          ? `${friend.kind} · ${h.moon.spirit === p.spirit ? 'Flying above Puddle' : 'Call from Sky atlas'}`
          : par
            ? 'Matched par!'
            : 'Match par for silk.',
    ),
    line(again, link('Sky atlas', 'atlas'), shore),
  );
  card.dataset.landed = par ? 'par' : 'safe';
  card.setAttribute('role', 'status');
  return card;
}
function controls({ draft, refresh, send }, b, p, pos, tip, move, key) {
  const can = b.mine && b.path.length < limit,
    token = { id: b.id, turn: b.turn };
  const pad = el('div', 'md-pad');
  for (const dir of ['W', 'N', 'S', 'E']) {
    const oar = button('', () => move(dir), 'md-oar', 'arrow');
    oar.dataset.oar = dir;
    oar.setAttribute('aria-label', `Paddle ${names[dir].toLowerCase()}`);
    oar.title = names[dir];
    oar.disabled = !can || !glide(p, pos, dir);
    if (tip === dir) oar.dataset.tip = 'yes';
    pad.append(oar);
  }
  const undo = button('Undo', () => send({ type: 'undoPaddle', ...token }), '', 'undo');
  undo.id = 'md-undo';
  undo.disabled = !b.mine || !b.path;
  const hint = button(
    'Hint',
    () => {
      draft.oarTip = tip ? null : key;
      refresh();
    },
    '',
    'relic',
  );
  hint.id = 'md-hint';
  hint.disabled = !can;
  hint.setAttribute('aria-pressed', String(!!tip));
  const ask = draft.toShore === key;
  const exit = button(
    ask ? 'Leave?' : 'Shore',
    () => {
      if (!ask && b.path) {
        draft.toShore = key;
        refresh();
        return;
      }
      draft.ashore = b.id;
      draft.lake = b.lake;
      send({ type: 'moor', ...token });
    },
    ask ? 'md-warn' : '',
  );
  exit.id = 'md-exit';
  let prompt = 'Swipe or use arrows · stop at lilies';
  if (ask)
    prompt = b.pair ? 'Leave? Your friend can finish solo.' : 'Leave this run? Tap Leave again.';
  else if (!b.mine) prompt = 'Your neighbor has the oar';
  else if (!can) prompt = 'Stroke limit · undo or restart';
  else if (tip) prompt = `Hint: paddle ${names[tip].toLowerCase()} ${marks[tip]}`;
  else if (pos.stars === 7) prompt = 'All three! Return to the lamp';
  else if (b.pair) prompt = 'Your turn · pass the oar with a push';
  else if (p.gates.length && b.path.length === 0) prompt = 'Violet rings jump to one another';
  else if (/[<>^v]/.test(p.cells)) prompt = 'Currents turn you mid-glide';
  else if (b.path) prompt = 'Sweep through the stars';
  const reset = button('Restart', () => send({ type: 'resetPond', ...token }));
  reset.disabled = !b.mine || !b.path;
  reset.id = 'md-reset';
  const title = el('p', 'md-guide', icon(b.pair ? 'crew' : 'cove'), prompt);
  title.setAttribute('role', 'status');
  const bar = el('div', 'md-deck', title, pad, line(undo, hint, reset, exit));
  // Some touch browsers suppress the native click immediately after a swipe.
  // Activate one in-place tap on release; leave mouse, keyboard and screen readers alone.
  let tap;
  bar.ontouchstart = (e) => {
    tap = e.touches.length === 1 ? e.touches[0] : null;
  };
  bar.ontouchcancel = () => {
    tap = null;
  };
  bar.addEventListener(
    'touchend',
    (e) => {
      const start = tap,
        t = e.changedTouches[0],
        btn = e.target.closest('button');
      tap = null;
      if (!e.cancelable || !btn) return;
      e.preventDefault();
      if (
        !start ||
        !t ||
        start.identifier !== t.identifier ||
        Math.hypot(t.clientX - start.clientX, t.clientY - start.clientY) > 16
      )
        return;
      if (btn.contains(document.elementFromPoint(t.clientX, t.clientY))) btn.click();
    },
    { passive: false },
  );
  bar.dataset.active = String(b.mine);
  return bar;
}
export function paddle(ctx, b) {
  const p = lakes[b.lake],
    pos = sail(p, b.path),
    key = `${b.id}:${b.turn}`;
  const lights = p.stars.filter((_, i) => pos.stars & (1 << i)).length;
  const tip = b.mine && ctx.draft.oarTip === key ? guide(p, pos)?.[0] : null;
  const move = (dir) => {
    if (b.mine && b.path.length < limit && glide(p, pos, dir))
      ctx.send({ type: 'paddle', id: b.id, turn: b.turn, dir });
  };
  const score = el(
    'div',
    'md-stars',
    ...[0, 1, 2].map((i) => el('span', i < lights ? 'lit' : '', icon('Star'))),
  );
  score.dataset.collected = lights;
  score.setAttribute('aria-label', `${lights} of 3 stars`);
  const header = el(
    'div',
    'md-banner',
    el('strong', '', p.name),
    score,
    el('span', 'md-count', `${b.path.length} moves`, el('b', '', `Par ${p.par}`)),
  );
  return [
    el(
      'div',
      'md-voyage',
      header,
      el('div', 'md-frame', surface(b, p, pos, tip, move)),
      b.prize ? result(ctx, b, p) : controls(ctx, b, p, pos, tip, move, key),
    ),
  ];
}
