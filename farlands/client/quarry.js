import { record, trace, permission, rotate } from '../core/quarry.js';
import { level } from '../core/mastery.js';
import { reachable } from '../world/village.js';
const $ = (id) => document.getElementById(id);
const el = (tag, label) => {
  const a = document.createElement(tag);
  if (label != null) a.textContent = label;
  return a;
};
function label(id, value) {
  if ($(id).textContent !== value) $(id).textContent = value;
}
export function jewel(icon, item) {
  icon.classList.add('jewel');
  icon.style.setProperty('--jx', `${(item.art % 3) * 50}%`);
  icon.style.setProperty('--jy', item.art < 3 ? '0%' : '100%');
}
// Four-bit compass ports. Keep real buttons mounted as another miner turns the grid.
function channel() {
  const b = el('button');
  b.type = 'button';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 3; i++) svg.append(document.createElementNS(svg.namespaceURI, 'path'));
  b.append(svg);
  return b;
}
function orient(b, mask) {
  if (b.dataset.ports === String(mask)) return;
  const ports = [1, 2, 4, 8].flatMap((p, i) => (mask & p ? [i] : [])),
    ends = ['32 0', '64 32', '32 64', '0 32'];
  if (mask)
    for (const p of b.firstChild.children)
      p.setAttribute('d', `M${ends[ports[0]]} Q32 32 ${ends[ports[1]]}`);
  b.dataset.ports = String(mask);
  b.title = ports.map((i) => ['top', 'right', 'bottom', 'left'][i]).join(' to ');
}
export function quarryUI(book, send, open, hearth, market, announce) {
  const {
      items,
      quarry: { seams, setting, wheel },
    } = book,
    ids = Object.keys(seams),
    starter = ids.find((k) => seams[k].level === 1 && seams[k].tier === 1);
  const stone = (id) => book.stations.find((s) => s.id === id),
    desk = stone(wheel);
  const panel = $('quarry'),
    board = $('prism-board'),
    picture = $('ore-picture'),
    act = $('quarry-act');
  const active = () => $('bag').open && !panel.hidden,
    atWheel = () => reachable(state.me.pos, desk);
  let state,
    choice = ids[0],
    pending = false,
    feedback = '',
    signature = '',
    pictureKey = '',
    hint = false;
  function pin(id) {
    if (market.route()?.target.id === id) {
      $('bag').close();
      return;
    }
    hearth.go(id);
  }
  function select(k) {
    choice = k;
    feedback = '';
    hint = false;
    paint();
  }
  const tabs = [...ids, 'setting'].map((id) => {
    const b = el('button'),
      art = el('i'),
      info = el('span');
    if (id === 'setting') {
      b.id = 'setting-tab';
      art.textContent = '✧';
      info.append(el('b', 'Starfall wings'), el('small'));
    } else {
      b.dataset.seam = id;
      jewel(art, items[seams[id].gem]);
      info.append(el('b', stone(id).name.split(' ')[0]), el('small'));
    }
    b.append(art, info);
    b.onclick = () => select(id);
    $('ore-choices').append(b);
    return b;
  });
  const channels = Array.from({ length: 16 }, (_, i) => {
    const b = channel();
    board.append(b);
    b.onclick = () => {
      if (b.getAttribute('aria-disabled') === 'true' || pending || !active()) return;
      const q = state.quarry;
      if (!q || q.id !== choice || q.until) return;
      feedback = '';
      hint = false;
      send({ type: 'quarry', op: 'turn', id: q.id, round: q.round, rev: q.rev, tile: i });
    };
    return b;
  });
  function show() {
    if (!state) return;
    const q = state.quarry,
      order = market.route()?.seam;
    const ready = ids.find((k) => state.me.bag[seams[k].rough] >= seams[k].cost);
    const full = setting.every((k) => state.me.bag[k] > 0) && !record(state.me).wings;
    choice = q?.id ?? (atWheel() ? (full ? 'setting' : (order ?? ready)) : order) ?? ids[0];
    feedback = '';
    hint = false;
    signature = '';
    open('quarry');
    label('heading', 'Starfall Quarry');
    paint();
    const picked = tabs.find((b) => b.getAttribute('aria-pressed') === 'true');
    const rail = $('ore-choices');
    rail.scrollTop = Math.max(0, picked.offsetTop + picked.offsetHeight - rail.clientHeight);
    rail.scrollLeft = Math.max(0, picked.offsetLeft + picked.offsetWidth - rail.clientWidth);
  }
  $('quarry-book').onclick = () => show();
  $('wheel-route').onclick = () => pin(wheel);
  function mastery(id, key, me) {
    const lv = level(book.skills[key], me.xp[key]);
    label(id + '-level', `${book.skills[key].label} ${lv.level}`);
    label(id + '-xp', lv.max ? 'Max' : `${lv.points}/${lv.need}`);
    const bar = $(id + '-bar');
    bar.max = lv.need;
    bar.value = lv.max ? lv.need : lv.points;
    return lv.level;
  }
  function drawBoard(q, ore, lock) {
    const { lit, next, size } = trace(q);
    const done = !!q.until;
    board.dataset.solved = String(done);
    board.setAttribute('aria-busy', String(pending));
    $('light-source').style.top = `${12.5 + Math.floor(q.start / 4) * 25}%`;
    $('light-goal').style.top = `${12.5 + Math.floor(q.end / 4) * 25}%`;
    jewel($('light-goal'), items[ore.gem]);
    channels.forEach((b, i) => {
      const m = q.cells[i],
        on = lit.includes(i);
      b.classList.toggle('rock', !m);
      b.classList.toggle('lit', on);
      b.classList.toggle('focus-turn', i === next && hint);
      b.setAttribute(
        'aria-disabled',
        String(!m || on || !!lock || done || pending || !!state.activity),
      );
      b.tabIndex = m && !on ? 0 : -1;
      if (m) {
        b.dataset.prism = i;
        orient(b, m);
        b.setAttribute(
          'aria-label',
          `Row ${Math.floor(i / 4) + 1} column ${(i % 4) + 1}: ${b.title}. ${on ? 'Lit' : 'Rotate clockwise'}`,
        );
        b.removeAttribute('aria-hidden');
      } else {
        delete b.dataset.prism;
        b.removeAttribute('aria-label');
        b.setAttribute('aria-hidden', 'true');
        orient(b, 0);
      }
    });
    const count = q.team.length,
      paid = q.team.includes(state.number);
    if (done && paid && !feedback)
      label(
        'ore-message',
        `In your satchel: ${state.me.bag[ore.rough] ?? 0} × ${items[ore.rough].name}`,
      );
    label(
      'ore-context',
      done
        ? 'Seam opened'
        : `Live seam · ${lit.length}/${size} lit${count ? ` · ${count} contributing` : ''}`,
    );
    label(
      'ore-headline',
      done
        ? paid
          ? count > 1
            ? 'Team harvest'
            : 'Ore collected'
          : 'Seam resting'
        : lock || 'Connect the lamp to the gem',
    );
    const seconds = Math.ceil(Math.max(0, q.until - state.now) / 1000);
    label(
      'ore-caption',
      done
        ? `Fresh channels in ${seconds}s · Cut ${ore.cost} ore at Facet House.`
        : lock
          ? 'Start at a lower level seam or make room in your satchel.'
          : 'Turn the carved tiles clockwise. Gold stays lit. Follow the channel from left to right.',
    );
    if (done) {
      button('Pin Facet House', () => pin(wheel));
      return;
    }
    if (lock) {
      if (mining < ore.level) button('Find a starter seam', () => select(starter));
      else button('Pin Facet House', () => pin(wheel));
      return;
    }
    button(hint ? 'Hide hint' : 'Show a hint', () => {
      hint = !hint;
      feedback = '';
      paint();
    });
    if (hint) {
      let m = q.cells[next],
        n = 0;
      do {
        m = rotate(m);
        n++;
      } while (
        n < 3 &&
        trace({ ...q, cells: q.cells.map((x, i) => (i === next ? m : x)) }).next === next
      );
      label('ore-message', `Turn the outlined tile ${n === 1 ? 'once' : n + ' times'}.`);
    }
  }
  function button(name, fn, disabled = false) {
    label('quarry-act', name);
    act.disabled = disabled || pending || !!state.activity;
    act.onclick = fn;
  }
  function display(keys, bag, settingMode) {
    const key = JSON.stringify([keys, keys.map((k) => bag[k] ?? 0), settingMode]);
    if (pictureKey === key) return;
    pictureKey = key;
    picture.replaceChildren();
    for (const [i, k] of keys.entries()) {
      if (i && !settingMode) picture.append(el('b', '→'));
      const token = el('span'),
        art = el('i');
      jewel(art, items[k]);
      token.classList.toggle('missing', settingMode && !bag[k]);
      token.append(art, el('small', items[k].name), el('b', `× ${bag[k] ?? 0}`));
      picture.append(token);
    }
  }
  function craft(op) {
    if (!active() || pending || !atWheel() || state.activity) return;
    feedback = '';
    send({
      type: 'quarry',
      id: wheel,
      op,
      rev: record(state.me).rev,
      ...(op === 'cut' ? { seam: choice } : {}),
    });
  }
  function paint() {
    if (!active() || !state) return;
    const { me, quarry: q } = state,
      { bag } = me,
      log = record(me),
      wheelHere = atWheel(),
      set = choice === 'setting';
    const ore = set ? null : seams[choice],
      mining = mastery('mine', 'mining', me),
      refining = mastery('cut', 'refining', me);
    const working = q?.id === choice,
      missing = setting.filter((k) => !bag[k]);
    tabs.forEach((b, i) => {
      const k = ids[i],
        s = seams[k];
      b.setAttribute('aria-pressed', String((k ?? 'setting') === choice));
      b.querySelector('small').textContent = s
        ? mining < s.level
          ? `Mining ${s.level}`
          : `${bag[s.rough] ?? 0} ore · ${bag[s.gem] ?? 0} cut`
        : log.wings
          ? 'Made'
          : `${setting.length - missing.length}/3 gems`;
    });
    $('wheel-route').disabled = wheelHere;
    label(
      'ore-message',
      feedback ||
        (state.activity
          ? 'Finish your activity first.'
          : working
            ? 'Light a tile each and stay close for a team bonus.'
            : wheelHere
              ? 'Only the stones in your satchel count.'
              : 'Follow the trail, then use the gold prompt.'),
    );
    board.hidden = !working;
    picture.hidden = working;
    panel.dataset.mode = working ? 'light' : set ? 'setting' : wheelHere ? 'wheel' : 'guide';
    label(
      'ore-name',
      set
        ? 'Starfall wings'
        : working
          ? stone(choice).name
          : wheelHere
            ? items[ore.gem].name
            : stone(choice).name,
    );
    if (working) {
      drawBoard(q, ore, permission(book, me, choice));
      return;
    }
    if (set) {
      label('ore-context', log.wings ? 'Wardrobe · Back' : 'Facet House · Final setting');
      display(setting, bag, true);
      label(
        'ore-headline',
        log.wings
          ? 'Your wings are ready to wear'
          : `Set one of each gem · ${3 - missing.length}/3`,
      );
      label(
        'ore-caption',
        log.wings
          ? 'A permanent back piece. Choose Starfall wings in the wardrobe.'
          : 'Setting consumes one sunstone, sapphire drop and amethyst star. Keep the wings forever.',
      );
      if (log.wings)
        button('Try on wings', () => {
          open('studio');
          const picker = document.querySelector('[data-choice=starwings]'),
            pane = $('options');
          if (picker && !picker.disabled) {
            picker.click();
            pane.scrollTop +=
              picker.getBoundingClientRect().top -
              pane.getBoundingClientRect().top -
              pane.clientHeight * 0.45;
            picker.focus({ preventScroll: true });
          }
        });
      else if (missing.length)
        button(`Find ${items[missing[0]].name}`, () =>
          select(ids.find((k) => seams[k].gem === missing[0])),
        );
      else if (wheelHere) button('Set 3 gems · Make wings', () => craft('set'));
      else button('Pin Facet House', () => pin(wheel));
      return;
    }
    display([ore.rough, ore.gem], bag, false);
    const have = (bag[ore.rough] ?? 0) >= ore.cost,
      full = bag[ore.gem] >= items[ore.gem].limit;
    label(
      'ore-context',
      wheelHere ? `Facet House · Refining ${ore.tier}` : `Starfall · Mining ${ore.level}`,
    );
    label(
      'ore-headline',
      wheelHere
        ? `${ore.cost} ore → 1 gem · +${ore.xp} Refining XP`
        : `${ore.cost} ore · +${ore.gain} Mining XP`,
    );
    label(
      'ore-caption',
      wheelHere
        ? `Cut here, then sell for ${book.market.orders[ore.gem]?.price ?? '—'} copper or keep one for the wings.`
        : `Guide the light solo or together. Take ${ore.cost} ore to Facet House for 1 × ${items[ore.gem].name}.`,
    );
    if (wheelHere && have) {
      button(
        full
          ? 'Stack full · bank a gem'
          : refining < ore.tier
            ? `Requires Refining ${ore.tier}`
            : `Cut ${items[ore.gem].name}`,
        () => craft('cut'),
        full || refining < ore.tier,
      );
    } else if (mining < ore.level)
      button(`Needs Mining ${ore.level} · Find starter`, () => select(starter));
    else button(`Pin ${stone(choice).name}`, () => pin(choice));
  }
  return {
    show,
    sync(packet) {
      state = packet;
      const { me, quarry: q, now } = state;
      const log = record(me);
      label(
        'quarry-count',
        log.wings ? 'Wings · K' : `Mining ${level(book.skills.mining, me.xp.mining).level} · K`,
      );
      if (!active()) return;
      const sig = JSON.stringify([
        log.rev,
        me.bag,
        !!packet.activity,
        q?.round,
        q?.rev,
        q?.team,
        atWheel(),
        q?.until ? Math.ceil((q.until - now) / 1000) : 0,
      ]);
      if (sig !== signature) {
        signature = sig;
        paint();
      }
    },
    waiting(cmd) {
      pending = !!cmd;
      if (active()) paint();
    },
    receipt(m) {
      if (!m.message) return;
      feedback = m.message;
      if (active()) paint();
      else announce(feedback);
    },
  };
}
