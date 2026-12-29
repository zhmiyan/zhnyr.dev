import { parcels, postRun } from '../content/lost.js';
import { islands, ports, rings, wings } from '../content/sky.js';
import { items, crops } from '../content/world.js';
import { recipes } from '../content/lantern.js';
import { optimal, suggest, footprint } from '../core/sun.js';
import { countLit, bonds, ownsWing } from '../core/roost.js';
import { cruise } from '../core/airspace.js';
import { nextPort } from './helm.js';
import { button, link, icon, el, note, row, line, detail } from './ui.js';
import cover from './skywilds.webp';
const color = (n) => '#' + n.toString(16).padStart(6, '0');
const golds = (a) => Object.keys(a.lit).filter((k) => a.lit[k] === optimal(k)).length;
function journal(k, draft, label = 'Visit') {
  const jump = link(label, 'roost');
  jump.dataset.roost = k;
  jump.onclick = () => {
    draft.nest = k;
  };
  return jump;
}
function chart(k, draft) {
  const jump = link('Chart', 'sky', 'heading');
  jump.onclick = () => {
    draft.route = k;
  };
  jump.dataset.chart = k;
  return jump;
}
export function hangar({ state, h, draft, act }) {
  const a = h.air,
    n = countLit(a),
    marks = golds(a),
    m = state.airship;
  const image = el('img');
  image.src = cover;
  image.alt = 'Puddle sails through a sea of floating islands.';
  const top = el(
    'div',
    'air-cover',
    image,
    el('strong', '', `${n} / 6 awake`),
    el('span', '', `${a.rings.length} rings · ${marks} gold`),
  );
  top.dataset.stars = marks;
  const customize = Object.entries(wings).map(([id, w]) => {
    const own = ownsWing(a, id),
      active = a.wing === id;
    const badge = icon('sky');
    badge.style.fill = color(w.color);
    badge.style.color = color(w.edge);
    return row(
      badge,
      detail(
        w.name,
        own
          ? ''
          : w.mail
            ? 'Find all six letters'
            : w.final
              ? 'Wake Morrow'
              : `Wake ${w.need} dragon${w.need === 1 ? '' : 's'}`,
      ),
      act(active ? 'Flying' : own ? 'Equip' : 'Locked', 'plumes', { id }, own && !active),
    );
  });
  const guide = ports.map((k) => {
    const v = islands[k],
      best = a.lit[k],
      found = a.rings.filter((i) => rings[i].key === k).length;
    const flag = icon(best ? 'Star' : 'flag');
    flag.style.fill = color(v.gem);
    const record = row(
      flag,
      detail(
        v.name,
        best
          ? `${v.dragon} · ${a.gifts[k] ?? 0}/3 hearts · Best ${best}/${optimal(k)}`
          : `${found} / 3 wind rings`,
      ),
      best ? journal(k, draft, a.dragon === k ? 'Riding' : 'Visit') : chart(k, draft),
    );
    record.dataset.hatched = best ? 'yes' : 'no';
    return record;
  });
  const gear = [
    ['wear', 'aviator', 'Cloud pilot', 'Three beacons', n >= 3],
    ['dye', 'horizon', 'First horizon', 'Wake Morrow', !!a.lit.spire],
    ['dye', 'opalwing', 'Dragon opal', 'All 18 hearts', bonds(a) === 18],
  ];
  return [
    top,
    line(
      link(m?.bell || m?.result ? 'Continue' : 'To the sky', 'sky', 'sky'),
      state.room ? link('Caravan', 'crew', 'crew') : link('Mail trail', 'letters', 'tide'),
    ),
    note(
      'Six dragons are asleep. Follow each trail of gold rings, light its beacon, then return to Bellspire to wake Morrow.',
    ),
    note(
      'Steer with a drag, tap a spot, or use WASD. Fly trail (E) follows the selected route. Choose a flag on Map (M) to change course.',
    ),
    link(`Morrow’s lost mail · ${a.letters.length}/6`, 'letters', 'tide'),
    el('h3', '', 'Dragon roost · ' + bonds(a) + '/18 hearts'),
    ...guide,
    row(
      icon('beacon'),
      detail(
        'Bellspire',
        a.lit.spire
          ? 'Morrow is awake!'
          : n === ports.length
            ? 'The last bell awaits'
            : 'Light all six islands',
      ),
      chart('spire', draft),
    ),
    el('h3', '', 'Wings & keepsakes'),
    note(
      `Cruising at ${cruise(a).toFixed(1)} m/s. Each rescue and every heart makes Puddle faster. Wing colors are cosmetic.`,
    ),
    ...customize,
    ...gear.map(([type, id, name, condition, unlocked]) => {
      const worn = h.hat === id || h.dye === id;
      return row(
        icon(type === 'wear' ? 'hats' : 'dyes'),
        detail(name, unlocked ? 'Yours' : condition),
        act(worn ? 'Worn' : 'Wear', type, { id }, unlocked && !worn),
      );
    }),
    note(
      'In Play together, build a bridge, fly through your own rings and tune the same beacon. Each pilot must tap a star to earn a reward. Your last lit island is a checkpoint.',
    ),
    line(link('Garden', 'garden', 'garden'), link('Kitchen', 'kitchen', 'kitchen')),
  ];
}
function gift(ctx, k, stage) {
  const { act, h } = ctx,
    wish = islands[k].care[stage];
  if (!wish) return el('div', 'air-gift', icon('heart'), 'Bond complete · Golden crest');
  const [item, title] = wish,
    has = h.bag[item] > 0;
  const dest = crops[item]
    ? 'garden'
    : Object.hasOwn(recipes, item)
      ? 'kitchen'
      : item === 'fish'
        ? 'fish'
        : {
              reed: 'lake',
              wood: 'meadow',
              opal: 'peak',
              cap: 'hollow',
              conch: 'cove',
              honey: 'grove',
            }[item] === h.place
          ? 'trail'
          : 'map';
  const label = { garden: 'Plant', kitchen: 'Cook', fish: 'Fish', trail: 'Gather', map: 'Travel' }[
    dest
  ];
  return line(
    detail(title, `${items[item]} · ${h.bag[item]}/1`),
    has ? act('Give', 'tendDragon', { id: k, stage }) : link(label, dest, dest),
  );
}
export function roost(ctx) {
  const { h, act, draft } = ctx,
    a = h.air,
    unlocked = ports.filter((k) => a.lit[k]);
  if (!unlocked.length)
    return [note('Light an island beacon to meet your first dragon.'), link('Fly', 'sky', 'sky')];
  const k = unlocked.includes(draft.nest) ? draft.nest : (a.dragon ?? unlocked[0]),
    isle = islands[k],
    on = a.dragon === k,
    stage = a.gifts[k] ?? 0;
  const lens = el('div', 'air-window');
  lens.dataset.lens = 'roost';
  lens.dataset.buddy = k;
  lens.dataset.rank = stage;
  lens.dataset.equipped = on ? 'yes' : 'no';
  lens.portrait = { key: k, stage, theme: draft.weather ?? 'day' };
  const hearts = el(
    'span',
    'air-hearts',
    ...[0, 1, 2].map((i) => el('i', i < stage ? 'full' : '', icon('heart'))),
  );
  hearts.setAttribute('aria-label', `${stage} of 3 hearts`);
  const title = el('div', 'air-capt', el('strong', '', isle.dragon), hearts);
  const call = act(on ? 'Rest' : 'Call', 'dragon', { id: on ? null : k }, true, 'gold');
  call.dataset.id = k;
  const card = el(
    'div',
    'air-paper air-roost',
    el('b', '', `${isle.name} · ${on ? 'Flying with you' : 'At the roost'}`),
    el('p', '', isle.tale),
    gift(ctx, k, stage),
    line(call, link('Log', 'hangar', 'book'), link('Fly', 'sky', 'sky')),
  );
  return [el('div', 'air-story', title, lens, card)];
}
function victory({ h, draft, send, state }, b) {
  const { key: k, pearl, silk, gifts, n, first } = b,
    isle = islands[k],
    end = k === 'spire';
  const lens = el('div', 'air-window');
  lens.dataset.lens = 'celebration';
  lens.dataset.celebrate = k;
  lens.portrait = {
    key: k,
    stage: h.air.gifts[k] ?? 0,
    theme: end ? 'auroraLight' : (draft.weather ?? 'day'),
  };
  const next = button(
    end ? 'Free flight' : 'Fly on',
    () => {
      draft.route = nextPort(h.air);
      if (end) draft.weather = 'auroraLight';
      send({ type: 'undock', id: state.airship.id });
    },
    'green',
    'sky',
  );
  next.id = 'skyNext';
  const earned = [pearl && `+${pearl} pearls`, silk && '+1 silk', ...gifts].filter(Boolean);
  const caption = end ? 'Morrow rises' : first ? `${isle.dragon} hatched!` : 'Beacon restored';
  const top = el(
    'div',
    'air-capt',
    icon(n === optimal(k) ? 'Star' : 'beacon'),
    el('strong', '', caption),
  );
  const card = el(
    'div',
    'air-paper air-result',
    el('b', '', `${isle.name} · ${n} moves · Par ${optimal(k)}`),
    el('p', '', isle.tale),
    el('div', 'air-pay', earned.join(' · ') || 'Already collected'),
    line(link('Flight log', 'hangar', 'book'), next),
  );
  return [el('div', 'air-story', top, lens, card)];
}
function beacon({ state, draft, refresh, act }, b) {
  const { key, id, turn, joined, mask, moves } = b,
    isle = islands[key];
  const header = el(
    'div',
    'air-capt',
    el('strong', '', isle.name),
    el('span', '', `${moves} · Par ${optimal(key)}`),
  );
  const lens = el('div', 'air-window');
  Object.assign(lens.dataset, { lens: 'beacon', joined: joined ? 'yes' : 'no', turn, moves });
  lens.portrait = { key, theme: draft.weather ?? 'day', beacon: true };
  const board = el('div', 'air-stars'),
    tag = `${id}:${turn}`,
    hint = draft.nudge === tag ? suggest(key, mask) : null;
  for (let i = 0; i < 9; i++) {
    const bright = !!(mask & (1 << i));
    const star = act('', 'ringBell', { id, turn, slot: i }, moves < 99, 'air-star');
    star.dataset.note = i;
    star.setAttribute('aria-pressed', String(bright));
    star.setAttribute('aria-label', `${i + 1} · ${bright ? 'Lit' : 'Dark'} star`);
    star.append(icon('Star'));
    if (hint === i) {
      star.dataset.hint = 'yes';
      star.append(el('span', '', icon('arrow')));
    }
    const paint = () => {
      for (const j of footprint(key, i)) board.children[j]?.classList.add('touched');
    };
    const clear = () => {
      for (const n of board.children) n.classList.remove('touched');
    };
    star.onpointerenter = star.onfocus = paint;
    star.onpointerleave = star.onblur = clear;
    board.append(star);
  }
  const guide = button(
    'Hint',
    () => {
      draft.nudge = hint === null ? tag : null;
      refresh();
    },
    'gold',
    'light',
  );
  guide.id = 'skyHint';
  const intro = joined
    ? b.helped
      ? b.other
        ? 'Both pilots have a share'
        : 'Give your friend a turn'
      : 'Tap a star to earn your share'
    : state.linked
      ? 'Tune here together to share the light'
      : 'Light all nine stars';
  const tip =
    moves === 99
      ? 'Move limit · reset to continue'
      : `Tap to flip a star and its ${isle.mask === 'cross' ? 'side neighbors (+)' : 'diagonal neighbors (×)'}.`;
  const card = el(
    'div',
    'air-paper air-puzzle',
    el('b', '', intro),
    el('p', '', tip),
    board,
    line(
      guide,
      act('Reset', 'resetBell', { id, turn }, !!moves, ''),
      act('Leave', 'undock', { id: state.airship.id }, true, ''),
    ),
  );
  return [el('div', 'air-story air-ritual', header, lens, card)];
}
export function starKey(e, body) {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  const k = e.key.toLowerCase();
  if (!body.querySelector('.air-stars')) return;
  if (k === 'h') body.querySelector('#skyHint').click();
  if (/^[1-9]$/.test(k)) body.querySelector(`[data-note="${Number(k) - 1}"]`).click();
}
export function sky(ctx) {
  const p = ctx.state.airship;
  if (!p) return [note('Spreading Puddle’s wings…')];
  if (p.result) return victory(ctx, p.result);
  if (p.bell) return beacon(ctx, p.bell);
  const lens = el('div', 'air-field');
  lens.dataset.lens = 'air';
  return [lens];
}

export function letters({ h }) {
  const found = h.air.letters;
  return [
    line(link('Fly', 'sky', 'sky'), link('Log', 'hangar', 'book')),
    el('h3', '', `Morrow’s lost mail · ${found.length}/6`),
    note(
      'Six red mail balloons drift off the gold trails. Look for envelopes on Map, then steer to them yourself. Each carries one treat. Collect all six for Love letters wings.',
    ),
    ...postRun.map((k, i) => {
      const p = parcels[k];
      return found.includes(k)
        ? el(
            'details',
            'mail-leaf',
            el('summary', '', `${i + 1} · ${p.title} · ${items[p.item]}`),
            el('p', '', p.line),
          )
        : row(icon('tide'), detail(`Letter ${i + 1}`, p.clue));
    }),
  ];
}
