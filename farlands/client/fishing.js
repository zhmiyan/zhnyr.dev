import { unavailable, lengthLabel } from '../core/fishing.js';
import { level } from '../core/mastery.js';
import { castingSpot } from '../world/pond.js';

const $ = (id) => document.getElementById(id);
const el = (tag, text) => {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  return n;
};
const text = (id, value) => {
  if ($(id).textContent !== value) $(id).textContent = value;
};

function portrait(color) {
  const art = el('i');
  art.className = 'fish-art';
  art.style.setProperty('--scale-color', color);
  art.append(el('i'), el('b'), el('em'));
  return art;
}

export function fishingUI(book, send, open, hearth, market) {
  const docks = book.stations.filter((s) => s.kind === 'pier'),
    { species, album } = book.fishing;
  const where = (k) => docks.find((s) => s.id === species[k].pier);
  const names = Object.keys(species);
  let state,
    key = names[0],
    relaxed = false,
    signature = '',
    pending = false;
  const active = () => $('bag').open && !$('creel').hidden;
  const dock = () => docks.find((s) => castingSpot(state.me.pos, s));
  for (const k of names) {
    const item = book.items[k],
      b = el('button'),
      label = el('span', item.name);
    b.dataset.fly = k;
    label.append(el('small'));
    b.append(portrait(item.color), label);
    b.onclick = () => {
      key = k;
      paint();
      $('fish-facts').scrollTop = 0;
    };
    $('fish-list').append(b);
  }
  function paint() {
    if (!state || !active()) return;
    const { me } = state,
      skill = level(book.skills.fishing, me.xp.fishing);
    const total = album.filter((k) => me.angles?.[k]?.count).length;
    text(
      'fish-rank',
      `Fishing ${skill.level} · ${skill.max ? 'Mastered' : `${skill.points}/${skill.need} XP`}`,
    );
    text('album', `${total}/${album.length} recorded`);
    for (const b of $('fish-list').children) {
      const k = b.dataset.fly,
        stat = me.angles?.[k],
        f = species[k];
      b.setAttribute('aria-pressed', String(k === key));
      b.querySelector('small').textContent = stat
        ? `Best ${lengthLabel(stat.best)}`
        : f.level > skill.level
          ? `Fishing ${f.level}`
          : where(k).name;
    }
    const site = where(key),
      here = site === dock(),
      f = species[key],
      stat = me.angles?.[key],
      item = book.items[key];
    const recipe = Object.values(book.recipes).find((r) => r.needs[key]);
    const issue = unavailable(book, me, key, site.id);
    $('specimen').replaceChildren(portrait(item.color));
    text('water-name', `${site.name} / ${f.fly}`);
    text('species', item.name);
    text(
      'fish-stats',
      stat
        ? `${stat.count} landed · Best ${lengthLabel(stat.best)}`
        : `Fishing ${f.level} · ${lengthLabel(f.min)} to ${lengthLabel(f.max)}`,
    );
    text('fly-tip', f.tip);
    const value = book.market.orders[key]?.price;
    text(
      'fish-use',
      [
        recipe ? `Cook: ${book.items[recipe.output].name}` : null,
        value ? `Sell: ${value} copper` : null,
      ]
        .filter(Boolean)
        .join(' · '),
    );
    text(
      'fish-help',
      `${f.pulls === 1 ? '1 pull' : f.pulls + ' pulls'} · +${f.xp} XP. Wait for Hook, then tap each Pull. Walk to stop.`,
    );
    text(
      'pace',
      relaxed
        ? `Relaxed · ${book.fishing.relaxed / 1000}s`
        : `Normal · ${book.fishing.window / 1000}s`,
    );
    $('pace').setAttribute('aria-pressed', String(relaxed));
    $('pace').title = 'Change time per cue. Both speeds give full rewards.';
    $('find-pier').hidden = here;
    text('find-pier', `Pin ${site.name}`);
    $('cast').hidden = !here;
    $('cast').disabled = !!issue || !!state.activity || pending;
    text('cast', state.activity ? 'Busy' : issue || 'Cast line');
    text(
      'player',
      total === album.length
        ? 'All four · Moonfin cape earned'
        : skill.level < 2
          ? 'Fishing 2 earns a Reed hat'
          : 'Record all four for the Moonfin cape',
    );
  }
  function show(site = dock()) {
    const order = market.route()?.fish;
    if (order && (!site || where(order) === site)) key = order;
    else if (site && where(key) !== site) key = names.find((k) => where(k) === site);
    open('creel');
    text('heading', 'Fishing journal');
    paint();
    $('fish-facts').scrollTop = 0;
  }
  $('pace').onclick = () => {
    relaxed = !relaxed;
    paint();
  };
  $('find-pier').onclick = () => hearth.go(where(key).id);
  $('fish-book').onclick = () => show();
  $('cast').onclick = () => {
    const s = dock();
    if (!s || where(key) !== s || state.activity || pending) return;
    if (hearth.pinned() === s) hearth.clearPin();
    $('bag').close();
    send({ type: 'cast', id: s.id, fish: key, ease: relaxed });
  };
  $('cut-line').onclick = () => {
    if (state.activity?.action === 'fish' && !pending) send({ type: 'cancel' });
  };
  function sync(packet) {
    state = packet;
    const { me, activity } = state;
    text('fish-count', `${album.filter((k) => me.angles?.[k]).length}/${album.length} · F`);
    const f = activity?.action === 'fish';
    $('cut-line').hidden = !f;
    const cue = f ? (activity.ready ? 'yes' : 'wait') : 'off';
    if (document.body.dataset.bite !== cue) document.body.dataset.bite = cue;
    if (f)
      text(
        'working',
        `${book.items[activity.fish].name} · ${activity.stage ? `Pull ${activity.stage}/${activity.pulls}` : activity.ready ? 'Bite!' : 'Watching'}`,
      );
    if (!active()) return;
    const sig = JSON.stringify([me.angles, me.bag, dock()?.id, !!activity]);
    if (signature !== sig) {
      signature = sig;
      paint();
    }
  }
  function prompt(job) {
    const b = $('pick');
    b.hidden = false;
    b.dataset.target = 'reel';
    b.lastElementChild.textContent = job.ready
      ? job.stage
        ? 'Pull!'
        : 'Hook!'
      : job.stage
        ? 'Give slack…'
        : 'Wait…';
    b.disabled = pending || !job.ready;
  }
  function reel(job) {
    if (job.ready && !pending) send({ type: 'reel', ticket: job.ticket, stage: job.stage });
  }
  function waiting(cmd) {
    pending = !!cmd;
    if (active()) paint();
  }
  return { sync, show, reel, prompt, waiting };
}
