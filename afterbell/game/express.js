import { overtime, firstStop, offer } from "./overtime.js";
import { knownJob, jobs } from "./club.js";
import { newShift, newCrew } from "./shift.js";
import { nextLine, stationFor } from "./station.js";
import { openDuel } from "./duel.js";
import { equip } from "./loadout.js";

// Ticket IDs are the only input. Itineraries, connections and luggage come from here.
export const tours = {
  milk: {
    name: "Milk Run",
    stops: ["mothline", "exchange", "apricot"],
    paint: "Strawberry",
    body: 0xe85b78,
    roof: 0x7b2949,
  },
  fair: {
    name: "Kite Festival",
    stops: ["glassroof", "kite", "pier"],
    paint: "Jade Ribbon",
    body: 0x259e86,
    roof: 0x114d59,
  },
  firefly: {
    name: "Firefly Express",
    festival: true,
    stops: ["pier", "lilypond", "grove"],
    paint: "Honeydew",
    body: 0x55944b,
    roof: 0xffcb69,
  },
  post: {
    name: "Night Mail",
    stops: ["mothline", "apricot", "cloudpost"],
    paint: "Airmail",
    body: 0x168fa2,
    roof: 0x952940,
  },
  curtain: {
    name: "Curtain Call",
    duel: true,
    stops: ["pier", "crown", "theatre"],
    paint: "Velvet Rose",
    body: 0xc62651,
    roof: 0x532243,
  },
  star: {
    name: "Starfall Express",
    stops: ["moonrail", "kite", "crown"],
    paint: "Blue Comet",
    body: 0x536ad8,
    roof: 0x352964,
  },
};
export const knownTour = (id) =>
  typeof id === "string" && Object.hasOwn(tours, id);
export const pocket = 4;
export function depart({
  line,
  role,
  rule,
  tour,
  seats,
  job,
  overtime: extra,
}) {
  const service = knownTour(tour) ? tours[tour] : null;
  const task = !service && knownJob(job);
  if (extra === true && !service && !task)
    return overtime(board(firstStop, "standard", role, seats));
  const shift = board(
    task ? jobs[job].line : (service?.stops[0] ?? line),
    rule,
    role,
    seats,
    service ? { id: tour, index: 0, score: 0, ms: 0, cats: 0 } : null,
  );
  if (task) shift.job = { id: job, marks: [] };
  return shift;
}
function board(line, rule, role, seats, trip) {
  const s = seats ? newCrew(line, seats, rule) : newShift({ line, role, rule });
  if (trip) {
    s.trip = trip;
    if (!tours[trip.id].festival) delete s.lamps;
    if (tours[trip.id].duel) openDuel(s);
  }
  return s;
}
export function destination(s) {
  if (s.run) return null;
  return s.trip
    ? (tours[s.trip.id].stops[s.trip.index + 1] ?? null)
    : nextLine(s.line);
}
export const goals = ["finish", "family", "speed"];
export const parFor = (tour) =>
  tour.stops.reduce((sum, id) => sum + stationFor(id).par, 0);
export function tally(s) {
  const trip = s.trip;
  if (!trip) return null;
  const tour = tours[trip.id],
    won = s.phase === "won",
    ms = trip.ms + Math.round(s.clock * 1000),
    cats = trip.cats + Number(won && s.rescue?.safe === true);
  const done = won && !destination(s);
  const earned = {
    finish: done,
    family: done && cats === tour.stops.length,
    speed: done && ms <= parFor(tour) * 1000,
  };
  return {
    ...trip,
    ...(tour.festival
      ? { links: (trip.links ?? 0) + Number(won && s.lamps?.lit === true) }
      : {}),
    score: trip.score + s.score,
    ms,
    cats,
    stars: goals.filter((k) => earned[k]),
  };
}
// Construct fresh actors, then apply each item exactly once. Do not copy transient combat state.
export function onward(s, selection) {
  const card = offer(s, selection);
  const line = card?.line ?? destination(s);
  if (s.phase !== "won" || !line) return null;
  const trip = tally(s);
  if (trip) {
    trip.index++;
    delete trip.stars;
  }
  const next = board(
    line,
    card?.rule ?? s.rule,
    s.p.role,
    s.crew?.map(({ slot, p }) => ({ slot, role: p.role })),
    trip,
  );
  if (card) overtime(next, card, s.run);
  if (trip || card) {
    next.fares = Math.min(pocket, s.fares);
    for (const id of s.gear) equip(next, id);
  }
  return next;
}
