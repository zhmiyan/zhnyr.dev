import { crops, items, plans } from '../content/world.js';
import { spots } from '../content/lantern.js';
import { layout } from '../core/workshop.js';
import { el, detail, link, button, line, icon, note } from './ui.js';
const entries = Object.entries;
const seconds = (bed, now) => Math.max(0, Math.ceil((bed.ready - now) / 1000));
export function tickBeds(panel, h, t) {
  for (const counter of panel.querySelectorAll('[data-growing]')) {
    const n = seconds(h.beds[counter.dataset.growing], t);
    if (!n) return true;
    if (counter.textContent !== `${n}s`) counter.textContent = `${n}s`;
  }
  return false;
}
export function garden({ h, act, now, draft, refresh }) {
  const selected = h.beds[draft.bed] === null ? draft.bed : h.beds.indexOf(null);
  const lens = el('div', 'plots');
  lens.dataset.lens = 'garden';
  for (const [slot, bed] of h.beds.entries()) {
    const wait = bed && seconds(bed, now),
      label = `Bed ${slot + 1} · ${bed ? items[bed.id] : 'Empty'}`;
    const select = () => {
      draft.bed = slot;
    };
    const b = bed
      ? act('', 'harvest', { slot }, !wait, 'plot')
      : button(
          '',
          () => {
            select();
            refresh();
          },
          'plot',
        );
    if (bed) b.addEventListener('click', select, { capture: true });
    const verb = el(
      'span',
      'plot-state',
      wait ? `${wait}s` : bed ? 'Harvest' : selected === slot ? 'Plant here' : 'Select',
    );
    if (wait) verb.dataset.growing = slot;
    if (!bed) b.setAttribute('aria-pressed', String(slot === selected));
    b.dataset.bed = slot;
    b.append(
      el('span', 'plot-icon', icon(bed?.id ?? 'garden')),
      el('span', 'plot-label', el('strong', '', label), verb),
    );
    lens.append(b);
  }
  const tray = el(
    'div',
    'tray potting',
    line(
      detail(
        selected >= 0 ? `Seeds for bed ${selected + 1}` : 'All three beds planted',
        selected >= 0 ? 'Free to plant · travel ripens all beds' : 'Tap a ripe bed to pick it.',
      ),
      link('Cook', 'kitchen', 'kitchen'),
    ),
  );
  if (selected >= 0) {
    const seeds = el('div', 'seed-tray');
    for (const [id, c] of entries(crops)) {
      const b = act('', 'plant', { slot: selected, id }, true, 'grain');
      b.append(
        icon(id),
        c.name,
        el('small', '', `${c.seconds / (h.built.includes('mill') ? 2 : 1)}s`),
      );
      b.setAttribute('aria-label', `Plant ${c.name} in bed ${selected + 1}`);
      seeds.append(b);
    }
    tray.append(seeds);
  }
  return [lens, tray];
}
export function arrange({ h, act, draft, refresh }) {
  if (!h.built.length)
    return [
      note('Build your first decoration to give it a home on the shell.'),
      link('Workshop', 'shop', 'shop'),
    ];
  const id = h.built.includes(draft.piece) ? draft.piece : h.built[0];
  const filled = entries(layout(h));
  const occupied = (slot) => filled.find(([, key]) => key === slot)?.[0];
  const current = h.shown.includes(id) ? h.positions[id] : null;
  if (occupied(draft.preview)) draft.preview = null;
  const preview = draft.preview;
  const lens = el('div', 'platform');
  lens.dataset.lens = 'arrange';
  if (preview) {
    lens.dataset.model = id;
    lens.dataset.target = preview;
  }
  const list = el(
    'select',
    'piece',
    ...h.built.map((k) => new Option(plans[k].name + (h.shown.includes(k) ? '' : ' · packed'), k)),
  );
  list.value = id;
  list.setAttribute('aria-label', 'Choose decoration');
  list.onchange = () => {
    draft.piece = list.value;
    draft.preview = null;
    refresh();
  };
  const toggle = act(
    current ? 'Pack' : 'Display',
    'toggle',
    { id },
    !!current || filled.length < Object.keys(spots).length,
    '',
  );
  const pads = el('div', 'pads');
  for (const [slot, name] of entries(spots)) {
    const piece = occupied(slot);
    const b = button(
      '',
      () => {
        draft.preview = slot === preview ? null : slot;
        refresh();
      },
      'spot',
    );
    b.dataset.preview = b.dataset.slot = slot;
    b.disabled = !!piece && piece !== id;
    b.setAttribute('aria-pressed', String(slot === (preview || current)));
    b.append(icon(piece || 'move'), el('span', '', name));
    b.setAttribute('aria-label', `${name}: ${piece ? plans[piece].name : 'Open'}`);
    pads.append(b);
  }
  const cancel = button('Cancel', () => {
    draft.preview = null;
    refresh();
  });
  return [
    lens,
    el(
      'div',
      'tray furnishing',
      line(list, preview ? cancel : toggle),
      pads,
      preview
        ? act(`Place at ${spots[preview]}`, 'place', { id, slot: preview })
        : line(
            el(
              'small',
              '',
              filled.length === Object.keys(spots).length
                ? 'Pack a piece to free a spot.'
                : 'Tap a spot for a preview.',
            ),
            link('Build', 'shop', 'shop'),
          ),
    ),
  ];
}

// Only the local renderer sees this projection. Never mutate a home or dispatch on preview.
export function dressed(h, { lens, model, target } = {}) {
  if (lens === 'garden')
    return { ...h, shown: h.shown.filter((id) => !['bank', 'east'].includes(h.positions[id])) };
  if (
    lens !== 'arrange' ||
    !h.built.includes(model) ||
    !Object.hasOwn(spots, target) ||
    Object.values(layout(h)).includes(target)
  )
    return h;
  return {
    ...h,
    shown: h.shown.includes(model) ? h.shown : [...h.shown, model],
    positions: { ...h.positions, [model]: target },
  };
}
