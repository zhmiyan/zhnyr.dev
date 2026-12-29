import { dist } from "./station.js";
import { award } from "./score.js";

// A letter is a detour, not a replacement for the normal bell route.
const route = ([x, z], [bx, bz], title, body) => ({
  x,
  z,
  box: { x: bx, z: bz },
  title,
  body,
});
export const letters = {
  mothline: route(
    [-7.25, -0.25],
    [3.75, 3.25],
    "The warm seat",
    "I saved the seat above the heater. The driver says it belongs to everyone, so you have to share it with me.",
  ),
  exchange: route(
    [4.75, -2.25],
    [-3.75, 3.25],
    "Lost & found",
    "Someone left a mitten on the late tram. I slept in it until the other one turned up. Now we have bunk beds.",
  ),
  glassroof: route(
    [-2.75, -2.75],
    [4.75, -3.25],
    "Rain on the roof",
    "I put a saucer under the leak. By midnight there was a whole moon in it. I left it for you.",
  ),
  pier: route(
    [3.25, -3.25],
    [-3.25, 3.25],
    "One more fish",
    "The fish under the pier asked for a return ticket. I drew a little boat on the back, just in case.",
  ),
  moonrail: route(
    [-3.25, 2.25],
    [3.25, -3.25],
    "Over the city",
    "From up here every kitchen window looks like a star. I know which one is yours. It stays on until I get home.",
  ),
  apricot: route(
    [-3.25, 3.25],
    [3.25, -3.25],
    "Crumbs enclosed",
    "This envelope once held a whole butter biscuit. The corners were sticking out, so I tidied them up. Sorry about the middle.",
  ),
  kite: route(
    [-7.75, -3.25],
    [5.25, -3.25],
    "A little wind",
    "Untie the string on a hot afternoon. I packed the breeze from the very top of the market for you.",
  ),
  crown: route(
    [-3.75, -3.25],
    [3.75, -3.25],
    "A seventh constellation",
    "Look just to the left of the big fish. See those two little ears? That one is us, waiting for the tram.",
  ),
  theatre: route(
    [-3.25, -3.25],
    [3.25, -3.25],
    "Opening night",
    "I could hear you clapping from behind the curtain. I took an extra bow. Nobody noticed except the moon.",
  ),
  cloudpost: route(
    [-3.75, 3.25],
    [3.25, -3.25],
    "Return address",
    "The postmaster asked where to send my mail. I wrote “the seat beside you.” He knew exactly what I meant.",
  ),
  lilypond: route(
    [-4, 3.25],
    [3.25, -3.25],
    "Half a boat",
    "The frogs say a leaf is only a boat when someone sits on it. I left half of mine empty in case you came back.",
  ),
  grove: route(
    [-6, 0],
    [6, 0],
    "One last light",
    "I counted the fireflies all the way home. One followed me into the carriage, so I punched it a very small ticket.",
  ),
};
export const postage = 2;
export function dispatch(s) {
  const r = letters[s.line];
  if (r)
    s.post = { x: r.x, z: r.z, box: { ...r.box }, slot: null, sent: false };
}
export function deliverMail(s, live) {
  const m = s.post;
  if (!m || m.sent || s.clock < (m.waitUntil ?? 0)) return;
  if (m.slot === null) {
    const found = live.find((a) => dist(a.p, m) <= 1.04);
    if (!found) return;
    m.slot = found.slot;
    s.events.push("envelope");
  }
  const owner = live.find((a) => a.slot === m.slot);
  if (!owner) return dropMail(s, m.slot);
  m.x = owner.p.x;
  m.z = owner.p.z;
  if (dist(owner.p, m.box) > 1.15) return;
  m.sent = true;
  m.at = s.clock;
  m.points = award(s, 350, false);
  s.fares += postage;
  s.events.push("posted");
}

export function dropMail(s, slot) {
  const m = s.post;
  if (!m || m.sent || slot == null || m.slot !== slot) return;
  m.slot = null;
  m.waitUntil = s.clock + 0.75;
  s.events.push("mailDrop");
}
