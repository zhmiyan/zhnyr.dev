import { size, walks } from '../content/walks.js';
import { items, places } from '../content/world.js';
import { firefly, flowers, ground, steps } from '../core/walk.js';
import { routeTo } from './guide.js';
import { el, detail, note, button, link, row, line, icon } from './ui.js';

export function album({ h, state }) {
  const ids = Object.keys(walks),
    earned = Object.keys(h.press);
  return [
    line(
      icon('meadow'),
      detail(
        `${earned.length} of ${ids.length} flowers`,
        earned.length === ids.length
          ? 'A butterfly has settled on your deck.'
          : 'Collect them all to attract a butterfly.',
      ),
    ),
    note(
      'The first walk here grows a flower on the shell and earns two local supplies. Match the gold route once for a pearl.',
    ),
    ...[h.place, ...ids.filter((id) => id !== h.place)].map((id) => {
      const trail = walks[id],
        best = h.press[id],
        here = h.place === id,
        move = routeTo(h, id);
      const image = icon(best ? 'meadow' : id);
      image.classList.add('pressed-flower');
      const entry = el(
        'article',
        'specimen',
        row(
          image,
          detail(
            best ? trail.flower : places[id].name,
            best
              ? `${places[id].name} · ${best} steps`
              : `${trail.title} · ${trail.par} steps for gold`,
          ),
          here
            ? link(state.walk && !state.walk.end ? 'Resume' : 'Walk', 'walk', 'pet')
            : link(
                move[1] === 'map'
                  ? 'Travel'
                  : move[1] === 'garden'
                    ? 'Grow'
                    : move[1] === 'fish'
                      ? 'Fish'
                      : 'Cook',
                move[1],
              ),
        ),
      );
      if (best) {
        entry.dataset.pressed = id;
        image.style.fill = '#' + trail.tint.toString(16).padStart(6, '0');
        entry.append(
          el('p', '', trail.story),
          line(
            icon(best === trail.par ? 'award' : 'dot'),
            el('small', '', best === trail.par ? 'Gold route' : `Gold at ${trail.par} steps`),
          ),
        );
      } else if (!here) entry.append(el('small', '', move[0]));
      return entry;
    }),
  ];
}
function controls(w, state, act, send) {
  const { place, turn, id, path } = w,
    def = walks[place],
    friend = places[place].buddy,
    legal = steps(w),
    count = flowers(w),
    token = { id, turn },
    active = w.by.includes(state.seat);
  const surface = el('div', 'footpath');
  surface.dataset.lens = 'walk';
  surface.dataset.turn = turn;
  const kinds = { S: 'Ladder', H: friend, '#': 'Blocked', '*': def.flower, '.': 'Grass' };
  const icons = { S: 'home', H: 'heart', '#': 'peak', '*': 'meadow', '.': 'dot' };
  for (const [slot, tile] of [...ground(w)].entries()) {
    const on = slot === path.at(-1),
      was = path.includes(slot),
      ok = legal.includes(slot);
    const b = act('', 'stride', { ...token, slot }, ok, 'step');
    b.dataset.terrain = tile;
    b.classList.toggle('past', was);
    b.classList.toggle('here', on);
    const name = on ? 'Your cat' : was ? 'Footprints' : kinds[tile];
    b.setAttribute(
      'aria-label',
      `${String.fromCharCode(65 + (slot % size))}${1 + Math.floor(slot / size)} · ${name}${ok ? ' · step here' : ''}`,
    );
    b.append(el('span', 'flat-symbol', icon(on ? 'cat' : was ? 'pet' : icons[tile])));
    if (ok) b.append(el('span', 'step-pin', icon('pet')));
    if (tile === 'H' && !w.end) b.append(el('small', 'friend-name', friend));
    surface.append(b);
  }
  const info = el(
    'p',
    'walk-tip',
    !legal.length
      ? 'No open stones. Undo a step to try another way.'
      : count === 3
        ? `Bouquet ready! Reach ${friend} without crossing your path.`
        : `Tap a paw. Pick all 3 flowers, then reach ${friend}. Don’t cross your path.`,
  );
  info.setAttribute('role', 'status');
  const hint = button(
    'Hint',
    () => {
      const slot = firefly(w);
      if (slot === null) {
        info.textContent = 'The firefly can’t get through. Try Undo.';
        return;
      }
      const stone = surface.children[slot];
      stone.classList.add('lit');
      stone.focus({ preventScroll: true });
      info.textContent = 'Follow the golden paw.';
    },
    '',
    'relic',
  );
  hint.dataset.hint = '';
  const undo = act('Undo', 'retrace', token, path.length > 1, '');
  undo.prepend(icon('undo'));
  const guide = el('section', 'walk-card');
  const title = el(
    'div',
    'walk-title',
    icon('meadow'),
    detail(def.title, `${places[place].name} · ${def.par} steps for gold`),
  );
  if (w.end) {
    const prize = w.prize,
      gold = path.length - 1 === def.par;
    const reward = !prize
      ? 'Your neighbor finished this one.'
      : [prize.goods ? `+2 ${items[places[place].find]}` : null, prize.pearl ? '+1 pearl' : null]
          .filter(Boolean)
          .join(' · ') || 'Already collected · best route kept';
    const result = el(
      'div',
      'walk-result',
      el('strong', '', icon(gold ? 'award' : 'heart'), gold ? 'Gold route!' : 'Bouquet delivered!'),
      el('p', '', `${path.length - 1} steps · ${def.flower}`),
      el('p', '', reward),
    );
    result.dataset.finish = gold ? 'gold' : 'picked';
    guide.append(
      result,
      el('p', 'walk-tip', def.story),
      line(
        link('Flower press', 'album', 'book'),
        act(state.home.place === place ? 'Again' : 'Walk here', 'walk', {
          place: state.home.place,
        }),
      ),
    );
  } else {
    guide.append(
      title,
      line(
        el('strong', 'bloom-count', icon('meadow'), `${count}/3`),
        el('strong', '', `${path.length - 1} / ${def.par} steps`),
        el('span', 'pilot', state.linked ? (active ? 'You helped' : 'Shared cat') : 'Solo'),
      ),
      info,
      line(undo, hint, link('Album', 'album', 'book')),
    );
    if (w.owner === state.seat) {
      const quit = button(
        'Abandon path',
        () => {
          if (quit.dataset.ready) {
            send({ type: 'putAway', ...token });
            return;
          }
          quit.dataset.ready = 'yes';
          quit.textContent = 'Discard path?';
        },
        'quit-walk',
      );
      guide.append(quit);
    } else
      guide.append(
        el('small', '', active ? 'Your step counts.' : 'Take a step for a share of the reward.'),
      );
  }
  return [surface, guide];
}
export function walk({ state, act, h, send }) {
  const w = state.walk;
  if (!w)
    return [
      note(`Walk with ${places[h.place].buddy} through ${walks[h.place].title}.`),
      act('Start walk', 'walk', { place: h.place }),
      link('Flower press', 'album', 'book'),
    ];
  if (!state.linked && w.owner !== state.seat && !w.end)
    return [
      note('Your neighbor is walking. Build a bridge to guide the same cat.'),
      link('Caravan', 'crew', 'crew'),
    ];
  return controls(w, state, act, send);
}
export function walkKey(e, w, root) {
  if (!w || w.end || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const offset = {
    ArrowUp: -size,
    ArrowDown: size,
    ArrowLeft: -1,
    ArrowRight: 1,
    w: -size,
    s: size,
    a: -1,
    d: 1,
  }[e.key];
  if (!offset && e.key !== 'Backspace') return;
  e.preventDefault();
  const slot = w.path.at(-1) + offset;
  root
    .querySelector(
      offset ? `[data-act=stride][data-slot="${slot}"]:enabled` : '[data-act=retrace]:enabled',
    )
    ?.click();
}
