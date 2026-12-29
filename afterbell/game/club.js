import { dist } from "./station.js";
// Keys are the guide’s home station; line is the destination. Jobs do not change the fare or score economy.
const job = (line, title, request, thanks, trail, color, route) => ({
  line,
  title,
  request,
  thanks,
  trail,
  color,
  clues: route.map(([x, z, action]) => ({ x, z, action })),
});
export const jobs = {
  mothline: job(
    "apricot",
    "Baker’s dozen",
    "The café is a biscuit short. Help me wake the oven before the last tram.",
    "I saved you the one with the wonky ears.",
    "Shortbread",
    0xffce79,
    [
      [6, 0, "walk"],
      [-6, 0, "swing"],
      [-3, -3, "note"],
    ],
  ),
  exchange: job(
    "mothline",
    "The mitten run",
    "Someone dropped a mitten under the benches. Race me to the matching one.",
    "Two mittens, two warm beds. Perfect.",
    "Chai Spice",
    0xff9973,
    [
      [6.5, 3.5, "walk"],
      [-3, 0.5, "dash"],
      [2.5, -1, "swing"],
    ],
  ),
  glassroof: job(
    "kite",
    "Rain catcher",
    "The market is out of rain. Help me hang the little silver clouds.",
    "One tiny storm, tied with a bow.",
    "Rainmint",
    0x84e9b6,
    [
      [5, 3, "note"],
      [-4.5, 0.5, "walk"],
      [0, -1, "dash"],
    ],
  ),
  pier: job(
    "moonrail",
    "Fish in the sky",
    "I saw a fish swimming above the tracks. Can we send it back to the moon?",
    "It waved a fin at us!",
    "Coral Reef",
    0xff7768,
    [
      [4.5, 2.5, "swing"],
      [-2.5, -0.5, "note"],
      [2.5, -0.5, "dash"],
    ],
  ),
  moonrail: job(
    "crown",
    "North star",
    "I keep losing the way home. Let’s put three lights in the sky.",
    "Now I can find you from anywhere.",
    "Starlight",
    0xa6baff,
    [
      [7, 3, "walk"],
      [-4, 1, "note"],
      [0, 0.5, "swing"],
    ],
  ),
  apricot: job(
    "theatre",
    "Just desserts",
    "The cast is hungry. Help me set out a midnight feast.",
    "The plates came back licked clean.",
    "Sorbet",
    0xffa9d1,
    [
      [4, 3.5, "walk"],
      [-6, 0, "dash"],
      [6, 0, "note"],
    ],
  ),
  kite: job(
    "cloudpost",
    "Air parcel",
    "Someone ordered a breeze. Catch one before the parcel lift leaves.",
    "I poked a few air holes in the box.",
    "Sea Glass",
    0x66e9e2,
    [
      [4, 3.5, "dash"],
      [-6, -1, "swing"],
      [-2, -2.5, "walk"],
    ],
  ),
  crown: job(
    "pier",
    "The missing moon",
    "The sky is short one moon. Check the reflections by the ferry.",
    "There it is. Please don’t splash it.",
    "Lunar Ice",
    0xd3ecff,
    [
      [-6.5, -0.5, "note"],
      [7, 0.5, "dash"],
      [-2.5, -2, "walk"],
    ],
  ),
  theatre: job(
    "exchange",
    "Curtain repairs",
    "Follow the loose thread. It’s been unravelling for two whole stops.",
    "The hem is safe. The thread is mine now.",
    "Rose Silk",
    0xf5779e,
    [
      [-6, 0, "swing"],
      [7, -0.5, "walk"],
      [0, -1, "note"],
    ],
  ),
  cloudpost: job(
    "glassroof",
    "Ink and ivy",
    "My ink prints are all over the glass. Help me turn them into flowers.",
    "The gardener watered them just in case.",
    "Iris Ink",
    0xc89dff,
    [
      [4, 3.5, "dash"],
      [-4, 0, "note"],
      [-1.5, -0.5, "swing"],
    ],
  ),
  lilypond: job(
    "grove",
    "A pocket of stars",
    "The pond is dark tonight. Help me borrow a little light.",
    "I can see the tadpoles reading under the leaves.",
    "Pond Glass",
    0x4effb8,
    [
      [-4, -3, "walk"],
      [0.75, 0, "swing"],
      [-1.25, -1.75, "dash"],
    ],
  ),
  grove: job(
    "lilypond",
    "Frog rehearsal",
    "The bass frog is late. Can we get the choir started without him?",
    "He was sitting in my hat the whole time.",
    "Petal Dust",
    0xeab4ff,
    [
      [-4, -3, "note"],
      [4, 3.25, "dash"],
      [0, 0.75, "swing"],
    ],
  ),
};
export const actions = {
  walk: "Walk here",
  dash: "Dash through",
  swing: "Swing here",
  note: "Bring a note",
};
export const knownJob = (id) =>
  typeof id === "string" && Object.hasOwn(jobs, id);
export const currentClue = (s) =>
  s.job ? (jobs[s.job.id].clues[s.job.marks.length] ?? null) : null;
export const radius = 1.12;
export function follow(s, actors, motions) {
  const clue = currentClue(s);
  if (!clue) return;
  const actor = actors.find((a, i) => {
    if (a.p.hp <= 0 || dist(a.p, clue) > radius) return false;
    switch (clue.action) {
      case "walk":
        return true;
      case "swing":
        return a.p.swing > 0;
      case "dash":
        return motions[i].fast;
      case "note":
        return a.note;
      default:
        return false;
    }
  });
  if (!actor) return;
  s.job.marks.push(actor.slot);
  s.events.push("paw");
}
