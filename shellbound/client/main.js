import { places } from '../content/world.js';
import { biteWindow } from '../core/home.js';
import { solo, online } from './session.js';
import { goal } from './guide.js';
import { crew, ruin } from './expedition.js';
import { garden, arrange, tickBeds } from './terrace.js';
import { trail, map, shop, bag, fish } from './homestead.js';
import { toggleSound, chime, boardChanged } from './sound.js';
import { $, icon, detail, el, button, tool, link, command, note, row, line } from './ui.js';
import { festival, kitchen, flight, dyes } from './festival.js';
import { tide, post, wardrobe, mail } from './tide.js';
import { sandbar } from './sandbar.js';
import { shoals } from './shoals.js';
import { walk, walkKey, album } from './walk.js';
import { camp, stories, oven } from './fireside.js';
import { roam, scoutbook } from './scoutbook.js';
import { scouting } from './scouting.js';
import { haven } from './haven.js';
import { dew } from './dew.js';
import { derby, cups, derbyKey } from './derby.js';
import { drift, atlas } from './moon.js';
import { driftKey } from './paddle.js';
import { cafe, guestbook, cafeKey } from './cafe.js';
import { sky, hangar, roost, starKey, letters } from './skywilds.js';
import { helm } from './helm.js';
import { nook, cabinet, memories, nookKeys } from './nook.js';
import { reef, reefKey, nursery, reefbook } from './reef.js';
import { grotto, gemKey, studio, fieldNotes } from './grotto.js';
const pages = {
  grotto,
  studio,
  fieldNotes,
  reef,
  nursery,
  reefbook,
  nook,
  cabinet,
  memories,
  sky,
  hangar,
  letters,
  roost,
  cafe,
  guestbook,
  drift,
  atlas,
  derby,
  cups,
  haven,
  dew,
  roam,
  scoutbook,
  camp,
  stories,
  oven,
  walk,
  album,
  sandbar,
  shoals,
  tide,
  post,
  hats: wardrobe,
  mail,
  festival,
  kitchen,
  flight,
  arrange,
  dyes,
  garden,
  trail,
  map,
  shop,
  bag,
  fish,
  crew,
  ruin,
  menu,
};
const titles = {
  grotto: 'Gemfall Grotto',
  studio: 'Jewel studio',
  fieldNotes: 'Moth journal',
  reef: 'Bubble Reef',
  nursery: 'Aquarium',
  reefbook: 'Sea album',
  nook: 'Cottage Lights',
  cabinet: 'Indoor crafts',
  memories: 'Cottage scrapbook',
  sky: 'The Skywilds',
  hangar: 'Flight log',
  letters: 'Morrow’s mail',
  roost: 'Dragon roost',
  cafe: 'Honeybell Café',
  guestbook: 'Café guestbook',
  drift: 'Moonlit Drift',
  atlas: 'Sky atlas',
  derby: 'Pocket Derby',
  cups: 'Trophy tent',
  haven: 'Snailhaven',
  dew: 'Dewpaths',
  roam: 'Little wanderers',
  scoutbook: 'Scout book',
  camp: 'Fireside friends',
  stories: 'Campfire stories',
  oven: 'Pocket oven',
  walk: 'Wildflower walks',
  album: 'Flower press',
  sandbar: 'Sandbar hunt',
  shoals: 'Fish guide',
  tide: 'Tidepost',
  post: 'Postmark trail',
  hats: 'Puddle’s hats',
  mail: 'Postcards',
  festival: 'Lanternwake',
  kitchen: 'Trail kitchen',
  flight: 'Lantern flight',
  arrange: 'Arrange deck',
  dyes: 'Shell dyes',
  garden: 'Kitchen garden',
  trail: 'Along the trail',
  map: 'Feed Puddle',
  fish: 'Go fishing',
  bag: 'Field journal',
  shop: 'Workshop',
  ruin: 'Starlight ruins',
  crew: 'Caravan',
  menu: 'Field notes',
  lobby: 'Play together',
};
const dialog = $('dialog'),
  body = $('#pages'),
  world = $('#world'),
  message = $('#message');
