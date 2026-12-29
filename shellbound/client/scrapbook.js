import { pieces, scenes, positions } from '../content/nook.js';
import { items } from '../content/world.js';
import { matchScene } from '../core/nook.js';
import { el, icon, note, line, detail, link } from './ui.js';

const back = () => Object.assign(link('Back to cottage', 'nook', 'home'), { id: 'nk-back' });
export function readyStories(n) {
  return Object.keys(scenes).filter((id) => !n.stories.includes(id) && matchScene(n, id));
}
export function cabinet({ state, h, draft, act }) {
  const n = h.nook;
  if (state.inside.guest)
    return [back(), note('Head home to make furniture.'), act('Go home', 'cross')];
  const list = [
    line(back(), link('Scrapbook', 'memories', 'book')),
    note(
      `${n.owned.length} of ${Object.keys(pieces).length} pieces · Make each once. You can put pieces away and bring them back for free.`,
    ),
  ];
  // Keep the recipe order stable so a second tap never buys a different piece.
  for (const [id, p] of Object.entries(pieces)) {
    const owned = n.owned.includes(id),
      slot = n.layout.indexOf(id),
      cost = Object.entries(p.cost ?? {});
    const status = owned
      ? slot < 0
        ? 'In the cupboard'
        : positions[slot]
      : cost.map(([k, v]) => `${items[k]} ${h.bag[k]}/${v}`).join(' · ');
    const action = owned
      ? link('Place', 'nook', 'move')
      : act(
          'Make',
          'makeInside',
          { id, revision: n.revision },
          cost.every(([k, v]) => h.bag[k] >= v),
        );
    if (owned) {
      action.dataset.choose = id;
      action.onclick = () => {
        draft.inside = { mode: 'arrange', id };
      };
    }
    list.push(line(icon(p.icon), detail(p.name, status), action));
  }
  return list;
}
export function memories({ state, h, act }) {
  if (state.inside.guest)
    return [back(), note('Only you can read your scrapbook.'), act('Go home', 'cross')];
  const n = h.nook,
    ready = readyStories(n),
    count = n.stories.length,
    all = Object.entries(scenes);
  const list = [
    line(back(), link('Craft', 'cabinet', 'shop')),
    detail(
      `${count} / ${all.length} memories`,
      count === all.length
        ? 'Patchwork quilt unlocked in Shell dyes!'
        : 'Each new story earns a pearl and a star biscuit. Fill the book for a Patchwork quilt shell.',
    ),
    note(
      'Place the pair in consecutive spots around the rug (6 touches 1). Choose day or night in the cottage, then come back here.',
    ),
  ];
  if (count === all.length) list.push(link('Try the quilt', 'dyes', 'dyes'));
  for (const [id, s] of all) {
    const saved = n.stories.includes(id),
      pair = s.pair.map((k) => pieces[k].name).join(' + '),
      status = ready.includes(id)
        ? 'Ready'
        : s.pair.some((k) => !n.owned.includes(k))
          ? 'Craft first'
          : !matchScene({ ...n, night: s.night }, id)
            ? 'Arrange'
            : s.night
              ? 'Set night'
              : 'Set day';
    const lineItem = el(
      'article',
      'nk-story',
      line(
        icon(saved ? 'heart' : s.night ? 'night' : 'day'),
        detail(s.name, `${s.night ? 'Night' : 'Day'} · ${pair}`),
      ),
    );
    if (saved) {
      lineItem.dataset.memory = id;
      lineItem.append(el('p', '', s.body));
    } else
      lineItem.append(
        act(
          ready.includes(id) ? 'Save memory' : status,
          'remember',
          { id, revision: n.revision },
          ready.includes(id),
        ),
      );
    list.push(lineItem);
  }
  return list;
}
