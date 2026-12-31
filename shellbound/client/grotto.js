import { caves, families } from '../content/grotto.js';
import { stars, progress } from '../core/jewels.js';
import { el, link, line, detail, note, icon } from './ui.js';
import { playMine } from './mine.js';
export { gemKey } from './mine.js';
export { studio, fieldNotes } from './studio.js';
const entries = Object.entries;
const shortcuts = () =>
  line(
    Object.assign(link('Studio', 'studio', 'opal'), { id: 'gem-studio' }),
    link('Journal', 'fieldNotes', 'book'),
  );
const scene = (title, byline) =>
  el('div', 'gm-cover', el('strong', '', title), el('span', '', byline));
function receipt(g, h, act) {
  const { moves, pearl, opal, best } = g.prize,
    c = caves[g.key],
    f = families[c.family],
    clear = scene(c.name, moves <= c.par ? '★ Perfect cut' : 'All moths safe!');
  clear.id = 'gem-clear';
  Object.assign(clear.dataset, { moves, pearl, opal });
  const total = progress(h.gem, c.family);
  const loot = [pearl && '+1 pearl', opal && '+1 opal'].filter(Boolean);
  return [
    clear,
    detail(
      `${moves} picks · par ${c.par} · best ${best}`,
      loot.join(' · ') || 'Best score kept. Replay for a finer cut.',
    ),
    detail(
      `${f.name} · ${f.stone}`,
      total === 2
        ? 'Both chambers lit! Star spots and a journal story unlocked.'
        : 'Visit the other chamber for star spots and a story.',
    ),
    act('Back to chambers', 'leaveMine', { id: g.id, turn: g.turn }),
    shortcuts(),
  ];
}
export function grotto(ctx) {
  const { h, act, state } = ctx,
    g = state.mine;
  if (g?.invite) {
    const invite = g.invite === 'received';
    const data = { id: g.id, turn: g.turn };
    return [
      scene(caves[g.key].name, 'One cart · two picks'),
      note(
        invite ? 'Your neighbor saved a seat for you.' : 'Waiting for your neighbor to open Gems.',
      ),
      note(
        'Each kitten locks a cluster. Both break together. Choosing the same group spends just one pick.',
      ),
      ...(invite ? [act('Climb in', 'joinMine', data)] : []),
      act(invite ? 'Decline' : 'Withdraw invite', 'leaveMine', data, true, ''),
    ];
  }
  if (g?.prize) return receipt(g, h, act);
  if (g) return playMine(ctx, g);
  const record = h.gem.records,
    wins = Object.keys(record).length,
    count = stars(h.gem),
    hero = scene('Gemfall Grotto', `${wins} / ${entries(caves).length} clear · ${count} stars`);
  Object.assign(hero.dataset, { wins, stars: count });
  const out = [
    hero,
    shortcuts(),
    note(
      'Tap 2 or more matching crystals that touch along an edge. Crack them to drop the moths out of the bottom. A starred crystal blasts its row and column.',
    ),
  ];
  if (state.peer && !state.linked) out.push(act('Build bridge to mine together', 'bridge'));
  function enter(key, pair) {
    const b = act(
      pair ? 'Duo' : 'Dig',
      'digIn',
      { key, pair, bridge: state.bridgeId, after: 0 },
      true,
      pair ? 'gold' : 'green',
    );
    b.dataset.chamber = key;
    b.dataset.team = pair ? 'yes' : 'no';
    b.setAttribute('aria-label', `${pair ? 'Invite to' : 'Dig in'} ${caves[key].name}`);
    return b;
  }
  for (const [k, c] of entries(caves)) {
    const f = families[c.family],
      lit = record[k],
      seal = icon(lit && lit <= c.par ? 'Star' : lit ? 'check' : 'opal');
    seal.style.color = '#' + f.trim.toString(16).padStart(6, '0');
    out.push(
      el(
        'div',
        'gm-level',
        seal,
        detail(c.name, `${f.stone} · par ${c.par}${lit ? ' · best ' + lit : ''}`),
        enter(k, false),
        state.linked ? enter(k, true) : null,
      ),
    );
  }
  out.push(
    note(
      'First clear: 1 pearl. Match par for an opal. Finish all chambers for Raspberry geode, then earn every star for Star prism.',
    ),
    link('Shell dyes', 'dyes', 'dyes'),
  );
  return out;
}
