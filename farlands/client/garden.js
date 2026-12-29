import { gardenOf, phase, left, complete } from '../core/garden.js';
import { level } from '../core/mastery.js';
import { reachable } from '../world/village.js';
const $ = (id) => document.getElementById(id);
const set = (el, value) => {
  if (el.textContent !== value) el.textContent = value;
};
const text = (id, value) => set($(id), value);
const press = (b, value) => b.setAttribute('aria-pressed', String(value));
const make = (tag, label) => {
  const el = document.createElement(tag);
  if (label) el.textContent = label;
  return el;
};
const time = (ms) => {
  const s = Math.ceil(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
};
// Multiple beds can hold the same crop. Open the one that's ripe first.
export function chooseBed(beds, order, now) {
  const empty = beds.findIndex((b) => !b);
  if (order) {
    let first = -1;
    beds.forEach((b, i) => {
      if (b?.seed === order && (first < 0 || b.due < beds[first].due)) first = i;
    });
    if (first >= 0) return first;
    if (empty >= 0) return empty;
  }
  const ripe = beds.findIndex((b) => b && b.due <= now);
  return ripe >= 0 ? ripe : empty >= 0 ? empty : 0;
}
// Display a countdown from the last room tick. Harvest is never predicted.
export function gardenUI(book, send, open, hearth, market, row, announce) {
  const { seeds, station, album } = book.garden,
    field = book.stations.find((s) => s.id === station),
    keys = Object.keys(seeds);
  const dialog = $('bag'),
    panel = $('garden'),
    lens = $('garden-lens'),
    act = $('garden-act');
  const active = () => dialog.open && !panel.hidden;
  let state,
    selected = 0,
    seed = keys[0],
    neighbors = false,
    pending = false,
    site,
    signature,
    peopleKey,
    feedback = '',
    lastReady;
  const art = (el, k) => {
    el.classList.add('seed-art');
    el.style.setProperty('--crop', `${(seeds[k].art * 100) / 3}%`);
  };
  const choose = (i) => {
    selected = i;
    feedback = '';
    neighbors = false;
    $('garden-scroll').scrollTop = 0;
    paint();
  };
  const bedButtons = [0, 1, 2].map((i) => {
    const b = make('button');
    b.dataset.bed = String(i);
    b.append(make('b', `Bed ${i + 1}`), make('small', 'Empty'));
    b.onclick = lens.children[i].onclick = () => choose(i);
    $('bed-strip').append(b);
    return b;
  });
  const stamps = album.map((k) => {
    const badge = make('span'),
      pic = make('i');
    badge.dataset.stamp = k;
    art(pic, k);
    badge.append(pic, make('b'));
    $('crop-stamps').append(badge);
    return badge;
  });
  const packets = keys.map((k) => {
    const b = make('button'),
      pic = make('i');
    art(pic, k);
    b.dataset.seed = k;
    b.title = book.items[k].name;
    b.append(pic, make('b', book.items[k].name.split(' ').at(-1)), make('small'));
    b.onclick = () => {
      seed = k;
      feedback = '';
      paint();
    };
    $('seed-rack').append(b);
    return b;
  });
  function local() {
    if (!state) return null;
    const pot = row
      .targets(state.me.pos)
      .find((s) => s.kind === 'planter' && (!site || site.kind !== 'planter' || s.id === site.id));
    return reachable(state.me.pos, field) ? field : pot;
  }
  function show(at) {
    if (!state) return;
    site = at;
    site = local();
    neighbors = false;
    feedback = '';
    peopleKey = '';
    const { beds } = gardenOf(state.me),
      order = market.route()?.crop;
    selected = chooseBed(beds, order, state.now);
    seed = order ?? keys[0];
    open('garden');
    text('heading', 'Honeyfield');
    $('garden-scroll').scrollTop = 0;
    paint();
  }
  const busy = () => pending || !!state.activity;
  function submit(action) {
    if (!active() || busy() || !site) return;
    feedback = '';
    send({ type: 'farm', id: site.id, rev: gardenOf(state.me).rev, ...action });
  }
  act.onclick = () => {
    const op = act.dataset.op;
    if (act.disabled || !op) return;
    submit({ op, bed: selected, ...(op === 'sow' ? { seed } : {}) });
  };
  $('garden-share').onclick = () => submit({ op: 'share', open: !state.sharing });
  $('garden-book').onclick = () => show();
  $('pin-field').onclick = () => hearth.go(station);
  $('garden-mine').onclick = () => choose(selected);
  $('garden-visits').onclick = () => {
    neighbors = true;
    feedback = '';
    paint();
  };
  function visitors() {
    const button = $('garden-share');
    press(button, state.sharing);
    button.disabled = busy();
    set(button, state.sharing ? 'Close visits' : 'Allow help on my beds');
    const list = $('helpers'),
      guests = state.gardeners ?? [];
    const tag = JSON.stringify([guests, busy()]);
    if (tag === peopleKey) return;
    peopleKey = tag;
    if (!guests.length) {
      list.replaceChildren(
        make('p', 'No open beds nearby. Meet a friend here and ask them to allow help.'),
      );
      return;
    }
    const rows = guests.map((p) => {
      const card = make('article');
      card.append(make('b', p.name));
      let planted = false;
      p.beds.forEach((b, i) => {
        if (!b) return;
        planted = true;
        const btn = make('button'),
          name = book.items[b.seed].name;
        btn.dataset.help = String(i);
        btn.dataset.host = String(p.number);
        btn.append(
          make('span', `${i + 1} · ${name}`),
          make('b', b.helped ? 'Helped' : b.ready ? 'Ready' : 'Pollinate'),
        );
        btn.disabled = busy() || b.helped || b.ready;
        btn.onclick = () => submit({ op: 'pollinate', bed: i, host: p.number, rev: p.rev });
        card.append(btn);
      });
      if (!planted) card.append(make('p', 'No seeds planted yet.'));
      return card;
    });
    list.replaceChildren(...rows);
  }
  function paint() {
    if (!active() || !state) return;
    const { me, now } = state,
      farm = gardenOf(me),
      rank = level(book.skills.farming, me.xp.farming);
    site = local();
    const live = site === field;
    if (!live) neighbors = false;
    lens.hidden = !live;
    dialog.classList.toggle('at-field', live);
    lens.dataset.bed = String(selected);
    text(
      'farm-eyebrow',
      live
        ? 'South lane · Your garden'
        : site
          ? 'Home planter · Your garden'
          : 'Garden journal · Away',
    );
    text('farm-level', `Farming ${rank.level}`);
    $('farm-progress').max = rank.need;
    $('farm-progress').value = rank.points;
    text('farm-xp', rank.max ? 'Mastered' : `${rank.points} / ${rank.need} XP`);
    $('garden-tabs').hidden = !live;
    press($('garden-mine'), !neighbors);
    press($('garden-visits'), neighbors);
    text(
      'garden-visits',
      `Neighbors${state.gardeners?.length ? ' · ' + state.gardeners.length : state.sharing ? ' · Open' : ''}`,
    );
    $('garden-personal').hidden = neighbors;
    $('neighbor-page').hidden = !neighbors;
    bedButtons.forEach((el, i) => {
      const bed = farm.beds[i],
        ready = !!bed && bed.due <= now;
      press(el, i === selected);
      press(lens.children[i], i === selected);
      el.classList.toggle('ready', ready);
      lens.children[i].classList.toggle('ready', ready);
      const tag = !bed ? 'Empty' : ready ? 'Ready' : time(left(bed, now));
      set(el.lastElementChild, tag);
      el.title = bed ? book.items[bed.seed].name : 'Empty';
    });
    text(
      'garden-note',
      pending
        ? 'Saving…'
        : feedback ||
            (state.activity
              ? 'Finish your activity first.'
              : live
                ? state.sharing
                  ? 'Visits open · Leave to close.'
                  : 'Crops keep growing while you’re away.'
                : site
                  ? 'These are your Honeyfield beds.'
                  : 'Visit Honeyfield or your planter to tend crops.'),
    );
    if (neighbors) {
      visitors();
      return;
    }
    const b = farm.beds[selected],
      k = b?.seed ?? seed,
      spec = seeds[k],
      item = book.items[k];
    const locked = rank.level < spec.level,
      stage = phase(b, now),
      ready = stage === 'Ready';
    const qty = spec.yield + (b?.helped ? 1 : 0),
      full = (me.bag[k] ?? 0) + qty > item.limit;
    text('seed-label', b ? `Bed ${selected + 1} · ${stage}` : 'Seeds · free');
    text(
      'picked-count',
      `${album.filter((id) => farm.picked[id]).length}/${album.length} harvested`,
    );
    stamps.forEach((el, i) => {
      const id = album[i],
        n = String(farm.picked[id] ?? 0);
      el.dataset.count = n;
      el.title = `${book.items[id].name} · ${n} harvests`;
      el.setAttribute('aria-label', el.title);
      set(el.lastElementChild, n);
    });
    $('seed-rack').hidden = !!b;
    packets.forEach((el, i) => {
      const id = keys[i],
        min = seeds[id].level;
      press(el, id === seed);
      el.classList.toggle('locked', rank.level < min);
      set(
        el.lastElementChild,
        rank.level < min ? `Lv. ${min}` : farm.picked[id] ? 'Grown' : time(seeds[id].ms),
      );
    });
    $('crop-art').hidden = !b;
    art($('crop-art'), k);
    text('crop-name', item.name);
    const round =
      spec.rounds > 1
        ? ` · ${b ? `Pick ${b.round}/${spec.rounds}` : `${spec.rounds} harvests`}`
        : '';
    text(
      'crop-facts',
      `${qty} per pick · +${spec.xp} XP${round}${b?.helped ? ' · Bee bonus' : ''}`,
    );
    const bar = $('grow-progress');
    bar.hidden = !b;
    if (b) {
      bar.value = Math.max(0, Math.min(1, (now - b.start) / (b.due - b.start)));
    }
    const price = book.market.orders[k]?.price,
      recipe = Object.values(book.recipes).find((r) => r.needs[k]);
    text(
      'crop-use',
      b && !ready
        ? `${time(left(b, now))} left · ${b.watered ? 'Watered' : 'Water once to halve the wait.'}`
        : [
            price ? `Sell: ${price} copper` : null,
            recipe ? `Cook: ${book.items[recipe.output].name}` : null,
          ]
            .filter(Boolean)
            .join(' · '),
    );
    text(
      'harvest-stamp',
      complete(book, me)
        ? 'Collection complete · Harvest basket earned'
        : rank.level >= 2
          ? 'Grow all four for a Harvest basket.'
          : 'Reach Farming 2 for a Bloom bonnet.',
    );
    const op = !b ? 'sow' : ready ? 'harvest' : b.watered ? 'wait' : 'water';
    act.dataset.op = op;
    act.hidden = !site;
    $('pin-field').hidden = !!site;
    act.disabled = busy() || (!b && locked) || op === 'wait' || (ready && full);
    set(
      act,
      op === 'sow'
        ? locked
          ? `Requires Farming ${spec.level}`
          : `Plant ${item.name}`
        : op === 'water'
          ? 'Water · halve time'
          : op === 'wait'
            ? `Growing · ${time(left(b, now))}`
            : full
              ? 'Stack full · bank some'
              : `Harvest × ${qty}`,
    );
  }
  function sync(packet) {
    state = packet;
    const { me, now } = state,
      { beds, rev } = gardenOf(me);
    const ready = beds.filter((b) => b && b.due <= now).length;
    text(
      'garden-count',
      ready ? `${ready} ready · J` : `${beds.filter(Boolean).length}/3 planted · J`,
    );
    if (ready > lastReady && !dialog.open) announce(`Honeyfield · ${ready} ready to pick`);
    lastReady = ready;
    if (!active()) return;
    const sig = JSON.stringify([
      rev,
      local()?.id,
      me.bag,
      !!state.activity,
      state.sharing,
      state.gardeners,
      beds.map((b) => b && [phase(b, now), Math.ceil(left(b, now) / 1000)]),
    ]);
    if (sig !== signature) {
      signature = sig;
      paint();
    }
  }
  return {
    show,
    sync,
    waiting(cmd) {
      pending = !!cmd;
      if (active()) paint();
    },
    receipt(packet) {
      feedback = packet.message;
      if (active()) paint();
      else announce(feedback);
    },
  };
}
