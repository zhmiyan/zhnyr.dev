import { paths, roofs, requests } from '../content/haven.js';
import { fields, regions } from '../content/scouts.js';
import { items, places } from '../content/world.js';
import { lit, lights } from '../core/haven.js';
import { routeTo, supplies } from './guide.js';
import { color } from './scoutbook.js';
import { el, button, link, tool, icon, detail } from './ui.js';
const bar = (...parts) => el('div', 'hv-row', ...parts);
function plotButton(id, model, selected, available, choose) {
  const p = model[id],
    bright = lit(p),
    name = paths[id].name;
  const badge = bright ? 'lamp' : p?.roof ? 'heart' : available ? 'shop' : p?.wet ? 'meadow' : id;
  const sign = el('span', 'plot-sign', icon(badge), el('b', '', name));
  const tile = button('', () => choose(id), 'plot');
  Object.assign(tile.dataset, { plot: id, house: p?.roof || 'empty', wet: !!p?.wet, lit: bright });
  tile.setAttribute('aria-pressed', String(selected === id));
  tile.setAttribute(
    'aria-label',
    `${name}, ${p?.roof ? roofs[p.roof].name : available ? 'ready to build' : 'empty plot'}${bright ? ', lit' : p?.wet ? ', watered' : ''}`,
  );
  const picture = el('span', 'paper-plot', icon(p?.roof ? 'home' : p?.wet ? 'meadow' : id));
  if (p?.roof) {
    picture.style.setProperty('--roof', color(roofs[p.roof].color));
    const group = el('span', 'paper-family');
    for (const b of fields[id].babies) {
      const snail = icon('snail');
      snail.style.fill = color(b.shell);
      group.append(snail);
    }
    picture.append(group);
  }
  tile.append(picture, sign);
  return tile;
}
function buildMenu({ act, draft, refresh }, place, p) {
  const options = bar();
  for (const [roof, spec] of Object.entries(roofs)) {
    const b = act(spec.name, 'settle', { place, roof }, roof !== p?.roof, 'roof-choice');
    b.dataset.roof = roof;
    const symbol = icon(roof === p?.roof ? 'check' : 'home');
    symbol.style.fill = color(spec.color);
    b.prepend(symbol);
    b.addEventListener(
      'click',
      () => {
        draft.tinker = null;
      },
      { capture: true },
    );
    options.append(b);
  }
  return [
    el(
      'p',
      'hv-quote',
      p?.roof
        ? 'Choose another roof. Your flowers and gifts stay put.'
        : `Build a free cottage for ${fields[place].babies.map((b) => b.name).join(', ')}. You can change the roof later.`,
    ),
    options,
  ];
}
function household(ctx, id, p, guest) {
  const { h, state, draft, refresh, act } = ctx;
  const family = fields[id].babies;
  const focus =
    family.find((b) => draft.child === b.id) || family.find((b) => !p.gifts[b.id]) || family[0];
  const tabs = bar();
  for (const b of family) {
    const who = p.gifts[b.id],
      tag = button(
        b.name,
        () => {
          draft.child = b.id;
          refresh();
        },
        'hv-name',
        who ? 'heart' : 'snail',
      );
    tag.firstChild.style.fill = who ? '#ff916b' : color(b.shell);
    tag.dataset.child = b.id;
    if (who) tag.dataset.given = who;
    tag.setAttribute('aria-pressed', String(b === focus));
    tabs.append(tag);
  }
  const given = p.gifts[focus.id],
    { ask, reply, item } = requests[focus.id];
  const copy = given ? (given === 'guest' ? 'A neighbor helped! ' : '') + reply : `“${ask}”`;
  const quote = el('p', 'hv-quote', copy);
  if (given) return [tabs, bar(quote)];
  const need = supplies(h, { [item]: 1 });
  const action = need
    ? link(`${items[item]} · ${need[0]}`, need[1])
    : act(
        `Give 1 ${items[item]}`,
        'wish',
        { id: focus.id, bridge: guest ? state.bridgeId : null },
        true,
        'gold',
      );
  action.classList.add('hv-give');
  return [tabs, bar(quote, action)];
}
function overview(ctx, model, guest) {
  const { state, draft, refresh, act } = ctx;
  const zoom = tool(
    draft.zoom ? 'Whole garden' : 'Close-up',
    () => {
      draft.zoom = !draft.zoom;
      refresh();
    },
    draft.zoom ? 'arrange' : 'focus',
  );
  zoom.id = 'haven-zoom';
  zoom.setAttribute('aria-pressed', String(!!draft.zoom));
  const sky = tool(
    draft.night ? 'Sunrise' : 'Dusk',
    () => {
      draft.night = !draft.night;
      refresh();
    },
    draft.night ? 'Sun' : 'Moon',
  );
  sky.id = 'haven-sky';
  sky.setAttribute('aria-pressed', String(!!draft.night));
  const meter = el(
    'div',
    'hv-meter',
    el('strong', '', guest ? 'Next door' : 'Snailhaven'),
    el('span', '', icon('lamp'), `${lights(model)}/${regions.length} lit`),
  );
  const nav = el('div', 'hv-nav', meter, zoom, sky);
  if (state.linked) nav.append(act(guest ? 'Go home' : 'Visit', 'cross', {}, true, 'hv-cross'));
  else if (state.room) nav.append(link('Bridge', 'crew'));
  return nav;
}
export function haven(ctx) {
  const { h, state, draft, refresh } = ctx;
  const guest = !!state.guestGarden,
    model = state.guestGarden || h.haven;
  if (draft.neighbor !== guest) {
    draft.neighbor = guest;
    draft.child = null;
    draft.tinker = null;
    draft.zoom = false;
    if (guest) draft.plot = regions.find((k) => model[k]?.roof) || 'meadow';
    else if (draft.homePlot) draft.plot = draft.homePlot;
  }
  const id = (draft.plot ??= h.rescues.find((k) => !model[k]?.roof) || h.rescues[0] || h.place);
  if (!guest) draft.homePlot = id;
  const p = model[id],
    ready = !guest && h.rescues.includes(id),
    index = regions.indexOf(id);
  function choose(key) {
    draft.plot = key;
    draft.child = null;
    draft.tinker = null;
    refresh();
  }
  const lens = el(
    'div',
    'hv-plots',
    ...regions.map((k) => plotButton(k, model, id, !guest && h.rescues.includes(k), choose)),
  );
  lens.dataset.lens = 'haven';
  lens.garden = { model, selected: id, zoom: !!draft.zoom, night: !!draft.night };
  const status = lit(p)
    ? 'Cottage lit!'
    : p?.roof
      ? `${Object.keys(p.gifts).length}/3 wishes · ${p.wet ? 'watered' : 'needs water'}`
      : ready
        ? 'Family ready to move in'
        : guest
          ? 'No cottage yet'
          : places[id].name;
  const left = tool('Previous plot', () => choose(regions.at(index - 1)), 'next');
  left.classList.add('hv-prev');
  const right = tool('Next plot', () => choose(regions[(index + 1) % regions.length]), 'next');
  const title = el('div', 'hv-title', left, detail(paths[id].name, status), right);
  const desk = el('section', 'hv-desk', title);
  const foot = bar();
  const remodeling = draft.tinker === id;
  if (p?.roof && !remodeling) desk.append(...household(ctx, id, p, guest));
  else if (ready) desk.append(...buildMenu(ctx, id, p));
  else if (guest)
    desk.append(
      el(
        'p',
        'hv-quote',
        'No one lives here yet. Pick an occupied cottage to give a little one something from your bag.',
      ),
    );
  else {
    const route = routeTo(h, id),
      active = state.roam && !state.roam.end;
    desk.append(
      el(
        'p',
        'hv-quote',
        `Rescue ${fields[id].babies.map((b) => b.name).join(', ')} in ${fields[id].name} to build here. ${p?.wet ? 'The garden is ready.' : 'You can bring water here now.'}`,
      ),
    );
    foot.append(
      active
        ? link('Open search', 'roam', 'roam')
        : route
          ? link(route[0], route[1])
          : link('Roam', 'roam', 'roam'),
    );
  }
  if (!guest) {
    const dew = link(p?.wet ? 'Watered' : 'Dewpath', 'dew', p?.wet ? 'check' : 'tea');
    dew.onclick = () => {
      draft.replayDew = null;
      draft.hint = -1;
    };
    foot.append(dew);
    if (p?.roof) {
      const style = button(
        remodeling ? 'Back' : 'Roof',
        () => {
          draft.tinker = remodeling ? null : id;
          refresh();
        },
        '',
        remodeling ? 'undo' : 'home',
      );
      style.id = 'remodel';
      foot.append(style);
    }
    if (lights(model)) {
      const dye = link('Wear dye', 'dyes', 'dyes');
      if (lit(p)) dye.classList.add('hv-reward');
      foot.append(dye);
    } else if (ready || p?.roof) foot.append(link('Scouts', 'scoutbook', 'book'));
  } else
    foot.append(
      el('p', 'hv-visitor', 'Gifts come from your bag. Only the keeper can build or water.'),
    );
  desk.append(foot);
  const shell = el(
    'div',
    'hv-shell',
    overview(ctx, model, guest),
    el('div', 'hv-window', lens),
    desk,
  );
  Object.assign(shell.dataset, { selected: id, night: !!draft.night, zoom: !!draft.zoom, guest });
  return [shell];
}
