import { BOSSES } from "./sea.js";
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
export const CLASSIC = [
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
export const STOPS = [
  {
    id: "pier",
    scramble: [
      [3.6, 6.15],
      [1.45, 4.9],
      [5.75, 4.9],
      [2.05, 2.3],
      [5.15, 2.3],
    ],
    name: "Moonrise Pier",
    goal: [3.6, 1.95],
    stars: [
      [3.6, 6.15],
      [3.6, 4.96],
      [3.6, 3.78],
    ],
    obstacles: [
      circ("coffee", 1.14, 3.55, 0.52),
      circ("jam", 6.05, 3.55, 0.48),
      bar(1.43, 6, 0.65, 0.18, 0.37),
      bar(5.77, 6, 0.65, 0.18, -0.37),
    ],
  },
  {
    id: "bend",
    extra: [
      [5.64, 6.1],
      [3.0, 1.44],
    ],
    name: "Comet Bend",
    goal: [5.1, 2.1],
    stars: [
      [2.48, 6.2],
      [1.48, 4.95],
      [3.43, 3.45],
    ],
    obstacles: [
      circ("coffee", 3.96, 5.5, 0.59),
      bar(5.9, 4.86, 0.56, 0.18, -0.34),
      circ("jam", 1.48, 2, 0.48),
    ],
  },
  {
    id: "springs",
    extra: [
      [2.3, 6.32],
      [1.23, 4.12],
    ],
    name: "Soda Springs",
    goal: [2.25, 2],
    stars: [
      [5.6, 6.12],
      [5.66, 3.25],
      [3.98, 2.64],
    ],
    obstacles: [
      circ("pop", 3.52, 4.48, 0.54),
      circ("pop", 1.26, 5.52, 0.44),
      bar(4.62, 1.03, 0.52, 0.18, 0.34),
    ],
  },
  {
    id: "twins",
    extra: [
      [2.06, 3.17],
      [5.14, 3.17],
    ],
    name: "Twin Peaks",
    goal: [3.6, 1.95],
    stars: [
      [1.25, 5.6],
      [5.95, 5.6],
      [4.8, 3.75],
    ],
    obstacles: [
      circ("pop", 2.74, 4.06, 0.48),
      circ("pop", 4.02, 4.06, 0.38),
      bar(3.6, 6.43, 0.41, 0.14, 0),
      circ("coffee", 1.1, 2.3, 0.49),
      circ("jam", 6.1, 2.3, 0.45),
    ],
  },
  {
    id: "milk",
    extra: [
      [3.68, 6.57],
      [5.82, 6.92],
    ],
    name: "Milky Way",
    goal: [5.3, 1.95],
    stars: [
      [5.43, 5.95],
      [1.35, 5.05],
      [1.53, 2.01],
    ],
    obstacles: [
      circ("pop", 3.37, 3.74, 0.53),
      circ("coffee", 2.52, 6.6, 0.48),
      bar(5.5, 4.46, 0.69, 0.18, -0.42),
      bar(2.91, 1.05, 0.55, 0.18, -0.22),
    ],
  },
  {
    id: "last",
    extra: [
      [3.6, 6.73],
      [1.14, 3.48],
    ],
    name: "Midnight Bell",
    goal: [1.87, 2.05],
    stars: [
      [1.25, 6.35],
      [5.49, 5.6],
      [6, 2.56],
    ],
    obstacles: [
      circ("pop", 3, 4.32, 0.44),
      circ("pop", 4.38, 4.32, 0.44),
      circ("jam", 4.94, 6.96, 0.44),
      bar(1.28, 4.6, 0.62, 0.18, 0.41),
      bar(4.45, 1.15, 0.56, 0.18, 0.14),
    ],
  },
];
export const FIRST_BOSS = CLASSIC.length + STOPS.length;
export const TABLES = [...CLASSIC, ...STOPS, ...BOSSES];
export const FOILS = [
  { name: "Classic", needs: 0 },
  { name: "Sapphire", needs: 1, ink: "#79eaff", mark: "◆" },
  { name: "Clementine", needs: 3, ink: "#ff9965", mark: "✦" },
  { name: "Moon gold", needs: 6, ink: "#ffe486", mark: "★" },
  { name: "Pearl Current", sea: true, ink: "#ffb4e5", mark: "◉" },
];
export function nextLayout(i) {
  if (TABLES[i].boss)
    return FIRST_BOSS + ((i + 1 - FIRST_BOSS) % BOSSES.length);
  return i < CLASSIC.length
    ? (i + 1) % CLASSIC.length
    : CLASSIC.length + ((i + 1 - CLASSIC.length) % STOPS.length);
}
export function starsFor(layout, party) {
  const t = TABLES[layout];
  if (!t.stars) return [];
  return party ? (t.scramble ?? [...t.stars, ...t.extra]) : t.stars;
}
export const STAR_R = 0.255;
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

// The first leg follows the same free slide as Rapier. Beyond contact we
// deliberately leave the bank shot up to the player.
export const DT = 1 / 60,
  DRAG = 8,
  MAX_SPEED = 13;
export function guide(
  caps,
  seat,
  layout,
  angle,
  power,
  obstacles = TABLES[layout].obstacles,
) {
  const [x0, y0] = caps[seat],
    dx = Math.sin(angle),
    dy = -Math.cos(angle);
  let range = 0;
  for (let v = power * MAX_SPEED; v > 0; v -= DRAG * DT) range += v * DT;
  const steps = Math.ceil(range / 0.04);
  for (let step = 1; step <= steps; step++) {
    const x = x0 + (dx * range * step) / steps,
      y = y0 + (dy * range * step) / steps;
    let contact = null;
    const blocked =
      x < R ||
      x > W - R ||
      y < R ||
      y > H - R ||
      caps.some(
        ([cx, cy], i) => i !== seat && Math.hypot(x - cx, y - cy) < 2 * R,
      ) ||
      obstacles.some((o) => {
        const u = x - o.x,
          w = y - o.y;
        if (o.r) {
          const hit = Math.hypot(u, w) < R + o.r;
          if (hit) contact = o.kind;
          return hit;
        }
        const c = Math.cos(o.angle),
          s = Math.sin(o.angle);
        return (
          Math.hypot(
            Math.max(0, Math.abs(c * u + s * w) - o.hx),
            Math.max(0, Math.abs(c * w - s * u) - o.hy),
          ) < R
        );
      });
    if (blocked || step === steps)
      return {
        x: Math.max(R, Math.min(W - R, x)),
        y: Math.max(R, Math.min(H - R, y)),
        blocked,
        contact,
      };
  }
  return { x: x0, y: y0, blocked: false };
}

export function stamps(card) {
  return STOPS.filter((t) => card.best[t.id]).length;
}
export function restore(raw, pearl = false) {
  const card = { best: {}, foil: 0 };
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    return card;
  }
  for (const { id } of STOPS) {
    const mark = saved?.best?.[id];
    if (
      mark &&
      [1, 3, 5].includes(mark.score) &&
      Number.isInteger(mark.shots) &&
      mark.shots >= 1 &&
      mark.shots <= 4
    )
      card.best[id] = { score: mark.score, shots: mark.shots };
  }
  if (
    Number.isInteger(saved?.foil) &&
    (FOILS[saved.foil]?.sea ? pearl : FOILS[saved.foil]?.needs <= stamps(card))
  )
    card.foil = saved.foil;
  return card;
}
export function punch(card, s) {
  if (s.mode !== "run" || s.phase !== "result" || !s.winners.includes(0))
    return null;
  const id = TABLES[s.layout].id,
    prev = card.best[id],
    score = s.scores[0],
    shots = s.used[0];
  if (
    !prev ||
    score > prev.score ||
    (score === prev.score && shots < prev.shots)
  )
    card.best[id] = { score, shots };
  return prev ? null : FOILS.find((x) => x.needs === stamps(card)) || null;
}
