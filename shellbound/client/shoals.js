import { places } from '../content/world.js';
import { species, rareEvery, milestones } from '../content/shoals.js';
import { el, line, note, detail, icon, link } from './ui.js';

// Small ink plates. The unfilled drawings in a new journal take on colour as you fish.
function svg(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}
const shape = (fill, d) => svg('path', { fill, d });
const mark = (fill, d) => svg('path', { fill, d, stroke: 'none' });
const spot = (fill, cx, cy, r) => svg('circle', { fill, cx, cy, r, stroke: 'none' });
const cream = '#fff5c7',
  ink = '#223e44';
function portrait(x, y, ...layers) {
  const picture = svg('svg', {
    viewBox: '0 0 124 72',
    'aria-hidden': 'true',
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
    stroke: ink,
    'stroke-width': 2,
  });
  picture.append(
    ...layers,
    spot('#fa9878', x + 5, y + 6, 3),
    spot(ink, x, y, 4),
    spot('white', x - 1, y - 1, 1.5),
    shape('none', `M${x - 10} ${y + 5}q3 4 6 0`),
  );
  return picture;
}
const plates = {
  clover: () =>
    portrait(
      29,
      35,
      shape('#70b455', 'M78 36C98 1 119 20 103 34C125 39 106 65 92 48Q93 65 75 52Z'),
      shape('#c1da62', 'M17 37Q33 15 60 24Q84 10 75 30L90 38Q58 62 21 45Z'),
      mark(cream, 'M28 45Q59 45 82 39Q59 55 28 45'),
      shape('#72b877', 'M41 38Q53 49 57 35Z'),
      spot(cream, 54, 29, 3),
      spot(cream, 65, 32, 2),
    ),
  bonnet: () =>
    portrait(
      25,
      37,
      shape('#ffaf81', 'M72 37Q94 21 112 23Q103 28 102 41T116 60Q85 64 72 37Z'),
      shape(cream, 'M13 40Q29 10 62 23Q75 27 87 40Q62 63 25 52Q13 49 13 40Z'),
      mark('#ee6851', 'M28 26Q43 18 55 23Q49 39 28 26M65 27Q78 34 73 45Q54 46 65 27'),
      shape('#ffaf81', 'M41 42Q70 42 54 59Q42 56 41 42Z'),
      shape('#ef5149', 'M37 24C19 19 27 5 38 11C44 1 59 9 51 17Q61 24 37 24Z'),
      spot('#ffd360', 40, 17, 4),
    ),
  ripple: () =>
    portrait(
      29,
      39,
      shape('#65bccc', 'M29 32L50 10L52 19L70 8L68 21L84 16L76 31L107 23L101 38L108 51L76 46Z'),
      shape('#80decd', 'M17 41Q41 1 92 37Q57 69 18 47Z'),
      mark('#287893', 'M42 24L51 23L48 41ZM56 23L65 24L63 40ZM70 26L79 30L76 38Z'),
      shape('#ffc26b', 'M45 44Q56 39 65 45Q53 58 45 44Z'),
    ),
  veil: () =>
    portrait(
      24,
      32,
      shape(
        '#9bace9',
        'M49 25C82 11 85 43 113 13C102 50 86 31 72 41C96 37 94 58 117 50Q89 75 46 43Z',
      ),
      shape('#b8e6f7', 'M34 25C52 8 55 25 83 6Q73 34 58 30Z'),
      shape('#6ab2e0', 'M11 35Q31 10 68 35Q34 61 13 41Z'),
      shape('#c9f6eb', 'M38 37Q66 49 78 62Q42 61 38 37Z'),
      mark(cream, 'M39 29Q57 28 60 36Q44 31 39 29M72 46Q94 52 100 58Q84 55 72 46'),
    ),
  bumble: () =>
    portrait(
      42,
      36,
      shape('#ed9a36', 'M69 37Q89 13 98 23Q90 39 100 49Q89 59 69 37Z'),
      shape(
        '#ffcb49',
        'M39 18L45 7L51 13L64 6L65 14Q96 29 71 53L73 62L60 58Q23 63 27 33L21 23L33 25Z',
      ),
      mark('#684137', 'M49 15L57 13Q73 33 55 55Q62 27 49 15M65 15Q88 29 68 49Q74 29 65 15'),
      mark(cream, 'M32 46Q49 56 69 51Q50 65 32 46'),
      shape('#fff3c1', 'M53 38Q65 20 71 35Q66 47 53 38Z'),
    ),
  maple: () =>
    portrait(
      31,
      36,
      shape('none', 'M73 37C100 29 95 59 115 43'),
      shape(
        '#d55230',
        'M16 38L42 26L38 12L53 17L62 4L68 21L84 15L78 28L95 34L73 41L84 55L63 51L52 66L43 47Z',
      ),
      shape('#ffa644', 'M15 39Q32 16 83 35Q45 56 19 46Z'),
      mark(cream, 'M41 36L70 33L52 38Z'),
      spot(cream, 48, 28, 2),
      spot(cream, 56, 29, 2),
    ),
  flint: () =>
    portrait(
      34,
      35,
      shape('#708cad', 'M70 41L95 25L105 34L100 51L78 48ZM37 33L49 11L57 24L68 16L75 36Z'),
      shape('#a6bece', 'M21 37L34 21L59 26L89 41L52 54L25 52Z'),
      mark('#516b8a', 'M49 27L59 30L55 37L44 35ZM65 32L77 39L69 42Z'),
      shape('#71caca', 'M42 44L65 40L58 53L43 58Z'),
      spot(cream, 49, 31, 2),
    ),
  comet: () =>
    portrait(
      24,
      35,
      shape('#ffb849', 'M66 35L103 15L97 31L119 36L94 41L104 57L65 42Z'),
      shape('#525889', 'M8 37Q33 25 51 27L75 16L69 28L86 36L52 43L61 53L34 44L10 43Z'),
      mark(cream, 'M10 37L34 32L31 43L11 42ZM50 36L79 33L59 38Z'),
      mark('#ffe87d', 'M44 24L47 32L54 34L47 36L44 44L41 36L34 34L41 32Z'),
    ),
  ink: () =>
    portrait(
      30,
      35,
      shape('#a386c0', 'M49 38C83 10 100 59 111 19Q119 63 64 47L44 60Z'),
      shape('#72619e', 'M16 40L21 14L36 24L55 14L58 36L73 42Q26 67 16 40Z'),
      mark('#e4cff5', 'M18 39Q29 27 38 40Q53 44 64 44Q30 60 18 39'),
      shape('none', 'M18 40Q6 36 5 49M19 45Q10 51 18 57M38 42Q62 53 47 61'),
      spot(cream, 50, 30, 3),
      spot(cream, 57, 36, 2),
    ),
  wick: () =>
    portrait(
      45,
      37,
      shape('none', 'M53 25Q41 0 23 17L19 25'),
      spot('#ffd779', 18, 25, 10),
      spot(cream, 16, 23, 5),
      shape('#e4a048', 'M69 41Q101 20 98 48L107 55Q87 66 69 41Z'),
      shape('#54868b', 'M32 39C42 9 81 14 87 49Q47 77 32 39Z'),
      shape('#8adaab', 'M58 41Q74 28 75 45Q73 51 58 41Z'),
      spot('#ffdf78', 57, 28, 3),
      spot('#ffdf78', 67, 30, 2),
      spot('#ffdf78', 76, 35, 2),
    ),
  bell: () =>
    portrait(
      28,
      34,
      shape('#ff8064', 'M69 33Q94 16 105 27Q94 39 110 52Q87 60 69 33Z'),
      shape('#52bdaf', 'M15 38Q32 5 67 23L84 38Q70 52 42 54Q21 54 15 38Z'),
      mark(cream, 'M42 20Q62 18 55 32L68 44L39 44Q49 35 42 20'),
      spot('#ff9975', 54, 47, 4),
      shape('#ff8064', 'M66 32Q81 34 71 43Z'),
    ),
  crown: () =>
    portrait(
      25,
      43,
      shape('#f5b94c', 'M28 39L41 10L55 23L69 5L75 27L91 18L79 45Z'),
      shape('none', 'M41 11L47 33M69 7L63 35'),
      shape('#218b98', 'M11 46Q38 18 84 42Q102 40 112 22L106 43L113 61L84 49Q19 67 11 46Z'),
      shape('#ffd778', 'M40 43L75 46L50 56Z'),
      spot(cream, 45, 37, 2),
      spot(cream, 55, 38, 2),
      spot(cream, 65, 40, 2),
    ),
};

