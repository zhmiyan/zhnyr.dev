import { pantry, flavors, batches, diaries } from '../content/fireside.js';
import { hearts } from '../core/camp.js';
import { items, places } from '../content/world.js';
import { el, icon, detail, line, link, row, note } from './ui.js';

function hearth(h, state, card) {
  const lens = el('div', 'hearth');
  lens.dataset.lens = 'camp';
  const scene = state.linked
    ? 'Your camp · two travelers'
    : `${places[h.place].name} · Day ${h.day}`;
  lens.append(el('span', 'camp-sign', icon('camp'), scene));
  return [lens, card];
}
function meter(n) {
  const m = el('span', 'heart-line');
  m.dataset.hearts = n;
  m.setAttribute('aria-label', `${n} of 3 hearts`);
  for (let i = 0; i < 3; i++) {
    const heart = icon('heart');
    if (i < n) heart.classList.add('full');
    m.append(heart);
  }
  return m;
}
function balance(h) {
  const count = el('span', 'tin', icon('biscuit'), h.camp.biscuits);
  count.dataset.biscuits = h.camp.biscuits;
  count.title = `Star biscuits: ${h.camp.biscuits}`;
  return count;
}
export function camp({ h, state, act }) {
  const id = h.pet,
    n = hearts(h),
    record = diaries[id],
    place = places[id || h.place],
    name = place.buddy;
  const active = state.oven && !state.oven.end;
  const bake = link(active ? 'Resume bake' : 'Bake biscuits', 'oven', 'biscuit');
  bake.classList.add('gold');
  const card = el(
    'section',
    'fireside camp-notes',
    line(el('h3', '', id ? `By the fire with ${name}` : 'Fireside friends'), balance(h)),
  );
  if (id) {
    const done = n === 3,
      today = h.camp.bonds[id]?.day === h.day;
    card.append(
      line(
        meter(n),
        el(
          'strong',
          'bond-state',
          done
            ? 'Best friends'
            : n === 2
              ? record.charm
              : n === 1
                ? 'Growing closer'
                : 'New friends',
        ),
      ),
      el(
        'p',
        'tale',
        n
          ? record.pages[n - 1]
          : `“What’s that lovely smell?” Share a star biscuit to hear ${name}’s first story.`,
      ),
    );
    if (done) card.append(note(`While traveling with you: ${record.perk.toLowerCase()}.`));
    else {
      card.append(
        act(
          today ? 'Shared today' : `Share with ${name} · 1 biscuit`,
          'snack',
          { id, day: h.day },
          !today && h.camp.biscuits > 0,
        ),
      );
      card.append(
        note(
          today
            ? 'Travel for the next story, or call another friend.'
            : n === 1
              ? `At two hearts: a ${record.charm} keepsake.`
              : 'One biscuit per friend each travel day.',
        ),
      );
    }
  } else {
    card.append(
      el(
        'p',
        'tale',
        `Meet ${name} on the trail. Bring one ${items[place.treat].toLowerCase()} to invite them along.`,
      ),
      note('You can bake now. Keep the biscuits until a friend joins you.'),
    );
  }
  card.append(
    line(
      bake,
      link(id ? 'Stories' : 'Meet friends', id ? 'stories' : 'trail', id ? 'book' : 'pet'),
    ),
    line(link('Travel', 'map', 'map'), link('Call a friend', 'trail', 'pet')),
  );
  return hearth(h, state, card);
}
export function stories({ h, act }) {
  const count = Object.keys(diaries).reduce((sum, id) => sum + hearts(h, id), 0);
  const ids = Object.keys(diaries).sort(
    (a, b) => Number(b === h.pet) - Number(a === h.pet) || hearts(h, b) - hearts(h, a),
  );
  const total = ids.reduce((sum, id) => sum + diaries[id].pages.length, 0);
  return [
    line(
      icon('book'),
      detail(
        `${count} of ${total} stories`,
        `${h.camp.bakes} successful bakes · Two hearts for a keepsake, three for a stronger perk.`,
      ),
      link('Camp', 'camp', 'camp'),
    ),
    ...ids.map((id) => {
      const n = hearts(h, id),
        d = diaries[id],
        p = places[id];
      const action = h.friends.includes(id)
        ? h.pet === id
          ? link('Camp', 'camp')
          : act('Call', 'call', { id })
        : link('Find', id === h.place ? 'trail' : 'map');
      const book = el(
        'article',
        'story-book',
        row(icon(id), detail(p.buddy, n >= 2 ? d.charm : p.name), action),
        line(meter(n), el('small', '', n === 3 ? 'Best friends' : `${n} / 3`)),
      );
      book.dataset.story = id;
      if (n)
        for (const [i, t] of d.pages.slice(0, n).entries())
          book.append(el('p', '', el('b', '', `${i + 1}. `), t));
      else
        book.append(
          el(
            'small',
            '',
            h.friends.includes(id)
              ? 'Share a star biscuit in camp.'
              : `Befriend with ${items[p.treat]}.`,
          ),
        );
      book.append(
        el('small', '', `${n === 3 ? 'Active when called' : 'At three hearts'} · ${d.perk}`),
      );
      return book;
    }),
  ];
}
const verdict = { right: ['check', 'Right'], move: ['swap', 'Move'], out: ['close', 'Out'] };
function taste(row, i) {
  const line = el('div', 'tasting', el('b', '', String(i + 1)));
  line.dataset.taste = i;
  row.mix.forEach((f, j) => {
    const mark = row.marks[j];
    const [sig, label] = verdict[mark];
    const chip = el('span', 'taste', pantry[f].name, icon(sig));
    chip.dataset.mark = mark;
    chip.title = label;
    chip.setAttribute('aria-label', `${pantry[f].name}: ${label}`);
    line.append(chip);
  });
  return line;
}
export function oven({ state: s, h, act }) {
  const b = s.oven;
  const card = el('section', 'fireside oven-card');
  if (!b || b.end) {
    if (b) {
      const title =
        b.end === 'lost'
          ? 'A crumbly batch'
          : b.prize
            ? `+${b.prize} star biscuit${b.prize === 1 ? '' : 's'}`
            : 'Your neighbor baked it!';
      const win = el('h3', '', title);
      win.dataset.outcome = b.end;
      win.dataset.earned = b.prize;
      card.append(
        line(win, balance(h)),
        el('p', 'tale', b.answer.map((f) => pantry[f].name).join(' → ')),
        note(
          b.end === 'lost'
            ? 'No supplies lost. The next batch gets a fresh recipe.'
            : `${b.rows.length} of ${batches} tries${b.prize && b.together ? ' · Includes a biscuit for baking together' : ''}`,
        ),
        taste(b.rows.at(-1), b.rows.length - 1),
      );
    } else
      card.append(
        line(el('h3', '', 'The pocket oven'), balance(h)),
        el(
          'p',
          'tale',
          'Find the secret recipe. Pick three different ingredients in order. The third pick bakes a batch.',
        ),
        note(
          'Get it in five tries for a star biscuit, or in three for two. No timer. Ingredients are free.',
        ),
        note(
          s.linked
            ? 'Share one bowl. Both add an ingredient for an extra biscuit each on a win.'
            : 'A bridge lets two travelers bake together.',
        ),
      );
    card.append(
      line(
        act(b ? 'New recipe' : 'Start baking', 'kindle', { after: b?.id ?? 0 }),
        link('Camp', 'camp', 'camp'),
      ),
    );
  } else if (b.owner !== s.seat && !s.linked) {
    card.append(
      el('h3', '', 'A fire next door'),
      note('Build a bridge to join your neighbor’s bake.'),
      link('Caravan', 'crew', 'crew'),
    );
  } else {
    card.dataset.batch = b.rows.length;
    card.dataset.fill = b.dough.length;
    card.dataset.turn = b.turn;
    const heading = el('h3', '', `Try ${b.rows.length + 1} of ${batches}`);
    const rack = el('div', 'recipe');
    for (let i = 0; i < 3; i++) {
      const f = pantry[b.dough[i]];
      const cell = el('div', 'ingredient', f ? icon(f.icon) : null, f ? f.name : `${i + 1}`);
      cell.classList.toggle('next', i === b.dough.length);
      rack.append(cell);
    }
    const keys = el('div', 'pantry');
    for (const key of flavors) {
      const f = pantry[key],
        btn = act(
          '',
          'mix',
          { id: b.id, turn: b.turn, flavor: key },
          !b.dough.includes(key),
          'flavor',
        );
      btn.dataset.flavor = key;
      btn.append(icon(f.icon), f.name);
      keys.append(btn);
    }
    const history = el('div', 'taste-list', ...b.rows.map(taste).reverse());
    history.setAttribute('aria-live', 'polite');
    const legend = el(
      'div',
      'keyline',
      ...Object.values(verdict).map(([ic, text]) => el('span', '', icon(ic), text)),
    );
    const hint = s.linked
      ? b.together
        ? 'Team bonus ready'
        : b.helped
          ? 'Your mix counts'
          : 'Mix one to help'
      : 'Free pantry';
    card.append(
      line(heading, el('small', '', hint)),
      rack,
      keys,
      note(
        b.rows.length
          ? 'Move means correct ingredient, wrong spot.'
          : 'Pick three different ingredients in order.',
      ),
      legend,
    );
    if (b.rows.length) card.append(history);
    card.append(
      line(
        act('Undo', 'scoop', { id: b.id, turn: b.turn }, !!b.dough.length, ''),
        link('Camp', 'camp', 'camp'),
      ),
    );
  }
  return hearth(h, s, card);
}
