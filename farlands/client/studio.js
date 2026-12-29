import { inside, room } from '../world/cottage.js';
import { current, lock, slots, wreath, dress } from '../core/threads.js';
import { roomAt } from '../world/village.js';
import { distance } from '../core/harvest.js';
const $ = (id) => document.getElementById(id);
function el(tag, text, style) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (style) n.className = style;
  return n;
}
function button(text, fn, style) {
  const b = el('button', text, style);
  b.type = 'button';
  b.onclick = fn;
  return b;
}
const press = (btn, on) => btn.setAttribute('aria-pressed', String(on));
const pages = { outfit: 'Outfit', features: 'You', dyes: 'Dyes', gear: 'Gear', saved: 'Saved' };
export function studio(book, send, preview) {
  const dialog = $('bag'),
    mirror = $('mirror'),
    options = $('options'),
    tabs = $('tabs');
  let state, draft, name, angle, tab, signature, drag;
  const active = (id) => dialog.open && !$(id).hidden;
  const say = (text) => {
    $('feedback').textContent = text;
  };
  const submit = (command) => {
    if (command.type === 'dress') {
      const { error } = dress(book, state.me, command);
      if (error) {
        say(error);
        return;
      }
    }
    send(command);
  };
  const apply = (slot) => submit({ type: 'dress', name, look: { ...draft }, slot });
  $('wear').onclick = () => apply();
  $('reset-look').onclick = () => {
    reset();
    select(tab);
  };
  function repaint() {
    preview(mirror, draft, angle, wreath(book, { ...state.me, look: draft }));
  }
  function reset() {
    draft = current(book, state.me);
    name = state.me.name;
    angle = -0.23;
    repaint();
  }
  $('rotate-left').onclick = () => {
    angle -= Math.PI / 4;
    repaint();
  };
  $('rotate-right').onclick = () => {
    angle += Math.PI / 4;
    repaint();
  };
  mirror.onpointerdown = (e) => {
    mirror.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, angle, id: e.pointerId };
  };
  mirror.onpointermove = (e) => {
    if (drag?.id === e.pointerId) {
      angle = drag.angle - (e.clientX - drag.x) * 0.02;
      repaint();
    }
  };
  mirror.onlostpointercapture = () => {
    drag = null;
  };
  for (const [id, label] of Object.entries(pages)) {
    const b = button(label, () => select(id));
    b.dataset.tab = id;
    tabs.append(b);
  }
  function row(label) {
    const line = el('fieldset'),
      title = el('legend', label),
      group = el('div', undefined, 'samples');
    line.append(title, group);
    options.append(line);
    return { title, group };
  }
  function choices(key, f) {
    const { title, group } = row(f.label);
    function mark() {
      const chosen = f.options[draft[key]];
      title.textContent = f.label + (chosen.color ? ' · ' + chosen.label : '');
      for (const b of group.children) press(b, b.dataset.choice === draft[key]);
    }
    for (const [id, o] of Object.entries(f.options)) {
      const reason = lock(book, state.me, o);
      const b = button(o.color ? '' : o.label, () => {
        draft[key] = id;
        mark();
        if (key === 'back') angle = Math.PI - 0.22;
        else if (['hat', 'face', 'hair', 'cut', 'wreath'].includes(key)) angle = -0.23;
        repaint();
        say('Private preview · Wear to apply.');
      });
      b.dataset.field = key;
      b.dataset.choice = id;
      if (o.color) {
        b.className = 'dye';
        b.title = o.label;
        b.setAttribute('aria-label', `${f.label}: ${o.label}`);
        b.style.setProperty('--sample', o.color);
      }
      if (reason) {
        b.disabled = true;
        b.append(el('small', reason));
      }
      group.append(b);
    }
    mark();
  }
  function gear() {
    for (const [slot, g] of Object.entries(book.threads.gear)) {
      const { group } = row(g.label);
      for (const [id, o] of Object.entries(g.options)) {
        const b = button(o.label, () => submit({ type: 'equip', slot, id }));
        b.dataset.gear = id;
        b.dataset.slot = slot;
        const effect = [
          ...Object.entries(o.xp || {}).map(([key, n]) => `+${n} ${book.skills[key].label} XP`),
          ...Object.entries(o.conserve || {}).map(
            ([key, n]) => `${book.stats[key].label} drains ${n}% slower`,
          ),
        ];
        const reason = lock(book, state.me, o);
        if (effect.length) b.append(el('small', effect.join(' · ')));
        if (reason) {
          b.disabled = true;
          b.append(el('small', reason));
        }
        group.append(b);
      }
    }
    markGear();
  }
  function markGear() {
    for (const b of options.querySelectorAll('[data-gear]')) {
      const { slot, gear } = b.dataset;
      press(b, (state.me.gear?.[slot] ?? book.threads.gear[slot].initial) === gear);
    }
  }
  function saved() {
    options.append(
      el('p', 'Hangers remember clothing and dyes. Your name, features and gear stay yours.'),
    );
    for (let slot = 0; slot < slots; slot++) {
      const style = state.me.styles?.[slot],
        fields = book.threads.fields;
      const description = style
        ? ['coat', 'cut', 'hat']
            .map((k) => fields[k].options[style[k]]?.label)
            .filter(Boolean)
            .join(' · ')
        : 'Empty';
      const { group } = row(`${slot + 1}  /  ${description}`);
      const store = button(style ? 'Replace & wear' : 'Save & wear', () => apply(slot));
      store.dataset.store = slot;
      group.append(store);
      if (style) {
        const recall = button('Wear saved', () => submit({ type: 'recall', slot }), 'solid');
        recall.dataset.recall = slot;
        group.append(recall);
      }
    }
  }
  function select(id) {
    tab = id;
    for (const b of tabs.children) press(b, b.dataset.tab === id);
    options.replaceChildren();
    say(
      id === 'gear'
        ? 'Gear changes immediately, not your look.'
        : id === 'saved'
          ? 'Save & wear applies your preview.'
          : 'Private preview · Wear to apply.',
    );
    if (id === 'features') {
      const label = el('label', 'Traveler name', 'nametag'),
        input = el('input');
      input.id = 'traveler-name';
      input.value = name;
      input.maxLength = 18;
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.oninput = () => {
        name = input.value;
      };
      label.append(input);
      options.append(label);
    }
    if (id === 'gear') gear();
    else if (id === 'saved') saved();
    else {
      for (const [key, f] of Object.entries(book.threads.fields))
        if (f.group === id) choices(key, f);
    }
    options.scrollTop = 0;
  }
  function partners() {
    const { me, invite, others, gesture, activity } = state;
    const section = (p) => {
      const l = inside(book.workshop.lots, state.plots, p);
      return l ? l.id + room(l, p) : null;
    };
    const near = others.filter(
      (o) =>
        distance(me.pos, o.pos) <= 4 &&
        section(me.pos) === section(o.pos) &&
        roomAt(me.pos) === roomAt(o.pos),
    );
    const key = JSON.stringify([
      invite?.ticket,
      gesture?.id,
      !!activity,
      near.map((o) => [
        o.number,
        o.name,
        distance(me.pos, o.pos) < 0.85,
        !!(o.activity || o.gesture || o.moving),
      ]),
    ]);
    if (key === signature) return;
    signature = key;
    const panel = $('partner');
    panel.replaceChildren();
    if (invite) {
      const { ticket, incoming, name } = invite;
      panel.append(el('strong', incoming ? `${name} invited you to dance` : `Waiting for ${name}`));
      if (incoming) {
        const b = button('Accept dance', () => send({ type: 'accept', ticket }), 'solid');
        b.dataset.accept = '';
        panel.append(b);
      }
      panel.append(
        button(incoming ? 'Decline' : 'Withdraw', () => send({ type: 'decline', ticket })),
      );
    } else if (gesture) {
      panel.append(
        el('strong', book.gestures[gesture.id].label),
        button('Stop', () => send({ type: 'stopGesture' })),
      );
    } else if (activity) panel.append(el('strong', 'Finish or stop your current activity first.'));
    else {
      panel.append(el('strong', 'Maypole step  /  Dance together'));
      if (!near.length)
        panel.append(el('small', 'Stand 1–4 m apart in the same room to invite a traveler.'));
      for (const o of near) {
        const tooClose = distance(me.pos, o.pos) < 0.85,
          busy = !!(o.activity || o.gesture || o.moving);
        const b = button(
          tooClose ? `Step away from ${o.name}` : busy ? `${o.name} is busy` : `Invite ${o.name}`,
          () => send({ type: 'invite', number: o.number }),
        );
        b.disabled = tooClose || busy;
        b.dataset.invite = o.number;
        panel.append(b);
      }
    }
  }
  function show(page) {
    if (page === 'studio') {
      $('heading').textContent = 'Wardrobe';
      reset();
      select('outfit');
    } else if (page === 'social') {
      $('heading').textContent = 'Emotes';
      $('social-msg').textContent = 'Walk to stop a gesture.';
      signature = null;
      partners();
      const list = $('motions');
      list.replaceChildren();
      for (const [id, g] of Object.entries(book.gestures)) {
        if (g.paired) continue;
        const b = button(g.label, () => send({ type: 'emote', id }));
        b.dataset.emote = id;
        const reason = lock(book, state.me, g);
        if (reason) {
          b.disabled = true;
          b.append(el('small', reason));
        }
        list.append(b);
      }
    }
  }
  function sync(packet) {
    const previous = state;
    state = packet;
    const invitation = state.invite;
    $('dance').hidden = !invitation?.incoming;
    if (invitation?.incoming)
      $('dance').textContent =
        `${invitation.name} · Dance? ${Math.ceil(invitation.remaining / 1000)}s`;
    if (active('social')) partners();
    if (
      active('studio') &&
      tab === 'gear' &&
      JSON.stringify(previous?.me.gear) !== JSON.stringify(state.me.gear)
    )
      markGear();
  }
  function receipt(m, request) {
    if (!request) return;
    const type = request.type;
    if (['dress', 'equip', 'recall'].includes(type) && active('studio')) {
      if (type === 'equip' || m.type === 'error') say(m.message);
      else dialog.close();
    } else if (
      ['emote', 'invite', 'accept', 'decline', 'stopGesture'].includes(type) &&
      active('social')
    ) {
      if (m.type === 'error') $('social-msg').textContent = m.message;
      else dialog.close();
    }
  }
  return { show, sync, receipt };
}
