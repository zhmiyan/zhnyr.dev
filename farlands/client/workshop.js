import { homeDesk, doorLabel, postcard } from './cottage.js';
import { usable } from '../world/cottage.js';
import { plan, edges } from '../core/workshop.js';
import { ledgerOf } from '../core/market.js';
import { level } from '../core/mastery.js';
import { atPlot, fixtures } from '../world/street.js';
import { distance } from '../core/harvest.js';

const $ = (id) => document.getElementById(id);
function el(tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
}
function button(text, fn) {
  const b = el('button', text);
  b.onclick = fn;
  return b;
}
const mark = (b, on) => b.setAttribute('aria-pressed', String(on));
function disable(b, off) {
  if (off && b === document.activeElement) $('instructions').focus({ preventScroll: true });
  b.disabled = !!off;
}
export function workshops(book, send, open, hearth, sketch, announce) {
  const { lots, parts, paints, fee } = book.workshop,
    root = $('shop-plan'),
    picker = $('pick-part');
  let state,
    lot,
    cell = 3,
    part = 'floor',
    turn = 0,
    dye = 'pine',
    homePage = false,
    guestPage = false,
    waiting = false,
    signature = '',
    note = '',
    sites = [],
    siteKey;
  const active = () => $('bag').open && !root.hidden;
  const row = () => state.plots[lot.id];
  const visitors = () => state.others.filter((p) => atPlot(p.pos, lot));
  const owned = () => lots.find((l) => state.plots[l.id].mine);
  const setNote = (msg) => {
    $('plan-message').textContent = msg;
  };
  function directory() {
    open('panel');
    $('heading').textContent = 'Workshop Row';
    $('player').textContent = 'East road / Windmill Vale';
    const grid = el('div', '');
    grid.className = 'directory';
    for (const l of lots) {
      const r = state.plots[l.id];
      const b = button('', () => hearth.go(l.id));
      b.dataset.lot = l.id;
      const label = el('span', l.name + (r.mine ? ' · Yours' : ''));
      label.append(el('small', r.name ? `${r.name} · ${doorLabel(r)}` : `Vacant · ${fee} copper`));
      b.append(label, el('b', `${Math.ceil(distance(state.me.pos, l))} m ›`));
      grid.append(b);
    }
    $('panel').replaceChildren(
      el(
        'p',
        'Pin an address, follow the east road and use E at the plot. One deed per traveler. Sell a berry to Nell for your first copper.',
      ),
      grid,
    );
  }
  function reset(i) {
    cell = i;
    const t = row().tiles[cell];
    part = t?.piece?.part ?? 'floor';
    turn = t?.piece?.turn ?? 0;
    dye = t?.piece?.dye ?? t?.base ?? 'pine';
    note = '';
  }
  function choose(i) {
    reset(i);
    paint();
  }
  const cmd = (op, more = {}) => ({
    type: 'build',
    id: lot.id,
    rev: row().rev,
    revision: ledgerOf(state.me).revision,
    op,
    cell,
    part,
    turn,
    dye,
    ...more,
  });
  const submit = (op, more) => {
    if (!waiting && atPlot(state.me.pos, lot)) send(cmd(op, more));
  };
  const home = homeDesk(book, submit, () => {
    note = '';
    paint();
  });
  function permissions() {
    const r = row(),
      area = $('guest-tools');
    area.replaceChildren(
      el('strong', 'Visitor access'),
      el(
        'p',
        'Control use of benches and stoves here. Cottage controls room entry and the bed. Guests never spend your copper.',
      ),
    );
    const toggle = button(r.open ? 'Reserve tools for me' : 'Open tools to guests', () =>
      submit('access'),
    );
    toggle.id = 'guest-use';
    area.append(
      toggle,
      el(
        'p',
        'A decorator can turn and repaint existing pieces, not build or pack. The pass ends when either of you disconnects.',
      ),
    );
    if (r.decorator)
      area.append(button('Revoke decorator pass', () => submit('helper', { guest: 0 })));
    else if (!visitors().length)
      area.append(el('small', 'Bring a neighbor onto your plot to give them a pass.'));
    else
      for (const v of visitors())
        area.append(
          button(`Invite ${v.name} · #${v.number}`, () => submit('helper', { guest: v.number })),
        );
    const release = button('Pack up & move…', () => {
      const confirm = button('Release this plot', () => submit('release'));
      confirm.className = 'release';
      area.replaceChildren(
        el('strong', `Leave ${lot.name}?`),
        el(
          'p',
          'Your pieces and extra floors return to your crate. The center deck and deed fee stay behind. Anyone can claim this spot.',
        ),
        button('Keep my workshop', permissions),
        confirm,
      );
      confirm.focus();
    });
    release.className = 'release';
    area.append(release);
    for (const b of area.querySelectorAll('button')) b.disabled = waiting;
  }
  function paint() {
    if (!active()) return;
    const r = row(),
      { me } = state,
      ledger = ledgerOf(me),
      t = r.tiles[cell],
      skill = level(book.skills.construction, me.xp.construction);
    const vacant = !r.name,
      edit = r.mine || r.helper,
      allowed = atPlot(me.pos, lot) && !state.activity && !waiting;
    if (!r.mine) guestPage = false;
    $('heading').textContent = `${lot.name} · ${vacant ? 'Vacant' : r.mine ? 'Yours' : r.name}`;
    $('carpentry').textContent =
      `${ledger.copper} copper · Construction ${skill.level} · ${skill.max ? 'Mastered' : `${skill.points}/${skill.need} XP`}`;
    $('guest-page').hidden = !r.mine;
    $('build-page').textContent = r.mine || r.helper ? 'Pieces' : 'Plot';
    $('housing').hidden = !homePage;
    mark($('home-page'), homePage);
    mark($('guest-page'), guestPage);
    mark($('build-page'), !guestPage && !homePage);
    $('guest-tools').hidden = !guestPage;
    $('piece-tools').hidden = homePage || guestPage || !edit;
    $('guide-plan').hidden = homePage || edit;
    const confirm = $('commit-piece'),
      pack = $('stash-piece');
    pack.hidden = guestPage || !r.mine || !t || (!t.piece && cell === 4);
    confirm.hidden = guestPage || (!vacant && !edit);
    let preview = r,
      message = '',
      op = 'claim',
      label = `Claim · ${fee} copper`,
      blocked = false;
    $('to-keys').hidden = $('postcard').hidden = true;
    if (homePage) {
      const card = home.draw(r, me, visitors(), waiting);
      pack.hidden = true;
      confirm.hidden = !card.commit;
      $('to-keys').hidden = !r.mine || !r.cottage || !$('key-heading');
      $('postcard').hidden = !r.cottage || card.commit || !!$('confirm-lower');
      confirm.textContent = waiting ? 'Saving…' : (card.label ?? 'Preview');
      confirm.onclick = card.apply ?? null;
      disable(confirm, !allowed || !!card.blocked);
      sketch($('model-yard'), card.preview, -1, null, card.cut ? 'inside' : 'roof');
      textCaption(
        card.cut
          ? 'Cutaway · bedroom at the back'
          : `${card.preview.cottage.roof} roof · street side`,
      );
      setNote(note || card.message);
      return;
    }
    if (vacant) {
      const own = owned();
      blocked = !!own || ledger.copper < fee;
      const heading = el('h2', 'A place of your own');
      $('guide-plan').replaceChildren(
        heading,
        el(
          'p',
          'Start with a center deck. Extend it one square at a time, then add walls, a stove or a place to sit.',
        ),
        el('p', 'One deed per traveler. Plots stay in the shared world when you leave.'),
      );
      message = own
        ? `Your workshop is at ${own.name}. Pack it before moving.`
        : blocked
          ? 'Sell a sunberry to Nell first.'
          : 'Includes the center floor. No rent.';
      if (!own && blocked)
        $('guide-plan').append(button('Find Nell', () => hearth.go(book.market.station)));
    } else if (guestPage) {
      permissions();
      message = r.open ? 'Guests can cook and rest.' : 'Tools reserved for you.';
    } else if (!edit) {
      $('guide-plan').replaceChildren(
        el('h2', 'Visiting a neighbor'),
        el(
          'p',
          r.open
            ? 'Tools are open. Close the plan and walk up to a bench or stove. Use Q to change targets.'
            : 'The owner has reserved the tools. Check Cottage for room access.',
        ),
        el('p', 'The owner can give one nearby guest a temporary decorator pass.'),
      );
      message = 'Visiting · view only';
    } else {
      for (const [i, b] of Array.from($('tiles').children).entries()) {
        const tile = r.tiles[i],
          name = tile?.piece ? parts[tile.piece.part].label : tile ? 'Floor' : 'Ground';
        b.textContent = r.cottage && i === 0 ? 'Bed' : String(i + 1);
        b.title = name;
        b.setAttribute('aria-label', `Square ${i + 1}: ${name}`);
        b.dataset.surface = tile?.piece ? 'built' : tile ? 'deck' : 'bare';
        mark(b, cell === i);
      }
      const existing = t?.piece?.part ?? (t ? 'floor' : null);
      op = existing === part ? 'style' : 'place';
      const available = t && !t.piece && !r.helper ? Object.keys(parts) : [existing ?? 'floor'];
      if (!available.includes(part)) part = available[0];
      picker.replaceChildren(
        ...available.map((k) => {
          const price =
            k === existing ? '' : me.kit?.[k] ? ` · crate ×${me.kit[k]}` : ` · ${parts[k].cost} c`;
          return new Option(parts[k].label + price, k);
        }),
      );
      picker.value = part;
      $('part-label').textContent = `Square ${cell + 1} / ${t ? 'Deck' : 'Ground'}`;
      for (const b of $('stains').children) mark(b, b.dataset.stain === dye);
      const spec = parts[part];
      $('turn-piece').textContent = part === 'floor' ? 'Floor' : `Turn ↻ ${turn * 90}°`;
      disable($('turn-piece'), part === 'floor' || (spec.edge && edges(cell).length < 2));
      const result = plan(book, me, r, cmd(op));
      if (!result.error) preview = result.plot;
      const unchanged =
        op === 'style' && dye === (t?.piece?.dye ?? t?.base) && turn === (t?.piece?.turn ?? 0);
      blocked = !!result.error || unchanged || (r.helper && op !== 'style');
      label =
        op === 'style'
          ? 'Apply style'
          : me.kit?.[part]
            ? 'Use from crate'
            : `Build · ${spec.cost} copper`;
      message =
        r.helper && op !== 'style'
          ? 'Choose a built tile to decorate.'
          : result.error ||
            (unchanged
              ? 'Change the finish or choose another piece.'
              : op === 'style'
                ? 'Free change · no XP'
                : result.xp
                  ? `+${result.xp} Construction XP`
                  : 'Reusing a packed piece is free.');
      $('piece-help').textContent = spec.edge
        ? 'Walls face the outside edge. Corners have two directions.'
        : !t
          ? 'Add a floor beside your deck. The middle row starts at square 5.'
          : t.piece
            ? 'Pack a piece to reuse it on another tile.'
            : 'Choose furniture above. The middle aisle stays clear. Squares 7–9 face the street.';
      if (part === 'box')
        $('piece-help').textContent =
          'A private shortcut to your Honeyfield beds. Place on a side square, then use E at the planter.';
      if (r.helper) $('piece-help').textContent = 'Decorator pass · turn or paint only.';
    }
    textCaption(
      preview !== r
        ? 'Preview · not yet built'
        : guestPage
          ? 'Street side'
          : edit
            ? `Tap the ground · Square ${cell + 1}`
            : 'Workshop Row',
    );
    sketch($('model-yard'), preview, edit && !guestPage ? cell : -1, choose);
    confirm.textContent = waiting ? 'Saving…' : label;
    confirm.onclick = () => submit(op);
    disable(confirm, blocked || !allowed);
    disable(pack, !allowed);
    setNote(note || message);
  }
  function textCaption(str) {
    $('sketch-caption').textContent = str;
  }
  function show(site) {
    lot = site;
    guestPage = false;
    homePage = false;
    home.reset(row());
    signature = '';
    hearth.clearPin();
    reset(3);
    open('shop-plan');
    $('instructions').scrollTop = 0;
    paint();
    $('close').focus({ preventScroll: true });
  }
  for (let i = 0; i < 9; i++) {
    const b = button(String(i + 1), () => choose(i));
    b.dataset.cell = i;
    $('tiles').append(b);
  }
  for (const [k, c] of Object.entries(paints)) {
    const b = button('', () => {
      dye = k;
      note = '';
      paint();
    });
    b.dataset.stain = k;
    b.title = k;
    b.setAttribute('aria-label', `Finish: ${k}`);
    b.style.setProperty('--stain', c);
    $('stains').append(b);
  }
  picker.onchange = () => {
    part = picker.value;
    turn = parts[part].edge ? (edges(cell)[0] ?? 0) : 0;
    note = '';
    paint();
  };
  $('turn-piece').onclick = () => {
    const a = parts[part].edge ? edges(cell) : [0, 1, 2, 3];
    turn = a[(a.indexOf(turn) + 1) % a.length];
    note = '';
    paint();
  };
  $('postcard').onclick = () => {
    if (!postcard(lot, $('model-yard'))) setNote('Drawing your postcard… try again in a moment.');
    else setNote('Postcard ready · PNG');
  };
  $('to-keys').onclick = () => {
    const pane = $('instructions'),
      heading = $('key-heading');
    if (heading) {
      pane.scrollTop += heading.getBoundingClientRect().top - pane.getBoundingClientRect().top;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  };
  $('stash-piece').onclick = () => submit('remove');
  for (const id of ['guest-page', 'build-page', 'home-page'])
    $(id).onclick = () => {
      guestPage = id === 'guest-page';
      homePage = id === 'home-page';
      home.reset(row());
      note = '';
      paint();
      $('instructions').scrollTop = 0;
    };
  function sync(s) {
    state = s;
    const siteSig = lots
      .map((l) => {
        const r = s.plots[l.id];
        return r.tiles ? `${r.rev}:${r.mine}` : '-';
      })
      .join('/');
    if (siteSig !== siteKey) {
      siteKey = siteSig;
      sites = lots.flatMap((l) => {
        const r = s.plots[l.id];
        return r.open || r.mine || r.cottage ? fixtures(book, l, r) : [];
      });
    }
    if (!active()) return;
    if (!atPlot(s.me.pos, lot)) {
      $('bag').close();
      return;
    }
    const r = row();
    const sig = JSON.stringify([
      r.rev,
      r.helper,
      r.decorator,
      ledgerOf(s.me).revision,
      s.number,
      !!s.activity,
      (guestPage || homePage) && visitors().map((p) => [p.number, p.name]),
    ]);
    if (signature !== sig) {
      signature = sig;
      reset(cell);
      paint();
    }
  }
  function receipt(m) {
    if (!active()) {
      announce(m.message);
      return;
    }
    reset(cell);
    note = m.message;
    paint();
  }
  function busy(c) {
    waiting = !!c;
    root.setAttribute('aria-busy', String(waiting));
    if (active()) paint();
  }
  function targets(pos) {
    return [
      ...lots.filter((l) => atPlot(pos, l)),
      ...sites.filter(
        (s) =>
          Math.hypot(s.x - pos.x, s.z - pos.z) <= s.reach &&
          usable(
            lots.find((l) => l.id === s.lot),
            state.plots[s.lot],
            pos,
            s,
          ),
      ),
    ];
  }
  return { directory, show, sync, receipt, busy, targets };
}
