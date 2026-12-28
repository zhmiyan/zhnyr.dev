import { tracks, circuits, racers } from '../content/derby.js';
import { eligible, best, golds } from '../core/derby.js';
import { el, link, icon, line, detail, note, row } from './ui.js';
import { color } from './scoutbook.js';
import { runway, forecast, medal } from './race.js';
import derbyArt from './derby.webp';
function select(id, title, value, entries, fn) {
  const select = el(
    'select',
    'dr-select',
    ...entries.map(([key, label]) => new Option(label, key)),
  );
  select.id = id;
  select.value = value;
  select.onchange = () => fn(select.value);
  return el('label', 'dr-field', el('span', '', title), select);
}
function titleCard(label, sub) {
  const img = el('img', '');
  img.src = derbyArt;
  img.alt = 'A kitten waves the checkered flag for two snails racing through the clover.';
  return el('div', 'dr-poster', img, el('div', '', el('strong', '', label), el('small', '', sub)));
}
function roster({ h, draft, refresh }, racer) {
  const options = Object.keys(racers)
    .filter((k) => eligible(h, k))
    .map((k) => [k, racers[k].name]);
  const snail = icon('snail');
  snail.style.fill = color(racers[racer].shell);
  const choose = select('dr-racer', 'Racer', racer, options, (v) => {
    draft.racer = v;
    refresh();
  });
  choose.firstChild.prepend(snail);
  return choose;
}
function waiting(ctx, r, racer) {
  const { act } = ctx,
    invited = r.invite === 'received',
    other = rivalName(r);
  return [
    titleCard(tracks[r.course].name, invitation(invited, other)),
    note(
      invited
        ? 'Both players choose in secret. Moves are revealed together, not in tap order.'
        : 'You can close this page while you wait. Come back through Derby once your neighbor accepts.',
    ),
    invited ? roster(ctx, racer) : null,
    invited ? act('Accept challenge', 'joinDerby', { id: r.id, racer }) : null,
    act(invited ? 'Decline' : 'Withdraw challenge', 'scrubRace', { id: r.id }, true, ''),
  ].filter(Boolean);
}
const rivalName = (r) => racers[(r.rival ?? r.mine).racer].name;
const invitation = (incoming, n) =>
  incoming ? `${n} challenges you!` : `${n} is waiting for a rival`;
export function derby(ctx) {
  const { h, state: s, draft, act, refresh } = ctx,
    r = s.race;
  const racer = eligible(h, draft.racer) ? draft.racer : h.rider || 'sprig';
  if (r?.invite) return waiting(ctx, r, racer);
  if (r && (!r.prize || draft.tent !== r.id)) return [runway(ctx, r)];
  const course = draft.course || h.place,
    track = tracks[course],
    record = best(h, course);
  const enter = (label, mode, cls) => {
    const b = act(
      label,
      'lineUp',
      {
        course,
        mode,
        racer,
        after: r?.id ?? 0,
        ...(mode === 'duel' ? { bridge: s.bridgeId } : {}),
      },
      true,
      cls,
    );
    b.dataset.start = mode;
    return b;
  };
  const choose = select(
    'dr-course',
    'Course',
    course,
    circuits.map((k) => [k, tracks[k].name]),
    (v) => {
      draft.course = v;
      refresh();
    },
  );
  const spot = titleCard('Pocket Derby', `${golds(h).length}/${circuits.length} gold pennants`);
  const route = el(
    'div',
    'dr-route',
    forecast(track.route, -1),
    el('small', '', `${record ? `Best ${record} m · ` : ''}Gold at ${track.gold} m`),
  );
  const start = enter('Race solo', 'solo', 'green');
  start.prepend(icon('flag'));
  const go = s.linked
    ? enter('Challenge', 'duel', 'gold')
    : s.room
      ? link('Bridge', 'crew', 'crew')
      : null;
  return [
    spot,
    choose,
    roster(ctx, racer),
    route,
    line(start, go),
    line(
      link('Trophies', 'cups', 'cup'),
      record ? enter('Race echo', 'echo', '') : link('Rescue racers', 'roam', 'roam'),
    ),
    note(
      'Go farthest in seven turns. Dash costs two energy. Glide and Sip refill it. Glide on the same turn your rival dashes for a 2 m draft.',
    ),
    note(
      record
        ? 'An echo races with the moves from your best run. Drafting can change the final distances.'
        : 'Sprig races for free, as does every snail you rescue. Pick a favorite: all have equal speed.',
    ),
    !s.room ? note('For a head-to-head race, use Play together and build a bridge.') : null,
  ].filter(Boolean);
}
export function cups({ h, act, state, draft }) {
  const wins = golds(h);
  const out = [
    line(
      icon('cup'),
      detail('Trophy tent', `${wins.length} of ${circuits.length} gold pennants`),
      link('Race', 'derby', 'flag'),
    ),
    note(
      'First finish: one pearl. First gold: a star biscuit and a flag for Puddle. Gold is based on your distance, even if the other snail wins.',
    ),
  ];
  for (const course of circuits) {
    const t = tracks[course],
      score = best(h, course),
      record = h.derby.records[course],
      won = wins.includes(course),
      flying = h.derby.flag === course;
    const status = score
      ? `${racers[record.racer].name} · ${score} m · ${medal(t, score)}`
      : `Gold at ${t.gold} m`;
    const pin = icon(won ? 'flag' : course);
    if (won) pin.style.fill = color(t.flag);
    const go = link('Race', 'derby', 'arrow');
    go.onclick = () => {
      draft.course = course;
      draft.tent = state.race?.id;
    };
    const card = row(
      pin,
      detail(t.name, status),
      won
        ? act(
            flying ? 'Pack' : 'Fly flag',
            'pennant',
            { id: flying ? null : course },
            true,
            flying ? 'gold' : 'green',
          )
        : go,
    );
    card.dataset.cup = course;
    card.dataset.medal = score ? medal(t, score) : 'none';
    if (flying) card.dataset.flying = course;
    out.push(card);
  }
  out.push(
    wins.length === circuits.length
      ? link('Wear Victory lap', 'dyes', 'dyes')
      : note('Win all six gold flags to unlock Victory lap shell dye.'),
    link('Scout book', 'scoutbook', 'snail'),
  );
  return out;
}
export function derbyKey(e, body) {
  if (e.metaKey || e.altKey || e.ctrlKey || e.repeat || e.target.closest?.('select,input')) return;
  const m = { 1: 'g', 2: 'd', 3: 's' }[e.key];
  if (!m) return;
  const b = body.querySelector(`[data-move="${m}"]:enabled`);
  if (b) {
    e.preventDefault();
    b.focus({ preventScroll: true });
    b.click();
  }
}
