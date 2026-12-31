import { inside, room as section } from '../world/cottage.js';
import { distance, progress, crowned } from '../core/harvest.js';
import { studio } from './studio.js';
import { wreath } from '../core/threads.js';
import { workshops } from './workshop.js';
import { atlas } from './atlas.js';
import { chart, notebook } from './chart.js';
import { guide, length } from './course.js';
import { labelFor } from './landmarks.js';
import { quarryUI, jewel } from './quarry.js';
import { byItem } from '../core/quarry.js';
import { radiusAt } from '../world/starfall.js';
import { gardenUI } from './garden.js';
import { fishingUI } from './fishing.js';
import { shore } from '../world/pond.js';
import { marketUI } from './market.js';
import { hearthUI } from './hearth.js';
import { reachable, roomAt, approach } from '../world/village.js';
const $ = (id) => document.getElementById(id);
function node(tag, text, css) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (css) el.className = css;
  return el;
}
function fruit(item, known, seed) {
  const f = node('span', undefined, `fruit ${item.shape}${known ? '' : ' unknown'}`);
  if (item.shape === 'mineral') jewel(f, item);
  if (seed) {
    f.classList.add('seed-art');
    f.style.setProperty('--crop', `${(seed.art * 100) / 3}%`);
  }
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

export function interfaceFor(book, send, world, preview, sketch) {
  const sites = world.sites,
    index = chart(book, world),
    notes = notebook(index, book.region.radius),
    plan = guide(world, book);
  const tracked = () => market.route()?.target ?? notes.current();
  let path = [];
  const style = studio(book, send, preview);
  const skillRows = {},
    stats = {},
    markers = new Map(),
    dialog = $('bag');
  const hearth = hearthUI(book, send, open, announce, () => market.clear(), notes);
  const row = workshops(book, send, open, hearth, sketch, announce);
  const market = marketUI(book, send, open, hearth, announce, sites, fruit);
  const fishing = fishingUI(book, send, open, hearth, market);
  const quarry = quarryUI(book, send, open, hearth, market, announce);
  const garden = gardenUI(book, send, open, hearth, market, row, announce);
  const map = atlas(book, world, index, notes, hearth, market, open, () => row.directory());
  let nearby = [],
    preferred;
  let selected = null,
    previous = '',
    toastTimer = 0,
    clear = () => {},
    snapshot;
  $('location').textContent = book.region.name;
  for (const [id, s] of Object.entries(book.skills)) {
    if (['construction', 'fishing', 'farming', 'mining', 'refining'].includes(id)) continue;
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
    line.dataset.stat = id;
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
    $('wear').disabled = !!command;
    $('wear').textContent = command?.type === 'dress' ? 'Saving…' : command ? 'Waiting…' : 'Wear';
    fishing.waiting(command);
    garden.waiting(command);
    quarry.waiting(command);
    row.busy(command);
    market.waiting(command);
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
  function event(m, request) {
    style.receipt(m, request);
    if (request?.type === 'quarry') return quarry.receipt(m);
    if (request?.type === 'farm') return garden.receipt(m);
    if (request?.type === 'build') return row.receipt(m);
    if (request?.type === 'trade') return market.receipt(m, request);
    if (request?.type === 'accept' && m.type === 'notice') {
      clearTimeout(toastTimer);
      $('toast').hidden = true;
      return;
    }
    if (request?.type === 'pick' && m.type === 'notice' && notes.current()?.id === request.id)
      hearth.clearPin();
    if (m.type === 'started' || m.type === 'cancelled') return;
    if (m.type === 'dialogue') {
      hearth.talk(m);
      return;
    }
    if (m.message) {
      announce(m.message);
      return;
    }
    if (m.ate) announce(`Ate a ${book.items[m.ate].name}`);
    else if (m.prize) announce(`Collection complete! ${book.collection.prize} earned.`);
    else announce(`+1 ${book.items[m.item].name}  ·  +${m.xp} ${book.skills[m.skill].label} XP`);
  }
  let filter = 'all';
  function filterBag() {
    for (const b of $('stack-sort').children)
      b.setAttribute('aria-pressed', String(b.dataset.sort === filter));
    let shown = 0;
    for (const row of $('contents').children) {
      row.hidden = filter !== 'all' && (row.dataset.group !== filter || row.dataset.amount === '0');
      if (!row.hidden) shown++;
    }
    $('no-stack').hidden = !!shown;
    $('no-stack').textContent =
      {
        food: 'No food packed. Pick a fruit or cook a meal.',
        fish: 'No fresh catch. Cast at Stillwater.',
        stone: 'No stones yet. Visit Starfall Quarry.',
      }[filter] ?? '';
    $('reward').hidden = filter !== 'all';
  }
  for (const b of $('stack-sort').children)
    b.onclick = () => {
      filter = b.dataset.sort;
      filterBag();
    };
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
      const mineral = byItem(book, id);
      line.dataset.stack = id;
      line.dataset.amount = String(amount);
      line.dataset.group = mineral ? 'stone' : item.raw ? 'fish' : 'food';
      info.append(
        node('strong', `${item.name} × ${amount}`),
        node(
          'small',
          mineral
            ? id === mineral[1].rough
              ? 'Ore · Cut at Facet House'
              : 'Gem · Set into wings or deliver'
            : item.raw
              ? 'Fresh catch · cook or deliver'
              : item.effects.map((e) => `+${e.amount} ${book.stats[e.stat].label}`).join(' · '),
        ),
      );
      line.append(fruit(item, me.found.includes(id), book.garden.seeds[id]), info);
      if (amount && !item.raw) {
        const button = node('button', 'Eat');
        button.dataset.eat = id;
        button.setAttribute('aria-label', `Eat ${item.name}`);
        button.onclick = () => send({ type: 'eat', id });
        line.append(button);
      }
      lines.push(line);
    }
    lines.sort((a, b) => Number(b.dataset.amount > 0) - Number(a.dataset.amount > 0));
    $('contents').replaceChildren(...lines);
    filterBag();
    $('reward').textContent = earned
      ? `${book.collection.prize} ${wreath(book, me) ? 'equipped' : 'hidden'}. Change it in Wardrobe.`
      : `Find every fruit to wear the ${book.collection.prize.toLowerCase()}. Eating one still counts.`;
    document.body.dataset.crown = earned ? 'yes' : 'no';
  }
  let goal;
  const item = (s) => book.plants[s.kind].item;
  // Predict reach, never ownership. Check on input and snapshots even when renders are throttled.
  let lastTarget;
  function interaction({ me, delays, activity, plots }, pos) {
    const cottage = inside(book.workshop.lots, plots, pos);
    const d = (s) => distance(pos, s),
      room = roomAt(pos);
    const ripe =
      room || cottage
        ? []
        : sites.filter((s) => !delays[s.id] && d(s) < 46).sort((a, b) => d(a) - d(b));
    const next = book.collection.goal
      .filter((id) => !me.found.includes(id))
      .map((id) => ripe.find((s) => item(s) === id))
      .find(Boolean);
    nearby = [
      ...ripe.filter((s) => d(s) <= book.region.reach),
      ...book.stations.filter((s) => reachable(pos, s)),
      ...row.targets(pos),
    ].sort((a, b) => d(a) - d(b));
    const pin = tracked();
    const priority = pin && nearby.includes(pin) ? pin : null;
    if (!nearby.includes(preferred)) preferred = null;
    selected =
      preferred || priority || (cottage && nearby.find((s) => s.lot === cottage.id)) || nearby[0];
    const natural = room
      ? book.stations.filter((s) => roomAt(s) === room).sort((a, b) => d(a) - d(b))[0]
      : next || book.stations.find((s) => s.kind === 'fire') || ripe[0];
    goal = pin || selected || natural;
    $('switch').hidden = !!activity || nearby.length < 2;
    if (pending) return;
    if (activity?.action === 'fish') {
      lastTarget = undefined;
      fishing.prompt(activity);
      return;
    }
    const id = activity ? 'cancel' : selected?.id;
    if (lastTarget === id && id) return;
    lastTarget = id;
    // Walking can end a waiting cast without any receipt to reset the shared button.
    $('pick').disabled = false;
    $('pick').dataset.target = id || '';
    $('pick').dataset.kind = selected?.kind ?? '';
    $('pick').hidden = !id;
    if (activity) $('pick').lastElementChild.textContent = 'Stop';
    else if (selected) {
      const action = selected.actions?.[0];
      $('pick').lastElementChild.textContent = action
        ? {
            quarry: selected.kind === 'vein' ? `Mine · ${selected.name}` : 'Cut gems · Facet House',
            farm: `Tend · ${selected.name}`,
            fish: `Fish · ${selected.name}`,
            workshop: `Build · ${selected.name}`,
            rest: 'Sit on bench',
            cook: selected.name,
            talk: `Talk to ${selected.name}`,
            drink: 'Drink water',
            sleep: `Sleep · ${selected.name}`,
          }[action] || selected.name
        : `Pick ${book.items[item(selected)].name}`;
    }
  }
  $('switch').onclick = () => {
    if (nearby.length > 1) {
      preferred = nearby[(nearby.indexOf(selected) + 1) % nearby.length];
      lastTarget = null;
      interaction(snapshot, snapshot.me.pos);
    }
  };
  function refresh(state, pos) {
    hearth.sync(state);
    style.sync(state);
    market.sync(state);
    fishing.sync(state);
    map.update(state);
    row.sync(state);
    garden.sync(state);
    quarry.sync(state);
    interaction(state, pos);
    snapshot = state;
    const { me, others } = state;
    const sig = JSON.stringify([me.name, me.bag, me.found, me.look?.wreath]);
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
      if (['construction', 'fishing', 'farming', 'mining', 'refining'].includes(id)) continue;
      const { level, points, need, max } = progress(s, me.xp[id]);
      const row = skillRows[id];
      row.label.textContent = `Lv. ${level}`;
      row.xp.set(max ? 1 : points / need);
      row.xp.bar.title = max ? 'Mastered' : `${points} / ${need} XP`;
    }
  }
  function pick() {
    if (pending || !snapshot) return;
    if (snapshot.activity?.action === 'fish') return fishing.reel(snapshot.activity);
    if (snapshot.activity) {
      send({ type: 'cancel' });
      return;
    }
    if (selected?.actions) {
      clear();
      if (selected.actions.includes('quarry')) {
        quarry.show();
        return;
      }
      if (selected.actions.includes('farm')) {
        garden.show(selected);
        return;
      }
      if (selected.kind === 'pier') {
        fishing.show(selected);
        return;
      }
      if (selected.kind === 'plot') {
        market.clear();
        row.show(selected);
        return;
      }
      if (selected.kind === 'market') {
        hearth.clearPin();
        market.show();
        return;
      }
      hearth.interact(selected, market.route()?.recipe);
      return;
    }
    if (selected && snapshot) send({ type: 'pick', id: selected.id });
  }
  function open(page) {
    clear();
    if (page === 'items') {
      filter = 'all';
      filterBag();
      $('items').scrollTop = 0;
    }
    dialog.classList.toggle('delving', page === 'quarry');
    dialog.classList.toggle('growing', page === 'garden');
    dialog.classList.toggle('mapping', page === 'atlas');
    dialog.classList.toggle('fishing', page === 'creel');
    dialog.classList.toggle('studio', page === 'studio');
    dialog.classList.toggle('market', page === 'exchange');
    dialog.classList.toggle('builder', page === 'shop-plan');
    for (const id of [
      'items',
      'guide',
      'panel',
      'studio',
      'social',
      'exchange',
      'shop-plan',
      'garden',
      'quarry',
      'creel',
      'atlas',
    ])
      $(id).hidden = page !== id;
    $('heading').textContent = page === 'items' ? 'Satchel' : 'Field guide';
    $('player').textContent = `${snapshot.me.name} / ${book.region.zone} zone`;
    $('bagmsg').textContent = '';
    style.show(page);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function toggle(page) {
    if (dialog.open) {
      dialog.close();
      return;
    }
    if (page === 'quarry') quarry.show();
    else if (page === 'garden') garden.show();
    else if (page === 'creel') fishing.show();
    else if (page === 'street') row.directory();
    else if (page === 'places') map.show();
    else open(page);
  }
  $('wardrobe').onclick = () => toggle('studio');
  $('gestures').onclick = $('dance').onclick = () => toggle('social');
  $('places').onclick = () => toggle('places');
  $('satchel').onclick = () => toggle('items');
  $('quest').onclick = () => (market.tracked() ? market.show() : toggle('items'));
  $('help').onclick = () => toggle('guide');
  $('close').onclick = () => dialog.close();
  // Touch opens a station on press, even while steering. Suppress the later
  // compatibility click: after the modal opens it can land on a purchase or Cook.
  $('pick').addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  $('pick').onpointerdown = (e) => {
    if (e.pointerType === 'touch') {
      e.preventDefault();
      pick();
    }
  };
  $('pick').onclick = (e) => {
    if (e.pointerType !== 'touch') pick();
  };
  function draw({ project, first, sky }, yaw, visible) {
    const { me, others, activity, gesture } = visible;
    const pin = tracked();
    map.draw(visible, yaw, path, pin, sky);
    const dancing = gesture?.id === 'duet';
    document.body.classList.toggle('dancing', dancing);
    hearth.draw(sky);
    const home = inside(book.workshop.lots, snapshot.plots, me.pos);
    const location = home
      ? `${home.name} · ${section(home, me.pos) === 'front' ? 'Front room' : 'Bedroom'}`
      : roomAt(me.pos)?.name ||
        (radiusAt(me.pos.x, me.pos.z) < 1.3
          ? 'Starfall Quarry'
          : shore(me.pos.x, me.pos.z) < 2
            ? 'Stillwater'
            : book.region.name);
    if ($('location').textContent !== location) $('location').textContent = location;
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
    if (goal && !activity && !dancing) {
      const dest = pin ? (path[1] ?? goal) : approach(me.pos, goal);
      const label = labelFor(book, goal);
      const pos = project(
        dest,
        goal.kind === 'lapidary'
          ? 4.25
          : goal.kind === 'vein'
            ? 3.45
            : goal.kind === 'plot' && snapshot.plots[goal.id].cottage
              ? 4.7
              : goal.kind === 'market'
                ? 3.55
                : goal.kind === 'keeper'
                  ? 2.25
                  : goal.kind === 'well'
                    ? 2.87
                    : 1.72,
      );
      if (!selected || ((hearth.pinned() || market.tracked()) && goal !== selected)) {
        const bearing = Math.atan2(me.pos.x - dest.x, me.pos.z - dest.z) - yaw;
        const dir = Math.atan2(Math.sin(bearing), Math.cos(bearing));
        const arrow = Math.abs(dir) > 2.55 ? '↓' : Math.abs(dir) < 0.37 ? '↑' : dir > 0 ? '←' : '→';
        hint =
          pin && !path.length
            ? `No route · ${label}`
            : pin && path.length === 1
              ? `Arrived · ${label}`
              : `${arrow} ${label} · ${Math.ceil(pin ? length(path) : d(goal))} m`;
      }
      // The gold interaction prompt already identifies a close seam. Avoid cutting
      // off its duplicate marker above the ridge or covering the Online badge.
      const mineral = goal.kind === 'vein' || goal.kind === 'lapidary';
      const clearLabel =
        !mineral || (selected !== goal && pos && pos.top > 16 && pos.left > 16 && pos.left < 84);
      if (clearLabel && !(home && goal.id === home.id) && d(dest) < 26 && pos && pos.top < 76)
        marker(
          'plant',
          pin
            ? path.length > 2
              ? '◆  ' + label
              : label
            : dest === goal
              ? label
              : `Door · ${label}`,
          pos,
        );
    }
    if (Math.hypot(me.pos.x, me.pos.z) > book.region.radius - 1)
      hint = 'Edge of the vale · Turn back';
    const hintBox = $('hint');
    hintBox.classList.toggle('navigating', !!pin && !!hint);
    if (hintBox.textContent !== hint) hintBox.textContent = hint;
    for (const peer of others)
      if (distance(peer.pos, me.pos) > 0.48)
        marker(
          peer.number,
          peer.gesture ? `${peer.name} · ${book.gestures[peer.gesture.id].label}` : peer.name,
          project(peer.pos, 2.36),
          'peer',
        );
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
    readMap(state, yaw, sky) {
      map.draw(state, yaw, path, tracked(), sky);
    },
    route(state) {
      path = plan(state.me.pos, tracked(), state.plots);
      return state.activity || state.gesture?.id === 'duet' ? [] : path;
    },
    target(pos) {
      if (snapshot) interaction(snapshot, pos);
      return snapshot?.activity || snapshot?.gesture?.id === 'duet' ? null : selected;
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
