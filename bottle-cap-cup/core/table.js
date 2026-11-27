// Tabletop coordinates: x goes right, y goes down. Physics, art and touch share these units.
export const W = 7.2,
  H = 9,
  R = 0.245,
  FLICKS = 3;
export const FLAVORS = [
  { name: "Cherry Pop", ink: "#ae372e", foil: "#ff8063" },
  { name: "Sea Salt", ink: "#14635f", foil: "#68d8c4" },
  { name: "Yuzu", ink: "#92530b", foil: "#ffbf4d" },
  { name: "Blackcurrant", ink: "#6d407b", foil: "#d6a4ed" },
];
const circ = (kind, x, y, r) => ({ kind, x, y, r });
const bar = (x, y, hx, hy, angle) => ({ kind: "sugar", x, y, hx, hy, angle });
export const TABLES = [
  {
    name: "House Blend",
    goal: [3.6, 1.95],
    obstacles: [
      circ("coffee", 1.13, 4.05, 0.54),
      circ("jam", 6.05, 3.47, 0.44),
      bar(5.0, 5.88, 0.48, 0.18, -0.24),
    ],
  },
  {
    name: "Sugar Rush",
    goal: [5.25, 2.1],
    obstacles: [
      circ("coffee", 3.58, 4.62, 0.57),
      bar(4.98, 4.95, 0.58, 0.19, 0.46),
      circ("jam", 1.35, 3.02, 0.46),
    ],
  },
  {
    name: "Last Pour",
    goal: [2.18, 2.1],
    obstacles: [
      circ("jam", 2.85, 4.55, 0.45),
      bar(1.45, 5.08, 0.5, 0.18, -0.6),
      circ("coffee", 5.62, 3.65, 0.57),
    ],
  },
];
export const BANDS = [
  { r: 0.4, points: 5 },
  { r: 0.85, points: 3 },
  { r: 1.34, points: 1 },
];
export function spawn(count) {
  return Array.from({ length: count }, (_, i) => [
    +(W / 2 + (i - (count - 1) / 2) * 1.15).toFixed(3),
    7.55,
  ]);
}
export function distance(p, layout = 0) {
  const [x, y] = TABLES[layout].goal;
  return Math.hypot(p[0] - x, p[1] - y);
}
export function score(p, layout = 0) {
  const d = distance(p, layout);
  return BANDS.find((b) => d <= b.r + 1e-6)?.points || 0;
}
export function sample(tape, ms) {
  const t = Math.max(0, Math.min(tape.frames.length - 1, ms / tape.interval)),
    i = Math.floor(t),
    f = t - i,
    a = tape.frames[i],
    b = tape.frames[Math.min(i + 1, tape.frames.length - 1)];
  return Array.from({ length: a.length / 2 }, (_, k) => [
    a[k * 2] + (b[k * 2] - a[k * 2]) * f,
    a[k * 2 + 1] + (b[k * 2 + 1] - a[k * 2 + 1]) * f,
  ]);
}