let ranger,
  session,
  state,
  scene,
  current,
  offset = 0,
  sound = false,
  draft = {},
  timer,
  busy = false,
  lastTick,
  refreshing = false;
const now = () => Date.now() + offset;
const send = (cmd) => session?.send(cmd);
const act = command(send);
function notify(text) {
  if (!text) return;
  clearTimeout(timer);
  // A full-screen activity may reserve a status line instead of covering the play area.
  const inline = dialog.open && body.querySelector('[data-feedback]');
  const node = inline || (dialog.open ? message : $('#notice'));
  node.textContent = text;
  timer = setTimeout(() => (node.textContent = node.dataset.feedback ?? ''), 3200);
}
function stopSteering(push = true) {
  if (!ranger) return;
  const previous = ranger;
  ranger = null;
  previous.dispose(push);
}
function dismiss() {
  stopSteering();
  dialog.close();
  scene?.focus(null);
  delete dialog.dataset.focus;
  delete document.body.dataset.focus;
  delete world.dataset.reading;
  draft.preview = null;
  delete draft.inside;
  delete draft.crystal;
  delete draft.brooch;
  current = null;
  message.textContent = '';
}
function show(id) {
  stopSteering();
  if (id === 'haven' && current === 'roam' && state.roam?.end) {
    draft.plot = state.roam.place;
    draft.zoom = false;
    draft.tinker = null;
  }
  if (id === 'post') draft.port = state.home.place;
  draft.preview = null;
  current = id;
  dialog.dataset.page = id;
  world.dataset.reading = id;
  message.textContent = '';
  $('#notice').textContent = '';
  $('#heading').textContent = titles[id];
  if (id === 'lobby') lobby();
  else renderPage();
  if (!dialog.open) dialog.showModal();
  body.scrollTop = 0;
  if (id === 'sky' && !state.airship) send({ type: 'takeOff' });
  if (id === 'roam' && !state.roam) send({ type: 'scout', place: state.home.place, after: 0 });
  if (id === 'walk' && (!state.walk || state.walk.end))
    send({ type: 'walk', place: state.home.place });
}
function focusScene() {
  const lens = body.querySelector('[data-lens]');
  if (lens) {
    // Accepting an invite changes the activity without reopening the dialog.
    if (dialog.dataset.focus !== lens.dataset.lens) message.textContent = '';
    document.body.dataset.focus = dialog.dataset.focus = lens.dataset.lens;
  } else {
    delete document.body.dataset.focus;
    delete dialog.dataset.focus;
  }
  scene?.focus(lens);
}
function renderPage() {
  if (!current || !state || !pages[current]) return;
  if ((current === 'roam' || current === 'sky') && ranger?.sync(state)) return;
  stopSteering(false);
  const scroll = body.scrollTop,
    focus = [...body.querySelectorAll('button,select')].indexOf(document.activeElement);
  body.replaceChildren(
    ...pages[current]({
      h: state.home,
      state,
      act,
      send,
      now: now(),
      draft,
      repaint: paint,
      photograph: () => scene?.photo?.(),
      notify,
      refresh: renderPage,
    }),
  );
  const field = body.querySelector('[data-lens=roam]');
  if (field) ranger = scouting(field, state, send, draft, () => scene?.invalidate());
  const air = body.querySelector('[data-lens=air]');
  if (air) ranger = helm(air, state, send, draft, () => scene?.invalidate());
  focusScene();
  body.scrollTop = scroll;
  if (focus >= 0) body.querySelectorAll('button,select')[focus]?.focus({ preventScroll: true });
}
function menu() {
  const controls = [
    note(
      'Tap the garden, cottage or Puddle. Drag to look around. Use the trail hint for your next task.',
    ),
    note(
      state.room
        ? `Public caravan ${state.room}. Online progress saves in this browser, separate from solo. Each traveler keeps their own home.`
        : 'Solo progress saves in this browser, separate from your online village.',
    ),
    line(link('Tidepost', 'tide', 'tide'), link('Lanternwake', 'festival', 'festival')),
    line(link('Field journal', 'bag', 'bag'), link('Snailhaven', 'haven', 'home')),
  ];
  if (document.fullscreenEnabled)
    controls.push(
      button(
        document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen',
        async () => {
          try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await document.documentElement.requestFullscreen();
            renderPage();
          } catch {
            notify('Fullscreen isn’t available here.');
          }
        },
        '',
        'screen',
      ),
    );
  controls.push(button('Return to title', () => leave(), '', 'leave'));
  return controls;
}
function paint() {
  const h = state.home,
    [text, next] = goal(h, draft.pin);
  $('#place').replaceChildren(
    icon(h.place),
    detail(places[h.place].name, `Day ${h.day} · ${places[h.place].sky}`),
    icon('next'),
  );
  $('#quest').replaceChildren(icon(draft.pin ? 'pin' : 'book'), text);
  $('#quest').dataset.panel = next;
  const tools = [];
  if (state.room) {
    const b = tool('Caravan', () => show('crew'), 'crew');
    b.id = 'crew';
    b.classList.toggle('ping', !!state.offer || (!!state.peer && !state.linked));
    tools.push(b);
  }
  tools.push(
    tool('Field journal', () => show('bag'), 'bag'),
    tool(
      sound ? 'Mute' : 'Sound on',
      () => {
        sound = toggleSound();
        paint();
      },
      sound ? 'on' : 'off',
    ),
    tool('Menu', () => show('menu'), 'menu'),
  );
  $('#tools').replaceChildren(...tools);
  $('#haven').classList.toggle(
    'ping',
    h.rescues.some((k) => !h.haven[k]?.roof),
  );
  $('#gems').classList.toggle('ping', !!state.mine && !state.mine.prize);
  $('#reef').classList.toggle('ping', !!state.dive && !state.dive.prize);
  $('#cafe').classList.toggle('ping', !!state.tray && !state.tray.prize);
  $('#drift').classList.toggle('ping', !!state.boat && !state.boat.prize);
  $('#derby').classList.toggle('ping', !!state.race && !state.race.prize);
  $('#roam').classList.toggle('ping', !!state.roam && !state.roam.end);
  const ongoing = state.walk && !state.walk.end;
  $('#camp').classList.toggle('ping', !!state.oven && !state.oven.end);
  $('#walk').classList.toggle('ping', !!ongoing);
  $('#walk').replaceChildren(
    icon('pet'),
    ongoing ? 'Resume walk' : 'Walk',
    icon('meadow'),
    `${Object.keys(h.press).length}/${Object.keys(places).length}`,
  );
  $('#tide').classList.toggle('ping', !!state.sandbar && !state.sandbar.end);
  $('#festival').classList.toggle('ping', !!state.flight && !state.flight.end);
  $('#dock [data-panel=ruin]').classList.toggle('ping', !!state.ruin && !state.ruin.end);
}
async function display() {
  world.hidden = false;
  $('#title').hidden = true;
  $('#hud').hidden = false;
  world.dataset.place = state.home.place;
  try {
    const { mount } = await import('./scene/stage.js');
    if (state && !scene) {
      scene = mount(world, show);
      scene.sync(state, now());
      if (current) focusScene();
    }
  } catch (e) {
    world.classList.add('paper');
    notify('Illustrated mode · all actions are in the toolbar.');
    console.warn('3D not available:', e.message);
  }
}
function update(next) {
  if (next.kind === 'wind') {
    if (!state || state.airship?.id !== next.airship.id) return;
    state.airship = next.airship;
    if (current === 'sky') ranger?.sync(state);
    return;
  }
  if (next.kind === 'motion') {
    if (!state || state.roam?.id !== next.roam.id) return;
    state.roam = next.roam;
    if (current === 'roam' && ranger) ranger.sync(state);
    else draft.pilot?.accept(next.roam, state.seat);
    return;
  }
  if (!next.roam?.players[next.seat] || next.roam.end) delete draft.pilot;
  const prior = state,
    start = !state,
    withdrawn = state?.offer && !next.offer && next.linked && !next.notice,
    travel = state && state.home.day !== next.home.day,
    cross = state && state.visiting[state.seat] !== next.visiting[next.seat];
  offset = next.now ? next.now - Date.now() : 0;
  state = next;
  if (state.home.built.includes(draft.pin)) draft.pin = null;
  // Leaving a caravan can also send a visitor home. Keep unrelated tasks open.
  if (start || travel || (cross && current === 'crew' && next.linked)) dismiss();
  if (start) {
    busy = false;
    display();
  }
  world.dataset.place = state.home.place;
  scene?.sync(next, now());
  paint();
  renderPage();
  notify(withdrawn ? 'The trade was withdrawn.' : next.notice);
  if (current === 'grotto' && next.mine?.prize && !prior?.mine?.prize) chime([660, 990]);
  else if (current === 'reef' && next.dive?.prize && !prior?.dive?.prize) chime([523, 784]);
  else if (current === 'sky' && next.airship?.result && !prior?.airship?.result) chime([659, 988]);
  else if (current === 'sky' && prior && next.home.air.rings.length > prior.home.air.rings.length)
    chime([784]);
  else if (current === 'cafe' && next.tray?.prize && !prior?.tray?.prize) chime([740, 990]);
  else if (
    current === 'drift' &&
    next.boat?.path &&
    prior?.boat?.id === next.boat.id &&
    next.boat.path.length > prior.boat.path.length
  )
    chime(next.boat.prize ? [740, 990] : [494]);
  else if (
    current === 'derby' &&
    next.race?.mine?.plan &&
    prior?.race?.mine?.plan !== next.race.mine.plan
  )
    chime(next.race.prize ? [660, 990] : [550]);
  else if (current === 'oven' && boardChanged('oven', prior?.oven, next.oven))
    chime(next.oven.end === 'won' ? [784, 1047] : [523]);
  else if (current === 'walk' && boardChanged('walk', prior?.walk, next.walk))
    chime(next.walk.end ? [523, 784, 1047] : [440 + next.walk.path.length * 14]);
  else if (current === 'flight' && boardChanged('flight', prior?.flight, next.flight))
    chime(next.flight.end ? [523, 659, 784, 1047] : [392 + next.flight.score * 42]);
  else if (next.notice) chime(travel ? [392, 494, 587, 784] : [659, 880]);
}
function leave(why) {
  stopSteering(false);
  dismiss();
  busy = false;
  session?.close();
  scene?.dispose();
  scene = session = state = null;
  draft = {};
  world.replaceChildren();
  world.hidden = true;
  $('#hud').hidden = true;
  $('#title').hidden = false;
  $('#notice').textContent = '';
  notify(why);
}
async function join(id) {
  if (busy) return;
  busy = true;
  notify('Opening your caravan…');
  try {
    session = await online(id, update, notify, leave);
  } catch (e) {
    leave(e.message);
  }
}
async function lobby() {
  const list = el('div', 'rooms', note('Looking for open trails…'));
  body.replaceChildren(
    note('Two travelers, two snails. Public caravans have a separate save from your solo village.'),
    button('Create caravan', () => join(), 'green', 'snail'),
    el('h3', '', 'Open caravans'),
    list,
  );
  async function refresh() {
    if (current !== 'lobby' || !list.isConnected || document.hidden || refreshing || busy) return;
    refreshing = true;
    try {
      const res = await fetch('rooms', { cache: 'no-store', signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw Error();
      const rooms = await res.json();
      if (list.dataset.rooms === JSON.stringify(rooms)) return;
      list.dataset.rooms = JSON.stringify(rooms);
      list.replaceChildren(
        ...rooms.map(({ id }) =>
          row(
            detail(id, '1 / 2 travelers'),
            button('Join', () => join(id), 'green'),
          ),
        ),
      );
      if (!rooms.length) list.append(note('No open trails yet. Start one above.'));
    } catch {
      delete list.dataset.rooms;
      list.replaceChildren(note('Can’t reach the trail. Retrying…'));
    } finally {
      refreshing = false;
    }
  }
  await refresh();
  const interval = setInterval(() => {
    if (!list.isConnected || current !== 'lobby') clearInterval(interval);
    else refresh();
  }, 3000);
}
// Only redraw timed controls at a visible transition, never every animation frame.
setInterval(() => {
  if (!state || !current || document.hidden) return;
  const h = state.home,
    t = now();
  let tick;
  if (current === 'fish')
    tick = !h.bite ? 'idle' : t < h.bite ? 'wait' : t <= h.bite + biteWindow ? 'bite' : 'miss';
  else if (current === 'kitchen') tick = h.beds.some((b) => b && b.ready > t) ? 'growing' : 'ready';
  else if (current === 'trail') {
    // Preserve other controls (and keyboard focus) across cooldown ticks.
    const wait = Math.max(0, Math.ceil((h.forage - t) / 1000));
    const gather = body.querySelector('[data-act=gather]');
    const label = wait ? `${wait}s` : 'Gather';
    if (gather && gather.textContent !== label) {
      gather.textContent = label;
      gather.disabled = wait > 0;
    }
    return;
  } else if (current === 'garden') {
    if (tickBeds(body, h, t)) renderPage();
    return;
  } else return;
  if (tick !== lastTick) {
    if (tick === 'bite') chime([880, 1175]);
    lastTick = tick;
    renderPage();
  }
}, 140);
$('#cafe').prepend(icon('cafe'));
$('#gems').prepend(icon('opal'));
$('#reef').prepend(icon('lake'));
$('#cottage').prepend(icon('home'));
$('#sky').prepend(icon('sky'));
$('#drift').prepend(icon('Moon'));
$('#derby').prepend(icon('cup'));
$('#haven').prepend(icon('home'));
$('#roam').prepend(icon('roam'));
$('#camp').prepend(icon('camp'));
$('#tide').prepend(icon('tide'));
$('#festival').prepend(icon('festival'));
$('#solo').prepend(icon('snail'));
$('#online').prepend(icon('crew'));
$('#close').append(icon('close'));
$('#solo').onclick = () => {
  if (busy) return;
  try {
    session = solo(update, notify);
  } catch (e) {
    leave(e.message);
  }
};
$('#online').onclick = () => show('lobby');
$('#close').onclick = () => {
  if (!busy) dismiss();
};
dialog.oncancel = (e) => {
  e.preventDefault();
  if (!busy) dismiss();
};
dialog.onclick = (e) => {
  if (e.target === dialog && !busy && !dialog.matches(':hover')) dismiss();
};
document.addEventListener('click', (e) => {
  const id = e.target.closest('[data-panel]')?.dataset.panel;
  if (id && state) show(id);
});
document.addEventListener('keydown', (e) => {
  if (current === 'grotto') gemKey(e, body);
  if (current === 'reef') reefKey(e, body);
  if (current === 'nook') nookKeys(e, body);
  if (current === 'sky') starKey(e, body);
  if (current === 'cafe') cafeKey(e, body);
  if (current === 'drift') driftKey(e, body);
  if (current === 'derby') derbyKey(e, body);
  if (current === 'walk') walkKey(e, state.walk, body);
  if (state && !dialog.open && e.key === 'Escape') {
    e.preventDefault();
    show('menu');
  }
});
for (const [id, name] of Object.entries({
  garden: 'Garden',
  trail: 'Trail',
  fish: 'Fish',
  shop: 'Build',
  map: 'Travel',
  ruin: 'Ruins',
}))
  $('#dock').append(link(name, id, id));
