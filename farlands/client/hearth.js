import { limit, level } from '../core/kitchen.js';
import { labelFor } from './landmarks.js';
import { bonus } from '../core/threads.js';
const $ = (id) => document.getElementById(id);
function el(tag, text, style) {
  const e = document.createElement(tag);
  if (style) e.className = style;
  if (text !== undefined) e.textContent = text;
  return e;
}
function button(text, fn, style) {
  const b = el('button', text, style);
  b.type = 'button';
  b.onclick = fn;
  return b;
}

// Only presentation lives here. Recipes, station capabilities and dialogue links are authored data.
export function hearthUI(book, send, open, announce, clearOrder, notes) {
  const panel = $('panel'),
    dialog = $('bag'),
    clock = $('clock');
  let state,
    serial = 0,
    owner,
    jobAt = 0;
  const site = (id) =>
    book.stations.find((s) => s.id === id) ?? book.workshop.lots.find((l) => l.id === id);
  function begin(title, detail) {
    open('panel');
    $('heading').textContent = title;
    $('player').textContent = detail;
    panel.replaceChildren();
    dialog.scrollTop = 0;
  }
  function go(id) {
    clearOrder();
    const pinned = notes.follow(id);
    dialog.close();
    announce(pinned ? `Following · ${labelFor(book, pinned)}` : 'Route cleared');
  }
  function talk(s, id) {
    const line = book.dialogue[id];
    begin(s.name, 'The Amber Finch  /  Innkeeper');
    panel.append(el('blockquote', line.line));
    for (const [text, to] of line.choices) {
      const b = button(text, () => (to.startsWith('@') ? go(to.slice(1)) : talk(s, to)), 'answer');
      b.dataset.to = to;
      panel.append(b);
    }
  }
  function use(s, action, extra = {}) {
    if (dialog.open) dialog.close();
    if (notes.current() === s) notes.follow(null);
    send({ type: 'use', id: s.id, action, ...extra });
  }
  function kitchen(s, preferred) {
    const me = state.me,
      skill = level(book.skills.cooking, me.xp.cooking);
    begin(
      s.name,
      `Cooking · Lv. ${skill.level}  /  ${skill.max ? 'Mastered' : `${skill.points} of ${skill.need} XP`}`,
    );
    const list = el('div', undefined, 'cookbook');
    if (s.actions.includes('rest')) {
      const b = button(
        'Sit by the fire  ·  Restore HP, MP & sleep',
        () => use(s, 'rest'),
        'answer rest',
      );
      b.dataset.do = 'rest';
      list.append(b);
    }
    const recipes = Object.entries(book.recipes).filter(([, r]) => r.stations.includes(s.kind));
    const tabs = el('div', undefined, 'recipes'),
      detail = el('div', undefined, 'servings');
    list.append(el('p', `Choose a recipe · ${recipes.length}`, 'eyebrow'), tabs);
    panel.append(list, detail);
    function choose(id) {
      const r = book.recipes[id],
        output = book.items[r.output],
        max = limit(book, me, id),
        locked = level(book.skills[r.skill], me.xp[r.skill]).level < r.level;
      let qty = 1;
      for (const b of tabs.children)
        b.setAttribute('aria-pressed', String(b.dataset.recipe === id));
      const needs = el('div', undefined, 'needs');
      const parts = Object.entries(r.needs).map(([key, cost]) => {
        const row = el('div');
        const count = el('b');
        row.append(book.items[key].name, count);
        needs.append(row);
        return () => {
          const have = me.bag[key] || 0;
          count.textContent = `${have} / ${qty * cost}`;
          count.classList.toggle('lack', have < qty * cost);
        };
      });
      const bar = el('div', undefined, 'quantity'),
        number = el('b');
      const less = button('−', () => {
          qty--;
          paint();
        }),
        more = button('+', () => {
          qty++;
          paint();
        });
      less.setAttribute('aria-label', 'One fewer');
      more.setAttribute('aria-label', 'One more');
      const make = button('', () => use(s, 'cook', { recipe: id, count: qty }), 'primary');
      make.id = 'make';
      function paint() {
        for (const part of parts) part();
        number.textContent = qty;
        less.disabled = qty <= 1;
        more.disabled = qty >= max || locked;
        make.disabled = locked || !max;
        make.textContent = locked
          ? `Unlock at ${book.skills[r.skill].label} ${r.level}`
          : max
            ? `Cook × ${qty}  ·  ${Number(((r.ms * qty) / 1000).toFixed(1))}s  ·  +${qty * (r.xp + bonus(book, me, r.skill))} XP`
            : me.bag[r.output] >= output.limit
              ? 'Stack full'
              : 'Missing ingredients';
      }
      bar.append(less, number, more, make);
      const card = el('div', undefined, 'recipe-card');
      card.append(
        el('h2', output.name),
        el(
          'div',
          output.effects.map((e) => `+${e.amount} ${book.stats[e.stat].label}`).join('   ·   '),
          'perks',
        ),
        el('p', 'On hand / needed', 'eyebrow'),
        needs,
      );
      detail.replaceChildren(card, bar);
      paint();
    }
    for (const [id, r] of recipes) {
      const b = button(book.items[r.output].name, () => choose(id));
      b.dataset.recipe = id;
      b.dataset.locked = String(level(book.skills[r.skill], me.xp[r.skill]).level < r.level);
      tabs.append(b);
    }
    choose(
      (recipes.find(([id]) => id === preferred) ||
        recipes.find(
          ([id, r]) =>
            limit(book, me, id) > 0 && level(book.skills[r.skill], me.xp[r.skill]).level >= r.level,
        ) ||
        recipes[0])[0],
    );
    // Reveal the tracked dish inside the book without scrolling the whole sheet.
    const current = tabs.querySelector('[aria-pressed=true]');
    if (current.offsetTop + current.offsetHeight > tabs.clientHeight)
      tabs.scrollTop = current.offsetTop + current.offsetHeight - tabs.clientHeight;
  }
  function interact(s, preferred) {
    if (s.actions.includes('cook')) kitchen(s, preferred);
    else use(s, s.actions[0]);
  }
  function sync(packet) {
    state = packet;
    jobAt = performance.now();
    if (owner !== packet.number) {
      owner = packet.number;
      serial = 0;
    }
    if (packet.report && packet.report.serial > serial) {
      serial = packet.report.serial;
      announce(packet.report.message);
    }
    const job = packet.activity;
    $('work').hidden = !job;
    document.body.classList.toggle('busy', !!job);
    if (job && job.action !== 'fish')
      $('working').textContent = job.recipe
        ? `${book.activities[job.action].doing} · ${job.count} × ${book.items[book.recipes[job.recipe].output].name}`
        : book.activities[job.action].doing;
  }
  function draw(sky) {
    const text = `${sky.light < 0.42 ? '☾' : '☀'}  ${sky.label}`;
    if (clock.textContent !== text) clock.textContent = text;
    const job = state?.activity;
    if (job?.action === 'fish') {
      if (!job.ready) $('elapsed').removeAttribute('value');
      else
        $('elapsed').value = Math.max(
          0,
          1 - (job.elapsed + Math.min(250, performance.now() - jobAt)) / job.ms,
        );
    } else if (job)
      $('elapsed').value = Math.min(
        0.99,
        (job.elapsed + Math.min(200, performance.now() - jobAt)) / job.ms,
      );
  }
  return {
    go,
    clearPin() {
      notes.follow(null);
    },
    sync,
    interact,
    draw,
    talk: (m) => talk(site(m.id), m.dialogue),
    pinned: notes.current,
  };
}
