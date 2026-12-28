import { babies, fields, regions } from '../content/scouts.js';
import { places } from '../content/world.js';
import { routeTo } from './guide.js';
import { el, line, link, detail, icon, note, button } from './ui.js';
export function roam({ h, state, act }) {
  const w = state.roam,
    here = fields[h.place];
  const start = act(`Roam ${here.name}`, 'scout', { place: h.place, after: w?.id ?? 0 });
  if (!w)
    return [
      note('Look for three baby snails. Whistle near each one, then lead them to the gold flag.'),
      start,
      link('Scout book', 'scoutbook', 'book'),
    ];
  if (w.end) {
    const family = fields[w.place],
      mine = w.players[state.seat];
    const ending = el(
      'section',
      'scout-victory',
      icon('award'),
      el('h3', '', `${family.name} · Home!`),
      el('p', '', family.babies.map((b) => b.name).join(' · ')),
    );
    ending.dataset.rescued = w.place;
    ending.dataset.earned = String(w.prize);
    return [
      ending,
      note(
        w.prize
          ? 'Your first rescue here! +2 pearls and +1 star biscuit. Pick a passenger for Puddle.'
          : mine?.saved
            ? 'Everyone is safe. You’ve already earned this family’s gifts.'
            : 'Your neighbor led them home. Guide at least one yourself on the next search to earn the family.',
      ),
      h.rescues.includes(w.place)
        ? link(
            h.haven[w.place]?.roof ? 'Visit Snailhaven' : 'Build their free cottage',
            'haven',
            'home',
          )
        : link('Snailhaven', 'haven', 'home'),
      link('Choose a passenger', 'scoutbook', 'snail'),
      h.rescues.length === regions.length
        ? link('Wear Aurora ribbon', 'dyes', 'dyes')
        : link('Try another field', 'map', 'map'),
      start,
    ];
  }
  if (!w.players[state.seat])
    return [
      line(icon('pet'), detail(fields[w.place].name, `${w.safe.length} / 3 home`)),
      note(
        'Split up or go together. Each guide who returns a little one earns the whole family when the last one gets home.',
      ),
      state.linked
        ? act('Join search', 'tagAlong', { id: w.id })
        : link('Build a bridge to join', 'crew', 'crew'),
      link('Scout book', 'scoutbook', 'book'),
    ];
  const lens = el('div', 'range');
  lens.dataset.lens = 'roam';
  return [lens];
}
export function scoutbook({ h, state, act, send }) {
  const current = state.roam,
    live = current && !current.end;
  const out = [
    line(
      icon('snail'),
      detail(
        `${h.rescues.length} / ${regions.length} families`,
        h.rider ? `Riding along: ${babies[h.rider].name}` : 'Room for a passenger',
      ),
      link(live ? 'Resume' : 'Roam', 'roam', 'pet'),
    ),
    line(link('Snailhaven', 'haven', 'home'), link('Race a snail', 'derby', 'cup')),
    note(
      'Steer with the stick or WASD. Tap the ground to walk. Map shows every hiding spot. Press E or tap Whistle, then head for the gold flag. Bring all three home before leaving the search.',
    ),
  ];
  if (live && current.players[state.seat]) {
    const leave = button('Leave this search', () => {
      if (!leave.dataset.confirm) {
        leave.dataset.confirm = 'yes';
        leave.textContent = 'Lose this run and leave?';
        return;
      }
      send({ type: 'leaveSearch', id: current.id });
    });
    out.push(
      leave,
      note('Close the search to pause instead. Unfinished searches last only for this session.'),
    );
  }
  out.push(
    h.rescues.length === regions.length
      ? link('Aurora ribbon unlocked', 'dyes', 'dyes')
      : note(
          'First rescue per area: 2 pearls and 1 biscuit. Rescue all six families for the Aurora ribbon dye.',
        ),
  );
  for (const id of [h.place, ...regions.filter((k) => k !== h.place)]) {
    const f = fields[id],
      have = h.rescues.includes(id);
    const group = el(
      'div',
      'family',
      line(icon(id), detail(f.name, places[id].name), have ? icon('check') : null),
    );
    if (!have) {
      const dest = routeTo(h, id);
      group.append(
        link(
          dest ? dest[0] : live ? 'Resume search' : 'Find the family',
          dest ? dest[1] : 'roam',
          'next',
        ),
      );
    } else
      for (const b of f.babies) {
        const chosen = h.rider === b.id,
          pin = icon('snail');
        pin.style.fill = color(b.shell);
        const item = line(
          pin,
          detail(b.name, b.clue),
          act(
            chosen ? 'Rest' : 'Ride',
            'rideAlong',
            { id: chosen ? null : b.id },
            true,
            chosen ? 'gold' : 'green',
          ),
        );
        if (chosen) item.dataset.riding = b.id;
        group.append(item);
      }
    out.push(group);
  }
  return out;
}
export const color = (num) => '#' + num.toString(16).padStart(6, '0');
