import { chart, lakes, spirits } from '../content/moon.js';
import { perfect, litLakes, crowned } from '../core/atlas.js';
import { dyes } from '../content/lantern.js';
import { button, el, icon, line, link, note, row, detail } from './ui.js';
import { paddle } from './paddle.js';
import lakeArt from './moonlit.webp';

function postcard(title, caption) {
  const art = el('img');
  art.src = lakeArt;
  art.alt = 'Two kittens collecting starlight in a paper boat.';
  return el('div', 'md-card', art, el('strong', '', title), el('small', '', caption));
}
function boarding({ act }, b) {
  const { id, turn } = b,
    invited = b.invite === 'received';
  return [
    postcard(
      lakes[b.lake].name,
      invited ? 'Your neighbor saved you a seat' : 'Waiting for your neighbor',
    ),
    note(
      'One paper boat, two kittens. The inviter goes first, then you take turns. You each keep your own rewards.',
    ),
    invited
      ? act('Hop aboard', 'boardBoat', { id })
      : note('Your neighbor can join from Drift. You can close this page and come back.'),
    act(invited ? 'Stay ashore' : 'Cancel invitation', 'moor', { id, turn }, true, ''),
  ];
}
function rules(p) {
  const text = [
    'Glide to a lily, rock or shore. Collect three stars as you pass, then return to the lamp.',
  ];
  if (/[<>^v]/.test(p.cells)) text.push('Currents turn your boat mid-glide.');
  if (p.gates.length) text.push('Violet whirlpools send you to the other ring and stop you.');
  return text.join(' ');
}
export function drift(ctx) {
  const { h, state: s, draft, act, refresh } = ctx,
    b = s.boat;
  if (b?.invite) return boarding(ctx, b);
  if (b && (!b.prize || draft.ashore !== b.id)) return paddle(ctx, b);
  const routes = h.moon.routes,
    id = draft.lake ?? chart.find((k) => !routes[k]) ?? chart[0],
    lake = lakes[id];
  const select = el(
    'select',
    '',
    ...chart.map(
      (k, i) =>
        new Option(
          `${i + 1}. ${lakes[k].name}${routes[k] ? (routes[k].length === lakes[k].par ? ' ★' : ' ✓') : ''}`,
          k,
        ),
    ),
  );
  select.id = 'md-lake';
  select.value = id;
  select.onchange = () => {
    draft.lake = select.value;
    refresh();
  };
  const data = { lake: id, after: b?.id ?? 0 };
  const launch = act('Sail solo', 'driftOut', { ...data, pair: false });
  launch.id = 'md-solo';
  launch.prepend(icon('cove'));
  const invite = s.linked
    ? act('Invite', 'driftOut', { ...data, pair: true, bridge: s.bridgeId }, true, 'md-night')
    : link('Caravan', 'crew', 'crew');
  invite.id = 'md-invite';
  const atlas = link('Sky atlas', 'atlas', 'Star');
  return [
    postcard('The landing', `${Object.keys(routes).length} / ${chart.length} lakes lit`),
    el('label', 'md-picker', 'Lake', select),
    el(
      'div',
      'md-par',
      icon('Star'),
      `Par ${lake.par}`,
      el('span', '', routes[id] ? `Best ${routes[id].length}` : 'Uncharted'),
      el('b', '', spirits[lake.spirit].name),
    ),
    note(rules(lake)),
    line(launch, s.room ? invite : atlas),
    s.room
      ? line(
          atlas,
          note(
            s.linked ? 'Invite your neighbor to share the oar.' : 'Build a bridge to share a boat.',
          ),
        )
      : note('Play together and build a bridge for a two-kitten boat.'),
    note('Earn a pearl on your first return. Match the fewest moves (par) for silk.'),
  ];
}
export function atlas({ h, draft, act, state }) {
  const entries = Object.entries(spirits),
    lit = Object.keys(h.moon.routes).length;
  const friends = entries.map(([id, friend]) => {
    const known = litLakes(h, id).length,
      wearing = h.moon.spirit === id,
      both = crowned(h, id);
    const lakesOf = chart.filter((k) => lakes[k].spirit === id);
    const next = lakesOf.find((k) => !h.moon.routes[k]);
    const action = known
      ? act(
          wearing ? 'Rest' : 'Call',
          'skyFriend',
          { id: wearing ? null : id },
          true,
          wearing ? 'md-night' : 'green',
        )
      : link('Find', 'drift');
    if (!known)
      action.onclick = () => {
        draft.lake = next;
        draft.ashore = state.boat?.id;
      };
    if (known) action.setAttribute('aria-pressed', String(wearing));
    action.dataset.sky = id;
    action.dataset.crowned = both ? 'yes' : 'no';
    const mark = icon(both ? 'crown' : known ? 'Star' : 'locked');
    if (known) mark.style.fill = `#${friend.color.toString(16).padStart(6, '0')}`;
    const block = row(
      mark,
      detail(
        known ? `${friend.name} · ${friend.kind}` : friend.kind,
        both
          ? 'Crowned' + (wearing ? ' · Flying' : '')
          : next
            ? `${known ? 'Crown' : 'Meet'} at ${lakes[next].name}`
            : '',
      ),
      action,
    );
    if (both) {
      const journal = el(
        'details',
        'md-lore',
        el('summary', '', `Read ${friend.name}’s story`),
        el('p', '', friend.story),
      );
      return el('div', 'md-record', block, journal);
    }
    return block;
  });
  const paint = ['drift', 'eclipse'].map((id) => {
    const owned = h.dyes.includes(id),
      on = h.dye === id;
    return row(
      icon('dyes'),
      detail(dyes[id].name, on ? 'On Puddle' : owned ? 'Ready to wear' : dyes[id].unlock),
      act(on ? 'Worn' : 'Wear', 'dye', { id }, owned && !on),
    );
  });
  return [
    row(
      icon('Moon'),
      detail(`${lit} / ${chart.length} lakes lit`, `${perfect(h).length} at par`),
      link('Drift', 'drift', 'cove'),
    ),
    note(
      'One spirit can fly above Puddle alongside your pet and passenger. Light both lakes for a crown and a bedtime story.',
    ),
    ...friends,
    ...paint,
  ];
}
