import { caves, shards } from '../content/grotto.js';
import { side, dig, crack, blast, group, advice, choices } from '../core/gemfall.js';
import { el, button, icon } from './ui.js';
const yes = (v) => (v ? 'yes' : 'no');
function message(g, state, selected, plan, release, blocked, help) {
  if (g.held !== null) return 'Pick locked. Waiting for your partner…';
  if (help) return 'No clear route found. Undo or restart.';
  if (blocked) return 'No groups left. Undo or retry for free.';
  if (selected !== null)
    return `${plan.gone.size} crystals · ${plan.bursts} ${plan.bursts === 1 ? 'burst' : 'bursts'} · ${release} free`;
  if (g.partner !== null) return 'Blue is their pick. Match it to spend just one.';
  return state.moves
    ? 'Bring every moth down to the arrows.'
    : 'Match 2 or more. Tap twice to crack.';
}
function mark(tile, symbol, flat) {
  if (symbol === '.') return;
  if (symbol === '*') {
    tile.classList.add('gm-rest');
    if (flat) tile.append(el('span', '', '🦋'));
    tile.title = 'Glow moth · clear the gems below';
    return;
  }
  const k = symbol.toLowerCase(),
    cut = shards[k],
    charged = k !== symbol;
  tile.title = `${cut.name}${charged ? ' · star blast' : ''}`;
  if (flat) {
    const face = el('span', 'gm-cut', cut.mark);
    face.style.color = '#' + cut.color.toString(16).padStart(6, '0');
    tile.append(face);
  }
  if (charged) tile.append(el('i', 'gm-plus', '★'));
}
export function playMine({ draft, refresh, act, send }, g) {
  const c = caves[g.key],
    state = dig(c.tiles, g.path),
    data = { id: g.id, turn: g.turn };
  const revision = `${g.id}:${g.turn}`;
  if (draft.crystal?.revision !== revision) draft.crystal = { revision, pick: null };
  const edit = draft.crystal,
    selected = g.held ?? edit.pick,
    foe = g.partner === null ? [] : group(state.tiles, g.partner);
  const targets = [selected, g.partner].filter((n) => n !== null),
    plan = targets.length ? blast(state.tiles, targets) : null;
  const release = plan ? state.left - crack(state, targets).left : 0,
    blocked = choices(state.tiles).length === 0;
  const locked = g.held !== null,
    flat = document.querySelector('#world').classList.contains('paper');
  const board = el('div', 'gm-grid');
  board.crystals = { board: state, key: g.key };
  Object.assign(board.dataset, {
    lens: 'mine',
    pair: yes(g.pair),
    left: state.left,
    held: g.held ?? '-',
    partner: g.partner ?? '-',
    moves: state.moves,
    turn: g.turn,
  });
  board.setAttribute('aria-label', `${c.name}, ${state.left} moths to free`);
  function select(i) {
    if (i !== null && i === selected) {
      send({ type: 'chip', ...data, slot: i });
      return;
    }
    edit.help = false;
    edit.pick = i;
    refresh();
  }
  for (let slot = 0; slot < state.tiles.length; slot++) {
    const cluster = group(state.tiles, slot),
      at = cluster[0],
      active = cluster.length > 0,
      chosen = active && at === selected;
    const cell = active ? button('', () => select(at), 'gm-cell') : el('span', 'gm-cell');
    if (active) {
      cell.disabled = locked;
      cell.setAttribute('aria-pressed', String(chosen));
    }
    mark(cell, state.tiles[slot], flat);
    Object.assign(cell.dataset, {
      chip: slot,
      clears: yes(plan?.gone.has(slot)),
      friend: yes(foe.includes(slot)),
    });
    if (cell.title)
      cell.setAttribute(
        'aria-label',
        `${cell.title} · row ${Math.floor(slot / side) + 1} column ${(slot % side) + 1}${active ? ' · ' + cluster.length + ' linked' : ''}`,
      );
    board.append(cell);
  }
  const hint = button(
    'Hint',
    () => {
      const answer = advice(state);
      edit.help = !answer;
      edit.pick = answer?.[0] ?? null;
      refresh();
    },
    '',
    'lamp',
  );
  hint.id = 'gem-hint';
  hint.disabled = locked || blocked;
  const confirm = locked
    ? act('Unlock', 'unpick', data, true, 'gold')
    : act(
        g.pair ? 'Lock pick' : 'Crack',
        'chip',
        { ...data, slot: selected },
        selected !== null,
        'gold',
      );
  const cancel = button('Cancel', () => select(null));
  cancel.id = 'gem-cancel';
  cancel.disabled = locked || selected === null;
  const label = el(
    'div',
    'gm-title',
    el('strong', '', c.name),
    el('small', '', g.pair ? 'Moths to the bottom · Duo' : 'Guide moths to the bottom'),
  );
  const stats = el(
    'div',
    'gm-meter',
    el(
      'strong',
      '',
      icon('dig'),
      `${state.moves} ${state.moves === 1 ? 'pick' : 'picks'} · par ${c.par}`,
    ),
    el('strong', '', icon('Spark'), `${state.left} left`),
  );
  const info = message(g, state, selected, plan, release, blocked, edit.help),
    status = el('div', 'gm-status', info);
  status.dataset.feedback = info;
  status.setAttribute('role', 'status');
  const canEdit = !!state.moves && !locked && g.partner === null;
  const tray = el(
    'div',
    'gm-tray',
    stats,
    status,
    el('div', 'gm-line', confirm, cancel),
    el(
      'div',
      'gm-line',
      hint,
      act('Undo', 'rewindGem', data, canEdit, ''),
      act('Retry', 'resetGem', data, canEdit, ''),
    ),
    act(g.pair ? 'Leave cart' : 'Leave chamber', 'leaveMine', data, true, 'gm-leave'),
  );
  const shell = el('section', 'gm-play', label, board, tray);
  shell.dataset.flat = yes(flat);
  return [shell];
}
export function gemKey(e, body) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  const grid = body.querySelector('.gm-grid');
  if (!grid) return;
  const key = e.key.toLowerCase(),
    shortcut = {
      h: '#gem-hint',
      z: '[data-act=rewindGem]',
      r: '[data-act=resetGem]',
      c: '[data-act=chip]',
    }[key];
  if (shortcut) {
    e.preventDefault();
    body.querySelector(shortcut)?.click();
    return;
  }
  const step = { arrowup: -side, arrowdown: side, arrowleft: -1, arrowright: 1 }[key];
  if (!step) return;
  e.preventDefault();
  let slot = grid.contains(e.target) ? Number(e.target.dataset.chip) : -1;
  if (slot === -1) {
    grid.querySelector('button:enabled')?.focus();
    return;
  }
  for (let i = 0; i < side; i++) {
    if ((step === 1 && slot % side === side - 1) || (step === -1 && slot % side === 0)) break;
    slot += step;
    const n = grid.querySelector(`button[data-chip="${slot}"]:enabled`);
    if (n) {
      n.focus();
      break;
    }
  }
}
