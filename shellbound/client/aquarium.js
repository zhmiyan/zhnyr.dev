import { animals, reefs, waters, capacity } from '../content/reef.js';
import { rescues, relics } from '../core/reef.js';
import { el, icon, line, link, button, note, detail } from './ui.js';
import { photoButton } from './keepsake.js';
const id = (i, node) => Object.assign(node, { id: 'reef-' + i });
const swatch = (k) => {
  const dot = el('i', 'br-tint');
  dot.style.background = '#' + animals[k].color.toString(16).padStart(6, '0');
  return dot;
};
export function nursery(ctx) {
  const { h, draft, refresh } = ctx,
    r = h.reef,
    star = r.school[0];
  if (!star)
    return [
      el('div', 'br-cover', el('strong', '', 'Room to swim')),
      note(
        'Complete a dive and your first rescued friends will arrive here. Pick up to five in the album.',
      ),
      link('Visit the reefs', 'reef', 'lake'),
      link('Sea album', 'reefbook', 'book'),
    ];
  const flat = document.querySelector('#world').classList.contains('paper');
  const stage = el('div', 'br-tank');
  stage.tank = { water: r.water, school: r.school, feed: draft.bites ?? 0 };
  Object.assign(stage.dataset, {
    lens: 'nursery',
    water: r.water,
    star,
    fed: draft.bites ? 'yes' : 'no',
  });
  if (flat)
    for (const [i, k] of r.school.entries()) {
      const badge = el('span', 'br-resident', swatch(k), animals[k].name);
      badge.style.left = ['50%', '24%', '76%', '24%', '76%'][i];
      badge.style.top = ['50%', '24%', '76%', '76%', '24%'][i];
      stage.append(badge);
    }
  const head = el(
    'div',
    'br-title',
    el('strong', '', 'Aquarium'),
    el('small', '', `${waters[r.water].name} · ${r.school.length} / ${capacity}`),
  );
  const controls = el(
    'div',
    'br-controls',
    id(
      'feed',
      button(
        'Feed',
        () => {
          draft.bites = (draft.bites ?? 0) + 1;
          refresh();
        },
        'gold',
        'heart',
      ),
    ),
    id('list', link('Album', 'reefbook', 'book')),
  );
  if (!flat) controls.append(id('photo', photoButton(ctx, `reef-${star}`)));
  const entry = el(
    'div',
    'br-star',
    swatch(star),
    el('strong', '', animals[star].name),
    el(
      'small',
      '',
      animals[star].form === 'octo'
        ? 'Octopus'
        : animals[star].form === 'puff'
          ? 'Pufferfish'
          : animals[star].form === 'shark'
            ? 'Whale shark'
            : animals[star].form === 'jelly'
              ? 'Jellyfish'
              : animals[star].form,
    ),
  );
  const text = el(
    'div',
    'br-hint',
    draft.bites && flat
      ? 'A cloud of tiny bubbles! Your school shares a snack.'
      : animals[star].note,
  );
  text.dataset.feedback = animals[star].note;
  const panel = el('div', 'br-panel', entry, text, controls, link('Back to reefs', 'reef', 'lake'));
  const shell = el('section', 'br-dive br-watch', head, stage, panel);
  shell.dataset.flat = flat ? 'yes' : 'no';
  return [shell];
}
export function reefbook({ h, act }) {
  const r = h.reef,
    list = rescues(r),
    found = relics(r),
    count = Object.keys(r.logs).length;
  const out = [
    line(id('watch', link('Aquarium', 'nursery', 'fish')), link('Reefs', 'reef', 'lake')),
    detail(
      `${list.length} friends · ${found} relics`,
      `Select up to ${capacity} swimmers. The star also lives in your cottage’s Fish tank. Resting a friend frees a spot.`,
    ),
  ];
  for (const [key, t] of Object.entries(waters)) {
    const chosen = key === r.water;
    out.push(
      el(
        'div',
        'br-site',
        icon('lake'),
        detail(t.name, count < t.need ? `${t.need} reefs needed` : 'Aquarium light'),
        act(chosen ? 'Current' : 'Use', 'aquascape', { id: key }, !chosen && count >= t.need),
      ),
    );
  }
  for (const [key, site] of Object.entries(reefs)) {
    const record = r.logs[key];
    out.push(el('h3', 'br-entry', site.name));
    if (!record) {
      out.push(note('Three friends await your first safe return.'));
      continue;
    }
    if (record.relic) out.push(detail(site.relic, site.tale));
    for (const k of site.crew) {
      const a = animals[k],
        present = r.school.includes(k),
        focus = r.school[0] === k;
      const toggle = act(
        present ? 'Rest' : 'Swim',
        'tankMate',
        { id: k },
        present || r.school.length < capacity,
        present ? '' : 'green',
      );
      const controls = el('div', 'br-controls', toggle);
      if (present)
        controls.append(
          act(focus ? 'Featured' : 'Feature', 'spotlight', { id: k }, !focus, 'gold'),
        );
      const card = el('article', 'br-folio', line(swatch(k), detail(a.name, a.note)), controls);
      if (focus) card.dataset.featured = k;
      out.push(card);
    }
  }
  out.push(link('Shell dyes', 'dyes', 'dyes'));
  return out;
}
