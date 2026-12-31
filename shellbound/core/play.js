import { scouting, scoutView, passengers } from './scouts.js';
import { campActions, hearts } from './camp.js';
import { baking, ovenView } from './oven.js';
import { walking } from './walk.js';
import { actions } from './home.js';
import { kitchen } from './kitchen.js';
import { layout, workshop } from './workshop.js';
import { lookup, check } from './rules.js';
import { caravan } from './caravan.js';
import { ruins, visibleRuin } from './ruins.js';
import { flights } from './flight.js';
import { post, letters } from './post.js';
import { shoals } from './shoals.js';
import { sandbar, visibleSandbar } from './sandbar.js';
import { gardening, helping } from './haven.js';
import { racing, raceView, ribbons } from './derby.js';
import { skyGuest } from './atlas.js';
import { drifting, stargazing, boatView } from './drift.js';
import { service, trayView, decor } from './cafe.js';
import { airView, sailing } from './sky.js';
import { roost, costume } from './roost.js';
import { homemaking, interior } from './nook.js';
import { diving, diveView } from './diving.js';
import { aquarist } from './reef.js';
import { mining, mineView } from './mining.js';
import { jeweling, ornaments } from './jewels.js';
const personal = {
  ...jeweling,
  ...aquarist,
  ...roost,
  ...stargazing,
  ...decor,
  ...ribbons,
  ...gardening,
  ...passengers,
  ...campActions,
  ...actions,
  ...kitchen,
  ...workshop,
  ...post,
  ...shoals,
};
const shared = {
  ...mining,
  ...diving,
  ...homemaking,
  ...sailing,
  ...service,
  ...drifting,
  ...racing,
  ...helping,
  ...scouting,
  ...baking,
  ...walking,
  ...caravan,
  ...ruins,
  ...flights,
  ...letters,
  ...sandbar,
};
export function room(homes) {
  return {
    homes,
    mines: [null, null],
    shaft: null,
    dives: [null, null],
    sub: null,
    poses: ['sit', 'sit'],
    pilots: [null, null],
    beacons: [],
    boats: [null, null],
    trays: [null, null],
    counter: null,
    ferry: null,
    sprints: [null, null],
    meet: null,
    visiting: [false, false],
    linked: false,
    offer: null,
    roam: null,
    walk: null,
    oven: null,
    ruin: null,
    flight: null,
    sandbar: null,
    serial: 0,
  };
}
export function view(state, seat) {
  const peer = state.homes[1 - seat];
  return {
    home: state.homes[seat],
    seat,
    inside: interior(state, seat),
    dive: diveView(state, seat),
    mine: mineView(state, seat),
    airship: airView(state, seat),
    race: raceView(state, seat),
    boat: boatView(state, seat),
    tray: trayView(state, seat),
    guestGarden: state.linked && state.visiting[seat] && peer ? peer.haven : null,
    peer: peer
      ? {
          flowers: Object.keys(peer.press),
          hat: peer.hat,
          dye: peer.dye,
          lanterns: peer.lanterns,
          positions: layout(peer),
          shown: peer.shown,
          pet: peer.pet,
          rider: peer.rider,
          pennant: peer.derby.flag,
          glow: ornaments(peer),
          sky: skyGuest(peer),
          awning: peer.cafe.awning,
          flightKit: costume(peer.air),
          charm: hearts(peer) >= 2,
          beds: peer.beds,
          place: peer.place,
        }
      : null,
    visiting: state.visiting,
    linked: state.linked,
    bridgeId: state.linked ? state.bridgeId : null,
    offer: state.offer,
    roam: scoutView(state.roam, seat),
    flight: state.flight,
    oven: ovenView(state.oven, seat),
    sandbar: visibleSandbar(state.sandbar),
    walk: state.walk
      ? { ...state.walk, end: !!state.walk.end, prize: state.walk.end?.[seat] ?? null }
      : null,
    ruin: visibleRuin(state.ruin),
  };
}
// Work on a draft: invalid commands and failed commits cannot leave partial changes.
export function play(state, seat, cmd, now, draw) {
  const next = structuredClone(state);
  check(next.homes[seat] && cmd && typeof cmd === 'object');
  check(typeof cmd.type === 'string');
  next.notice = Object.hasOwn(shared, cmd.type)
    ? shared[cmd.type](next, seat, cmd, now, draw)
    : lookup(personal, cmd.type)(next.homes[seat], cmd, now, draw);
  // Offers do not reserve inventory. A later refill must not re-enable an old deal.
  const offer = next.offer;
  if (offer && !next.homes[offer.from].bag[offer.give]) {
    next.offer = null;
    next.notice = [next.notice, 'Trade withdrawn: last item used.'].filter(Boolean).join(' ');
  }
  return next;
}
