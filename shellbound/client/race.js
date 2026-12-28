import { racers, tracks, ground, moves } from '../content/derby.js';
import { runPlan, tank, stride } from '../core/sprint.js';
import { el, button, icon, line, link } from './ui.js';
import { color } from './scoutbook.js';
export const medal = (track, meters) =>
  meters >= track.gold ? 'gold' : meters >= track.gold - 5 ? 'silver' : 'bronze';
export function forecast(route, active) {
  return el(
    'div',
    'dr-forecast',
    ...[...route].map((v, i) => {
      const turf = ground[v];
      const chip = el('span', 'dr-tile', icon(turf.symbol), el('b', '', i + 1));
      chip.title = `${i + 1}. ${turf.name} · ${turf.clue}`;
      chip.setAttribute('aria-label', chip.title);
      chip.dataset.turf = v;
      chip.dataset.phase = i === active ? 'now' : i < active ? 'past' : 'ahead';
      return chip;
    }),
  );
}
function board(person, side, label) {
  const { racer, meters, energy, splits } = person;
  const last = splits.at(-1);
  const cells = el(
    'span',
    'dr-tank',
    icon('bolt'),
    ...Array.from({ length: tank }, (_, i) => el('i', i < energy ? 'full' : '')),
  );
  cells.setAttribute('aria-label', `${energy} of ${tank} energy`);
  const snail = icon('snail');
  snail.style.fill = color(racers[racer].shell);
  const row = el(
    'section',
    'dr-stats',
    el(
      'div',
      'dr-runner',
      snail,
      el('strong', '', racers[racer].name),
      el('span', 'dr-side', label),
      el('b', '', `${meters} m`),
    ),
    el(
      'div',
      'dr-summary',
      cells,
      el(
        'small',
        '',
        last
          ? `${moves[last.move].name}${last.draft ? ' + draft' : ''} · ${last.meters} m`
          : 'On the line',
      ),
    ),
  );
  Object.assign(row.dataset, { side, racer, distance: meters, energy });
  return row;
}
function paperLane(person, you) {
  const snail = icon('snail');
  snail.style.fill = color(racers[person.racer].shell);
  const marker = el('div', 'dr-pawn', snail, el('small', '', you ? 'You' : 'Rival'));
  marker.style.left = `${Math.min(91, 9 + person.meters * 1.6)}%`;
  return el('div', 'dr-lane', marker);
}
function controls({ act, send }, r, stage, you) {
  const i = you.splits.length,
    tile = stage.route[i],
    land = ground[tile];
  const options = el('div', 'dr-choices');
  for (const [k, m] of Object.entries(moves)) {
    const legal = you.energy + m.energy >= 0;
    const base = stride(tile, k, tank).meters;
    const b = act('', 'raceStep', { id: r.id, leg: i, move: k }, legal && !r.pick, 'dr-move');
    b.dataset.move = k;
    b.setAttribute('aria-pressed', String(r.pick === k));
    b.append(
      el('b', '', icon(m.symbol), m.name),
      el(
        'small',
        '',
        legal ? `${base} m · ${m.energy > 0 ? '+' : ''}${m.energy}` : 'Need 2',
        icon('bolt'),
      ),
    );
    options.append(b);
  }
  const exit = button('Retire', () => {
    if (exit.dataset.sure) {
      send({ type: 'scrubRace', id: r.id });
      return;
    }
    exit.dataset.sure = 'yes';
    exit.textContent = 'Leave?';
    setTimeout(() => {
      delete exit.dataset.sure;
      exit.textContent = 'Retire';
    }, 3500);
  });
  exit.id = 'dr-exit';
  const text = r.pick
    ? `${moves[r.pick].name} locked · waiting for rival`
    : r.ready
      ? 'Rival locked · your turn'
      : 'Glide vs Dash: +2 m';
  return [
    forecast(stage.route, i),
    el('div', 'dr-call', icon(land.symbol), el('strong', '', land.name), el('span', '', land.clue)),
    options,
    el(
      'div',
      'dr-bottom',
      exit,
      el('span', '', r.pick ? icon('locked') : null, text),
      el('small', '', 'Keys 1 · 2 · 3'),
    ),
  ];
}
function finish(ctx, r, you, them, t) {
  const { draft, refresh, h } = ctx;
  const award = medal(t, you.meters),
    result =
      you.meters === them.meters ? 'A tie!' : you.meters > them.meters ? 'You won!' : 'Rival wins';
  const tag = el(
    'div',
    'dr-award',
    icon('cup'),
    el('strong', '', result),
    el('b', '', `${award} · ${you.meters} m`),
  );
  tag.dataset.finish = award;
  const pay = [
    r.prize.improved ? 'Personal best!' : '',
    r.prize.pearl ? '+1 pearl' : '',
    r.prize.biscuit ? '+1 biscuit & flag' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const review = button(
    'Review',
    () => {
      draft.review = { id: r.id, leg: 1 };
      refresh();
    },
    '',
    'recap',
  );
  review.id = 'dr-review';
  const tent = button(
    'Race tent',
    () => {
      draft.course = r.course;
      draft.tent = r.id;
      draft.racer = r.mine.racer;
      draft.review = null;
      refresh();
    },
    'green',
    'flag',
  );
  tent.id = 'dr-tent';
  const trophy = link(
    h.dyes.includes('victory') ? 'Victory lap' : 'Trophies',
    h.dyes.includes('victory') ? 'dyes' : 'cups',
    'cup',
  );
  return [
    tag,
    el('p', 'dr-caption', pay || `Best run kept · Gold at ${t.gold} m`),
    line(review, trophy, tent),
  ];
}
function review({ draft, refresh }, r, t, i) {
  const step = (delta) => () => {
    draft.review.leg += delta;
    refresh();
  };
  const prev = button('Back', step(-1));
  prev.disabled = i === 1;
  const next = button('Next', step(1));
  next.id = 'dr-next';
  next.disabled = i === t.route.length;
  const end = button(
    'Results',
    () => {
      draft.review = null;
      refresh();
    },
    'green',
    'cup',
  );
  end.id = 'dr-results';
  const terrain = ground[t.route[i - 1]];
  const row = el(
    'div',
    'dr-call',
    el('strong', '', `Leg ${i} · ${terrain.name}`),
    el('span', '', terrain.clue),
  );
  row.dataset.review = i;
  return [forecast(t.route, i - 1), row, line(prev, next, end)];
}
export function runway(ctx, r) {
  const t = tracks[r.course],
    n = t.route.length,
    recap = !!r.prize && ctx.draft.review?.id === r.id;
  const leg = recap ? ctx.draft.review.leg : r.mine.plan.length;
  const player = (a, b) => ({
    racer: a.racer,
    ...runPlan(r.course, a.plan.slice(0, leg), b.plan.slice(0, leg)),
  });
  const you = player(r.mine, r.rival),
    them = player(r.rival, r.mine);
  const title = el(
    'div',
    'dr-title',
    icon('flag'),
    el('strong', '', t.name),
    el('b', '', recap ? 'Replay' : r.prize ? 'Finish' : `Leg ${leg + 1}/${n}`),
    el('small', '', icon('cup'), `${t.gold} m`),
  );
  const scores = el(
    'div',
    'dr-scores',
    board(you, 'you', 'You'),
    board(them, 'them', r.mode === 'solo' ? 'Pacer' : r.mode === 'echo' ? 'Echo' : 'Rival'),
  );
  const lens = el(
    'div',
    'dr-lens',
    el('div', 'dr-flat', paperLane(them, false), paperLane(you, true)),
  );
  Object.assign(lens.dataset, { lens: 'derby', leg, locked: !!r.pick, ready: r.ready });
  lens.sprint = { id: r.id, course: r.course, you, them, leg, finish: !!r.prize && !recap };
  const tools = recap
    ? review(ctx, r, t, leg)
    : r.prize
      ? finish(ctx, r, you, them, t)
      : controls(ctx, r, t, you);
  const deck = el('div', 'dr-console', ...tools);
  return el('div', 'dr-track', title, scores, lens, deck);
}
