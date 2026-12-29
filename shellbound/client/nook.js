import { pieces, positions, poses, tokens, themes } from '../content/nook.js';
import { items, places } from '../content/world.js';
import { arrangeRoom } from '../core/nook.js';
import { pin } from './roomframe.js';
import { readyStories } from './scrapbook.js';
import { el, button, icon, link } from './ui.js';
export { cabinet, memories } from './scrapbook.js';
const id = (name, node) => Object.assign(node, { id: 'nk-' + name });
const yes = (flag) => (flag ? 'yes' : 'no');
const poseIcons = { sit: 'cat', wave: 'wave', cocoa: 'cafe', doze: 'doze' };
function photoButton({ photograph, notify }, model) {
  const error = () => notify('No photo this time. Try again in 3D mode.');
  return id(
    'photo',
    button(
      'Photo',
      () => {
        try {
          const photo = photograph();
          if (!photo) return error();
          photo.toBlob((blob) => {
            if (!blob) return error();
            const a = el('a');
            a.download = `shellbound-${model.place}-${model.night ? 'night' : 'day'}.png`;
            a.href = URL.createObjectURL(blob);
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 60000);
          }, 'image/png');
        } catch {
          error();
        }
      },
      'gold',
      'photo',
    ),
  );
}
function controls(ctx, model, panel, go, flat) {
  const { act, h, state, send } = ctx,
    n = h.nook,
    bridge = state.bridgeId;
  const visiting = model.guest;
  const shots = el('div', 'nk-poses');
  for (const [k, label] of Object.entries(poses)) {
    const pick = button(
      label,
      () => send({ type: 'sitForPhoto', pose: k, bridge }),
      '',
      poseIcons[k],
    );
    pick.dataset.posePick = k;
    pick.setAttribute('aria-pressed', String(model.poses[visiting ? 1 : 0] === k));
    shots.append(pick);
  }
  const tools = el('div', 'nk-tools');
  if (!visiting) {
    const light = act(
      model.night ? 'Day' : 'Night',
      'lamplight',
      { revision: n.revision },
      true,
      '',
    );
    light.prepend(icon(model.night ? 'day' : 'night'));
    tools.append(light);
  }
  if (!flat) tools.append(photoButton(ctx, model));
  if (state.linked)
    tools.append(id('cross', act(visiting ? 'Go home' : 'Visit', 'cross', {}, true, 'green')));
  else if (state.peer) tools.append(act('Bridge', 'bridge'));
  const ready = readyStories(n);
  const actions = el('div', visiting ? 'nk-gifts' : 'nk-actions');
  let hint;
  if (visiting) {
    for (const [k, t] of Object.entries(tokens)) {
      const given = model.gifts.includes(k),
        have = h.bag[t.item];
      const gift = act(t.name, 'mantel', { id: k, bridge }, !given && have > 0, '');
      gift.append(el('small', '', given ? 'On display' : `${items[t.item]} ${have}/1`));
      gift.prepend(icon(given ? 'check' : t.item));
      actions.append(gift);
    }
    hint =
      model.gifts.length === Object.keys(tokens).length
        ? 'All three keepsakes are here!'
        : 'Give a toy for one crop. Earn a pearl.';
  } else {
    const book = id(
      'stories',
      link(ready.length ? 'Save memory' : 'Scrapbook', 'memories', 'book'),
    );
    if (ready.length) book.className = 'gold';
    actions.append(
      id(
        'arrange',
        button('Arrange', () => go('arrange'), 'green', 'move'),
      ),
      id('make', link('Craft', 'cabinet', 'shop')),
      id(
        'style',
        button('Style', () => go('style'), '', 'dyes'),
      ),
      book,
    );
    if (ready.length) hint = 'A new story is ready in your scrapbook.';
    else if (!n.stories.length) hint = 'First story: put the lamp beside the books at night.';
    else if (model.poses[1]) hint = 'Two kittens, one home. Try a pose together.';
    else if (state.linked) hint = 'Visit next door to leave a gift on the mantel.';
    else
      hint = `${themes[model.theme].name} · ${n.owned.length} pieces · ${n.stories.length} ${n.stories.length === 1 ? 'memory' : 'memories'}`;
  }
  panel.append(tools, shots, actions);
  return hint;
}
function stylePanel({ h, act }, panel) {
  const n = h.nook;
  const list = el('div', 'nk-colors');
  for (const [key, t] of Object.entries(themes)) {
    const locked = n.stories.length < t.need,
      chosen = key === n.theme;
    const b = act(t.name, 'wallpaper', { id: key, revision: n.revision }, !locked && !chosen, '');
    const fabric = el('span', 'nk-swatch');
    fabric.style.background = '#' + t.fabric.toString(16).padStart(6, '0');
    b.prepend(fabric);
    b.append(
      el(
        'small',
        '',
        locked
          ? `${t.need} ${t.need === 1 ? 'memory' : 'memories'}`
          : chosen
            ? 'Wearing'
            : 'Unlocked',
      ),
    );
    list.append(b);
  }
  panel.append(list);
  return 'Save memories to unlock more colors.';
}
function editPanel({ h, refresh, act }, panel, p) {
  const n = h.nook,
    select = id('item', el('select'));
  select.setAttribute('aria-label', 'Piece to place');
  for (const k of n.owned) {
    const at = n.layout.indexOf(k);
    select.add(new Option(`${pieces[k].name} · ${at < 0 ? 'Stored' : at + 1}`, k));
  }
  select.add(new Option('Put a piece away', ''));
  select.value = p.id ?? '';
  select.onchange = () => {
    p.id = select.value || null;
    delete p.preview;
    refresh();
  };
  panel.append(select);
  if (p.preview) {
    const { slot } = p.preview,
      old = n.layout[slot],
      swap = n.layout.includes(p.id) && p.id !== null;
    const note = !p.id
      ? `Store ${pieces[old].name}?`
      : old
        ? `${swap ? 'Swap with' : 'Put away'} ${pieces[old].name}?`
        : `Move to ${positions[slot]}?`;
    panel.append(
      el(
        'div',
        'nk-tools',
        id(
          'cancel',
          button('Cancel', () => {
            delete p.preview;
            refresh();
          }),
        ),
        act('Save', 'furnish', { slot, id: p.id, revision: n.revision }),
      ),
    );
    return note;
  }
  return p.id
    ? 'Choose a piece, then tap a numbered spot.'
    : 'Tap a piece to return it to the cupboard.';
}
function markedFloor(lens, model, editor, flat, ctx) {
  const { notify, refresh, h } = ctx;
  for (const [index, k] of model.layout.entries()) {
    const a = pin(index),
      name = k ? pieces[k].name : 'Empty';
    const marker = el('button', 'nk-spot');
    marker.style.left = `${100 * a.x}%`;
    marker.style.top = `${100 * a.y}%`;
    marker.title = `${index + 1} · ${positions[index]} · ${name}`;
    marker.setAttribute('aria-label', marker.title);
    marker.dataset.spot = index;
    marker.dataset.piece = k ?? '-';
    if (flat) {
      marker.style.setProperty('--floor-x', `${[19, 50, 81, 81, 50, 19][index]}%`);
      marker.style.setProperty('--floor-y', index < 3 ? '27%' : '81%');
      marker.append(icon(k ? pieces[k].icon : 'dot'));
    }
    marker.append(el('b', '', index + 1));
    marker.setAttribute('aria-pressed', String(editor.preview?.slot === index));
    marker.onclick = () => {
      if (h.nook.layout[index] === editor.id) {
        delete editor.preview;
        refresh();
        notify(editor.id ? 'Already here. Try a different spot.' : 'This spot is empty.');
        return;
      }
      editor.preview = { slot: index, revision: h.nook.revision };
      refresh();
    };
    lens.append(marker);
  }
}
// The fallback is a storybook illustration, not a live portrait. Keep the picture clear
// and distinguish the two players' actual poses and delivered keepsakes in the caption.
function caption(model) {
  const text = model.poses
    .map((k, i) => (k ? `${i ? 'Guest' : 'Keeper'}: ${poses[k]}` : null))
    .filter(Boolean)
    .join(' · ');
  const result = el('div', 'nk-caption', el('strong', '', text));
  if (model.gifts.length) {
    const shelf = el('div', 'nk-mantel', icon('heart'));
    for (const k of model.gifts) {
      const item = el('span', '', tokens[k].name);
      item.dataset.keepsake = k;
      shelf.append(item);
    }
    result.append(shelf);
  }
  return result;
}
export function nook(ctx) {
  const { h, state, draft, refresh } = ctx,
    n = h.nook;
  const model = { ...state.inside },
    flat = document.querySelector('#world').classList.contains('paper');
  if (model.guest) delete draft.inside;
  const p = (draft.inside ??= { mode: 'visit' });
  const go = (mode) => {
    draft.inside = { mode, id: 'lamp' };
    refresh();
  };
  const editing = p.mode === 'arrange';
  if (p.preview?.revision !== n.revision) delete p.preview;
  if (editing && p.preview) model.layout = arrangeRoom(n, p.id, p.preview.slot);
  const shell = el('section', 'nk'),
    title = el(
      'div',
      'nk-heading',
      el(
        'strong',
        '',
        model.guest
          ? 'Next door'
          : editing
            ? 'Arrange'
            : p.mode === 'style'
              ? 'Room colors'
              : 'Cottage Lights',
      ),
      el('span', '', icon(model.night ? 'night' : 'day'), places[model.place].name),
    );
  shell.dataset.night = yes(model.night);
  shell.dataset.view = p.mode;
  shell.dataset.flat = yes(flat);
  const lens = el('div', 'nk-lens');
  lens.interior = model;
  Object.assign(lens.dataset, {
    lens: 'nook',
    preview: yes(p.preview),
    theme: model.theme,
    night: yes(model.night),
    guest: yes(model.guest),
    place: model.place,
    toys: model.gifts.length,
    pose: model.poses.map((k) => k || '-').join(':'),
  });
  lens.setAttribute(
    'aria-label',
    `${model.night ? 'Night' : 'Day'} in ${places[model.place].name}. ${model.layout
      .filter(Boolean)
      .map((k) => pieces[k].name)
      .join(', ')}.`,
  );
  if (editing) markedFloor(lens, model, p, flat, ctx);
  else if (flat) lens.append(caption(model));
  const panel = el('div', 'nk-toolshelf');
  const hint = editing
    ? editPanel(ctx, panel, p)
    : p.mode === 'style'
      ? stylePanel(ctx, panel)
      : controls(ctx, model, panel, go, flat);
  if (p.mode !== 'visit')
    panel.append(
      id(
        'done',
        button('Done', () => go('visit'), p.preview ? '' : 'green', 'check'),
      ),
    );
  const status = el('div', 'nk-tip', hint);
  status.dataset.feedback = hint;
  status.setAttribute('role', 'status');
  panel.append(status);
  shell.append(title, lens, panel);
  return [shell];
}
export function nookKeys(event, body) {
  if (
    event.repeat ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    event.target.tagName === 'SELECT'
  )
    return;
  const key = event.key.toLowerCase(),
    node = body.querySelector(
      /^[1-6]$/.test(key)
        ? `button[data-spot="${Number(key) - 1}"]`
        : key === 'p'
          ? '#nk-photo'
          : key === 'a'
            ? '#nk-arrange'
            : key === 'l'
              ? '[data-act=lamplight]'
              : '#nk-unbound',
    );
  if (node) {
    event.preventDefault();
    node.click();
  }
}