const entries = Object.entries(species);
const waters = [...new Set(entries.map(([, fish]) => fish.place))];
function specimen(id, fish, best) {
  const card = el(
    'figure',
    best ? 'recorded' : 'sketch',
    plates[id](),
    el(
      'figcaption',
      '',
      el('strong', '', fish.name),
      el('small', '', `${fish.rare ? 'Rare' : 'Common'} · ${fish.min}–${fish.max} cm`),
      el('b', '', best ? `Best ${best} cm` : 'Not caught'),
      best ? el('p', '', fish.note) : null,
    ),
  );
  card.dataset.species = id;
  return card;
}
function spread(place, { place: here, book }) {
  const pair = entries.filter(([, fish]) => fish.place === place);
  return el(
    'section',
    'shoals-spread',
    el(
      'h3',
      '',
      icon(place === 'cove' ? 'shell' : place),
      places[place]?.name ?? 'Saltbell Cove',
      place === here ? el('small', '', 'Here') : null,
    ),
    el('div', 'shoals-pair', ...pair.map(([id, fish]) => specimen(id, fish, book.best[id]))),
  );
}
function prizes({ book }, act, found) {
  return el(
    'div',
    'shoals-prizes',
    ...milestones.map(({ count, pearls }) => {
      const paid = book.claimed.includes(count);
      const ready = found >= count && !paid;
      const b = act('', 'claimPearls', { id: count }, ready, ready ? 'gold' : '');
      const status = paid ? 'Claimed' : ready ? 'Claim' : 'Locked';
      b.setAttribute(
        'aria-label',
        `${count} species: ${pearls} ${pearls === 1 ? 'pearl' : 'pearls'}. ${status}`,
      );
      b.append(
        el('small', '', `${count} species`),
        paid
          ? el('span', '', icon('check'), 'Paid')
          : el('span', '', ready ? 'Claim ' : null, `+${pearls}`, el('i', 'shoals-pearl')),
      );
      return b;
    }),
  );
}
export function shoals({ h, act }) {
  const { book, bag } = h;
  const { bait, last } = book;
  const found = Object.keys(book.best).length;
  const fish = link('Go fishing', 'fish', 'fish');
  fish.className = 'green';
  return [
    el(
      'section',
      'shoals',
      el(
        'div',
        'shoals-summary',
        line(
          el('h3', '', `${found} / ${entries.length} species`),
          el(
            'span',
            '',
            el('i', 'shoals-pearl'),
            `${bag.pearl} ${bag.pearl === 1 ? 'pearl' : 'pearls'}`,
          ),
        ),
        el('div', 'shoals-track', ...entries.map((_, i) => el('i', i < found ? 'filled' : ''))),
        last ? el('p', '', `Last catch: ${species[last.id].name} · ${last.size} cm`) : null,
      ),
      prizes(h, act, found),
      note(
        `Each spot gives you the common fish first. After that, 1 in ${rareEvery} catches is rare. Bait skips the wait.`,
      ),
      line(
        icon('berry'),
        detail(
          bait ? 'Bait set' : `Sunberry × ${bag.berry}`,
          bait
            ? 'Next catch: rare, even at a new spot.'
            : bag.berry
              ? 'Spend 1 for a sure rare.'
              : 'Grow one for a sure rare.',
        ),
        bait || bag.berry
          ? act(bait ? 'Ready' : 'Set bait', 'bait', {}, !bait, 'gold')
          : link('Garden', 'garden'),
      ),
      line(fish, link('Tidepost', 'tide', 'shell')),
      ...[h.place, ...waters.filter((place) => place !== h.place)].map((place) => spread(place, h)),
    ),
  ];
}
