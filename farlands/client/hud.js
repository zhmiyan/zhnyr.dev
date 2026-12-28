import { distance, progress, crowned } from '../core/harvest.js';
const $ = (id) => document.getElementById(id);
function node(tag, text, css) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (css) el.className = css;
  return el;
}
function fruit(item, known) {
  const f = node('span', undefined, `fruit ${item.shape}${known ? '' : ' unknown'}`);
  f.style.setProperty('--tone', item.color);
  f.title = item.name;
  return f;
}
function track(color) {
  const bar = node('div', undefined, 'track'),
    fill = node('i');
  bar.append(fill);
  if (color) fill.style.background = color;
  return { bar, set: (f) => (fill.style.width = `${Math.max(0, Math.min(100, f * 100))}%`) };
}

export function interfaceFor(book, send, sites) {
  const skillRows = {},
    stats = {},
    markers = new Map(),
    dialog = $('bag');
  let selected = null,
    previous = '',
    toastTimer = 0,
    clear = () => {},
    snapshot;
  $('location').textContent = book.region.name;
  for (const [id, s] of Object.entries(book.skills)) {
    const line = node('b'),
      label = node('span'),
      xp = track();
    line.innerHTML = '<svg><use href="#leaf"/></svg>';
    line.append(s.label, label);
    $('skill').append(line, xp.bar);
    skillRows[id] = { label, xp };
  }
  for (const [id, s] of Object.entries(book.stats)) {
    const line = node('div', undefined, 'vital'),
      number = node('b'),
      meter = track(s.color);
    line.append(s.label, meter.bar, number);
    $('bars').append(line);
    stats[id] = { number, meter };
  }
  function announce(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').hidden = false;
    $('bagmsg').textContent = message;
    toastTimer = setTimeout(() => {
      $('toast').hidden = true;
      $('bagmsg').textContent = '';
    }, 2900);
  }
  let pending = null,
    reachStart = -Infinity;
  function waiting(command) {
    pending = command;
    if (command?.type === 'pick') reachStart = performance.now();
    for (const button of document.querySelectorAll('[data-eat]')) {
      const active = command?.type === 'eat' && command.id === button.dataset.eat;
      button.disabled = !!command;
      button.setAttribute('aria-busy', String(active));
      button.textContent = active ? 'Eating…' : 'Eat';
    }
    $('pick').disabled = !!command;
    $('pick').setAttribute('aria-busy', String(command?.type === 'pick'));
    if (command?.type === 'pick') $('pick').lastElementChild.textContent = 'Picking…';
    if (!command) lastTarget = undefined;
  }
  function event(m) {
    if (m.type === 'error') announce(m.message);
    else if (m.ate) announce(`Ate a ${book.items[m.ate].name}`);
    else if (m.prize) announce(`Collection complete! ${book.collection.prize} equipped.`);
    else announce(`+1 ${book.items[m.item].name}  ·  +${m.xp} ${book.skills[m.skill].label} XP`);
  }
  function renderBag(me) {
    const earned = crowned(book, me);
    const goal = book.collection.goal;
    const count = goal.filter((id) => me.found.includes(id)).length;
    $('player').textContent = `${me.name}  /  ${book.region.zone} zone`;
    $('task').textContent = earned ? 'Wreath earned' : book.collection.name;
    $('targets').replaceChildren(
      ...goal.map((id) => fruit(book.items[id], me.found.includes(id))),
      `${count} / ${goal.length}`,
    );
    const total = Object.values(me.bag).reduce((n, q) => n + q, 0);
    $('count').hidden = !total;
    $('count').textContent = total;
    const lines = [];
    for (const [id, item] of Object.entries(book.items)) {
      if (!goal.includes(id) && !me.found.includes(id)) continue;
      const line = node('div', undefined, 'fruit-line'),
        info = node('div');
      const amount = me.bag[id] || 0;
      info.append(
        node('strong', `${item.name} × ${amount}`),
        node(
          'small',
          item.effects.map((e) => `+${e.amount} ${book.stats[e.stat].label}`).join(' · '),
        ),
      );
      line.append(fruit(item, me.found.includes(id)), info);
      if (amount) {
        const button = node('button', 'Eat');
        button.dataset.eat = id;
        button.setAttribute('aria-label', `Eat ${item.name}`);
        button.onclick = () => send({ type: 'eat', id });
        line.append(button);
      }
      lines.push(line);
    }
    $('contents').replaceChildren(...lines);
    $('reward').textContent = earned
      ? `${book.collection.prize} equipped. The trail is yours to explore.`
      : `Find every fruit to wear the ${book.collection.prize.toLowerCase()}. Eating one still counts.`;
    document.body.dataset.crown = earned ? 'yes' : 'no';
  }
  let goal;
  const item = (s) => book.plants[s.kind].item;
  // Predict reach, never ownership. Check on input and snapshots even when renders are throttled.
  let lastTarget;
  function interaction({ me, delays }, pos) {
    const d = (s) => distance(pos, s);
    const ripe = sites.filter((s) => !delays[s.id] && d(s) < 46).sort((a, b) => d(a) - d(b));
    const next = book.collection.goal
      .filter((id) => !me.found.includes(id))
      .map((id) => ripe.find((s) => item(s) === id))
      .find(Boolean);
    selected = ripe.find((s) => d(s) <= book.region.reach);
    goal = selected || next || ripe[0];
    if (pending?.type === 'pick') return;
    if (lastTarget === selected?.id && selected) return;
    lastTarget = selected?.id;
    $('pick').hidden = !selected;
    if (selected)
      $('pick').lastElementChild.textContent = `Pick ${book.items[item(selected)].name}`;
  }
  function refresh(state, pos) {
    interaction(state, pos);
    snapshot = state;
    const { me, others } = state;
    const sig = JSON.stringify([me.name, me.bag, me.found]);
    if (previous !== sig) {
      previous = sig;
      renderBag(me);
      if (pending) waiting(pending);
    }
    $('people').textContent = others.length ? `${others.length} nearby` : 'Online';
    for (const [id, s] of Object.entries(book.stats)) {
      stats[id].number.textContent = Math.ceil(me.stats[id]);
      stats[id].meter.set(me.stats[id] / s.max);
    }
    for (const [id, s] of Object.entries(book.skills)) {
      const { level, points, need, max } = progress(s, me.xp[id]);
      const row = skillRows[id];
      row.label.textContent = `Lv. ${level}`;
      row.xp.set(max ? 1 : points / need);
      row.xp.bar.title = max ? 'Mastered' : `${points} / ${need} XP`;
    }
  }
  function pick() {
    if (selected && snapshot) send({ type: 'pick', id: selected.id });
  }
  function toggle(page) {
    if (dialog.open) {
      dialog.close();
      return;
    }
    clear();
    $('items').hidden = page !== 'items';
    $('guide').hidden = page !== 'guide';
    $('heading').textContent = page === 'items' ? 'Satchel' : 'Field guide';
    $('bagmsg').textContent = '';
    dialog.showModal();
  }
  for (const id of ['quest', 'satchel']) $(id).onclick = () => toggle('items');
  $('help').onclick = () => toggle('guide');
  $('close').onclick = () => dialog.close();
  $('pick').onpointerdown = (e) => {
    if (e.pointerType === 'touch') {
      e.preventDefault();
      pick();
    }
  };
  $('pick').onclick = (e) => {
    if (e.pointerType !== 'touch') pick();
  };
  function draw({ project, first }, yaw, { me, others }) {
    $('aim').hidden = !first;
    const d = (s) => distance(me.pos, s);
    const ahead = new Set();
    function marker(id, text, p, tag = '') {
      if (!p) return;
      if (!markers.has(id)) {
        const el = node('div', text, `marker ${tag}`);
        $('labels').append(el);
        markers.set(id, el);
      }
      const el = markers.get(id);
      el.textContent = text;
      el.style.left = `${p.left}%`;
      el.style.top = `${p.top}%`;
      ahead.add(id);
    }
    let hint = '';
    if (goal) {
      const label = book.items[item(goal)].name;
      const pos = project(goal, 1.72);
      if (!selected) {
        const bearing = Math.atan2(me.pos.x - goal.x, me.pos.z - goal.z) - yaw;
        const dir = Math.atan2(Math.sin(bearing), Math.cos(bearing));
        const arrow = Math.abs(dir) > 2.55 ? '↓' : Math.abs(dir) < 0.37 ? '↑' : dir > 0 ? '←' : '→';
        hint = `${arrow}  ${label} · ${Math.ceil(d(goal))} m`;
      }
      if (d(goal) < 22 && pos && pos.top < 76) marker('plant', label, pos);
    }
    if (Math.hypot(me.pos.x, me.pos.z) > book.region.radius - 1)
      hint = 'Edge of the vale · Turn back';
    $('hint').textContent = hint;
    for (const peer of others)
      if (distance(peer.pos, me.pos) > 0.48)
        marker(peer.number, peer.name, project(peer.pos, 2.22), 'peer');
    for (const [id, el] of markers)
      if (!ahead.has(id)) {
        el.remove();
        markers.delete(id);
      }
  }
  return {
    draw,
    announce,
    event,
    refresh,
    pick,
    toggle,
    target(pos) {
      if (snapshot) interaction(snapshot, pos);
      return selected;
    },
    waiting,
    reach(now) {
      const t = (now - reachStart) / 380;
      return t >= 0 && t < 1 ? Math.sin(t * Math.PI) : 0;
    },
    setClear(fn) {
      clear = fn;
    },
  };
}
