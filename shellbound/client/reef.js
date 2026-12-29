import { reefs, animals, hulls, refill } from '../content/reef.js';
import { rescues, relics } from '../core/reef.js';
import { el, detail, note, icon, line, link } from './ui.js';
import { diveBoard } from './sonar.js';
export { reefKey } from './sonar.js';
export { nursery, reefbook } from './aquarium.js';
const entries = Object.entries;
function shelf() {
  return line(
    Object.assign(link('Aquarium', 'nursery', 'fish'), { id: 'reef-tank' }),
    link('Sea album', 'reefbook', 'book'),
  );
}
export function reef(ctx) {
  const { state: s, h, act } = ctx,
    b = s.dive,
    r = h.reef;
  if (b) {
    const site = reefs[b.key],
      info = { id: b.id, turn: b.turn };
    if (b.invite)
      return [
        el('div', 'br-cover', el('strong', '', site.name)),
        note(
          b.invite === 'sent'
            ? 'Your neighbor can board from Reef.'
            : 'A seat in the snail sub is yours!',
        ),
        note('After each rescue you swap pilots. Either kitten can ping the next move with Sonar.'),
        ...(b.invite === 'received' ? [act('Climb aboard', 'boardSub', info)] : []),
        act(b.invite === 'sent' ? 'Cancel invitation' : 'Stay ashore', 'surface', info, true, ''),
      ];
    if (!b.prize) return diveBoard(ctx, b, site);
    const { pearl, silk, best } = b.prize,
      card = el(
        'div',
        'br-cover',
        el('strong', '', pearl ? 'Three new friends!' : 'Welcome back!'),
      );
    Object.assign(card.dataset, { pearl, silk });
    card.id = 'reef-clear';
    return [
      card,
      detail(
        `${site.name} · ${b.path.length} moves${best ? ' · new best' : ''}`,
        site.crew.map((k) => animals[k].name).join(' · '),
      ),
      note(
        [
          pearl ? '+1 pearl' : '',
          silk ? '+1 silk' : '',
          !pearl && !silk ? 'Recorded in your sea album.' : '',
        ]
          .filter(Boolean)
          .join(' · '),
      ),
      silk
        ? detail(site.relic, site.tale)
        : note(
            r.logs[b.key].relic
              ? 'You have the treasure from this reef.'
              : 'Try bringing the gold chest home too.',
          ),
      ...(r.school.length ? [shelf()] : []),
      act('Back to reefs', 'surface', info),
    ];
  }
  const count = rescues(r).length,
    found = relics(r),
    label = el(
      'div',
      'br-cover',
      el('strong', '', 'The Little Diver'),
      el(
        'span',
        '',
        `${count} / ${Object.keys(animals).length} rescued · ${found} / ${entries(reefs).length} relics`,
      ),
    );
  label.dataset.rescued = count;
  function launch(key, pair) {
    const go = act(
      pair ? 'Duo' : 'Dive',
      'submerge',
      { key, pair, after: 0, bridge: s.bridgeId },
      true,
      pair ? 'gold' : 'green',
    );
    go.dataset.team = pair ? 'yes' : 'no';
    go.dataset.site = key;
    go.setAttribute('aria-label', `${pair ? 'Invite to' : 'Dive at'} ${reefs[key].name}`);
    return go;
  }
  const pages = [
    label,
    shelf(),
    note(
      `Tap a neighboring tile to meet the swimmers, then return to the red ring. Each move costs one air. Bubbles give +${refill} once. Bring the optional chest for silk.`,
    ),
  ];
  if (s.peer && !s.linked) pages.push(act('Build bridge for duo dives', 'bridge'));
  for (const [key, site] of entries(reefs)) {
    const log = r.logs[key];
    const row = el(
      'div',
      'br-site',
      icon(log?.relic ? 'crown' : log ? 'check' : 'lake'),
      detail(
        site.name,
        log
          ? `Best: ${log.best} moves · ${log.relic ? 'Relic found' : 'Chest left'}`
          : `${site.air} air · 3 friends`,
      ),
      launch(key, false),
    );
    if (s.linked) row.append(launch(key, true));
    pages.push(row);
  }
  pages.push(detail('Submarine paint', 'Discover relics to unlock new hull colors.'));
  for (const [key, t] of entries(hulls)) {
    const owned = t.need <= found,
      wearing = r.hull === key,
      mark = el('i', 'br-tint');
    mark.style.background = '#' + t.color.toString(16).padStart(6, '0');
    pages.push(
      el(
        'div',
        'br-site',
        mark,
        detail(t.name, owned ? 'Unlocked' : `${t.need} relic${t.need === 1 ? '' : 's'} needed`),
        act(wearing ? 'Current' : 'Paint', 'subPaint', { id: key }, owned && !wearing),
      ),
    );
  }
  pages.push(link('Shell dyes', 'dyes', 'dyes'));
  return pages;
}
