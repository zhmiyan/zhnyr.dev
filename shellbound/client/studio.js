import { families } from '../content/grotto.js';
import { progress } from '../core/jewels.js';
import { el, button, line, icon, detail, link, note } from './ui.js';
import { photoButton } from './keepsake.js';
const entries = Object.entries;
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
function swatch(k) {
  const chip = el('span', 'gm-sample');
  chip.style.backgroundColor = hex(families[k].wing);
  return chip;
}
export function fieldNotes({ h }) {
  const out = [
    line(link('Grotto', 'grotto', 'dig'), link('Studio', 'studio', 'opal')),
    note(
      'Rescue a family to meet a moth and unlock its stone. Clear both chambers for star spots and a story.',
    ),
  ];
  for (const [key, v] of entries(families)) {
    const n = progress(h.gem, key);
    const story = el(
      'article',
      'gm-entry',
      line(
        swatch(key),
        detail(n ? v.name : 'Unseen', `${v.stone} · ${n}/2 chambers`),
        icon(n === 2 ? 'Star' : 'book'),
      ),
    );
    if (n === 2) story.append(el('p', '', v.tale));
    out.push(story);
  }
  return out;
}
function choice(id, title, options, value, change) {
  const node = el('select');
  node.id = id;
  node.setAttribute('aria-label', title);
  for (const [k, label] of options) node.add(new Option(label, k));
  node.value = value;
  node.onchange = () => change(node.value);
  return node;
}
export function studio(ctx) {
  const { h, act, draft, refresh } = ctx,
    gem = h.gem,
    owned = entries(families).filter(([k]) => progress(gem, k));
  if (!owned.length)
    return [
      el('div', 'gm-cover', el('strong', '', 'Jewel studio')),
      note(
        'Clear a chamber first. Your first glow moth will follow Puddle, and you can set its stone in all three sockets.',
      ),
      link('Pick a chamber', 'grotto', 'dig'),
    ];
  const p = (draft.brooch ??= {
    moth: gem.moth ?? owned[0][0],
    jewels: gem.jewels.length ? [...gem.jewels] : Array(3).fill(owned[0][0]),
  });
  const flat = document.querySelector('#world').classList.contains('paper');
  const lens = el('div', 'gm-portrait');
  lens.brooch = { ...p, spotted: progress(gem, p.moth) === 2 };
  Object.assign(lens.dataset, { lens: 'studio', worn: gem.jewels.join('-'), moth: p.moth });
  const f = families[p.moth],
    selected = p.moth === gem.moth;
  if (flat)
    lens.append(
      el(
        'div',
        'gm-token',
        '🦋',
        el('span', '', f.name),
        el('div', 'gm-line', ...p.jewels.map(swatch)),
      ),
    );
  const changing = p.jewels.join() !== gem.jewels.join();
  const moth = choice(
    'gm-moth',
    'Glow moth',
    owned.map(([k, m]) => [k, m.name]),
    p.moth,
    (k) => {
      p.moth = k;
      refresh();
    },
  );
  const buddy = selected
    ? act('Rest', 'glimmer', { id: null }, true, '')
    : act('Follow', 'glimmer', { id: p.moth });
  const stones = el('div', 'gm-line gm-stones');
  for (const [i, key] of p.jewels.entries()) {
    const select = choice(
      'stone-' + i,
      ['Left stone', 'Center stone', 'Right stone'][i],
      owned.map(([k, m]) => [k, m.stone]),
      key,
      (k) => {
        p.jewels[i] = k;
        refresh();
      },
    );
    select.style.borderBottomColor = hex(families[key].wing);
    stones.append(select);
  }
  const wear = act(
    changing ? 'Wear chain' : 'Wearing',
    'setStones',
    { jewels: [...p.jewels] },
    changing,
    'gold',
  );
  wear.id = 'gm-wear';
  const remove = act('Remove', 'setStones', { jewels: [] }, !!gem.jewels.length, '');
  const links = el(
    'div',
    'gm-line',
    link('Journal', 'fieldNotes', 'book'),
    link('Gems', 'grotto', 'dig'),
  );
  if (!flat) {
    const photo = photoButton(ctx, `gemfall-${p.moth}`);
    photo.id = 'gem-photo';
    links.prepend(photo);
  }
  const tip = `${selected ? 'Following' : 'Preview'} · ${lens.brooch.spotted ? 'Star spots' : 'One chamber left'}`;
  const status = el('div', 'gm-status', tip);
  status.dataset.feedback = tip;
  status.setAttribute('role', 'status');
  const title = el(
    'div',
    'gm-title',
    el('strong', '', f.name),
    el('small', '', `Jewel studio · ${owned.length} of ${entries(families).length}`),
  );
  const tray = el(
    'div',
    'gm-tray',
    el('div', 'gm-line', moth, buddy),
    stones,
    el('div', 'gm-line', wear, remove),
    links,
    status,
  );
  const shell = el('section', 'gm-play gm-studio', title, lens, tray);
  shell.dataset.flat = flat ? 'yes' : 'no';
  return [shell];
}
