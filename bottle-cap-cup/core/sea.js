// Authored turns: boss centre x, then the x coordinates of blocking pearls.
// Same board description for Rapier, the range guide, replays and the dock.
export const BOSSES = [
  {
    id: "claw",
    name: "Crème Claw",
    home: "Custard Cove",
    boss: true,
    hp: 7,
    shots: 7,
    color: "#b83422",
    tip: "The pudding thief sidesteps each turn. Tap the crab to aim. Bank off the rails or a coral spring for double damage.",
    pattern: [[3.6], [1.82], [5.38], [3.6], [5.38], [1.82]],
    springs: [
      [1.06, 5.46],
      [6.14, 5.46],
    ],
  },
  {
    id: "boba",
    name: "Captain Boba",
    home: "Pearl Strait",
    boss: true,
    hp: 11,
    shots: 7,
    color: "#66377e",
    tip: "Black pearls bounce your shot. Save your Burst to sail straight through a blocked lane.",
    pattern: [
      [5.25, 2.54],
      [1.95, 4.62],
      [3.6, 3.6],
      [5.38, 3.54],
      [1.82, 3.5],
      [3.6, 2.5, 4.7],
      [1.95, 2.95],
    ],
    springs: [
      [0.8, 3.95],
      [6.4, 3.95],
    ],
  },
  {
    id: "zest",
    name: "Empress Zest",
    home: "Citrus Caldera",
    boss: true,
    hp: 15,
    shots: 8,
    color: "#a64a0e",
    tip: "Gold scales cut straight hits to 1. Bank off something for 4, or use Burst to pierce her guard.",
    pattern: [
      [3.6, 2.12, 5.08],
      [5.38, 2.7],
      [1.82, 3, 5.1],
      [5.38, 3.24],
      [1.82, 4.62],
      [3.6, 3.6],
      [1.82, 3.74],
      [5.38, 3.6],
    ],
    springs: [
      [0.9, 5.74],
      [6.3, 5.74],
    ],
    armor: true,
  },
];
export function field(t, turn, skill = "plain") {
  const [x, ...pearls] = t.pattern[turn % t.pattern.length];
  return [
    { kind: "boss", x, y: 2.36, r: 1.03 },
    ...t.springs.map(([x, y]) => ({ kind: "pop", x, y, r: 0.37 })),
    ...(skill === "burst"
      ? []
      : pearls.map((x) => ({ kind: "pearl", x, y: 4.72, r: 0.44 }))),
  ];
}

export function ready(t) {
  return {
    id: t.id,
    hp: t.hp,
    hearts: 3,
    fizz: 0,
    shots: 0,
    banks: 0,
    last: null,
  };
}
export function canUse(b, skill) {
  return (
    skill === "plain" ||
    (b.fizz === 2 && (skill === "burst" || (skill === "mend" && b.hearts < 3)))
  );
}
export function damage(t, hit, skill) {
  if (!hit) return 0;
  if (skill === "burst") return hit.bank ? 6 : 4;
  if (hit.bank) return 4;
  return t.armor ? 1 : 2;
}
// Rebuild rather than mutate: a replay retains the state preceding each shot.
export function settle(b, seat, hit, skill) {
  const applied = Math.min(b.hp, hit?.damage || 0);
  return {
    id: b.id,
    hp: b.hp - applied,
    hearts: b.hearts + Number(skill === "mend") - Number(!hit),
    fizz:
      skill === "timeout"
        ? b.fizz
        : skill === "plain"
          ? Math.min(2, b.fizz + 1)
          : 0,
    shots: b.shots + 1,
    banks: b.banks + Number(!!hit?.bank),
    last: { seat, skill, damage: applied, bank: !!hit?.bank },
  };
}

const within = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
export function shelf(raw) {
  const out = {};
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    return out;
  }
  for (const t of BOSSES) {
    const v = saved?.[t.id];
    if (
      v &&
      within(v.shots, 1, t.shots) &&
      within(v.hearts, 1, 3) &&
      within(v.banks, 0, v.shots) &&
      within(v.crew, 1, 4)
    )
      out[t.id] = {
        shots: v.shots,
        hearts: v.hearts,
        banks: v.banks,
        crew: v.crew,
      };
  }
  return out;
}
export function complete(file) {
  return BOSSES.every((t) => !!file[t.id]);
}
export function logWin(file, s) {
  if (s.phase !== "result" || s.raid?.hp !== 0 || !s.winners.length)
    return false;
  const { id, shots, hearts, banks } = s.raid;
  if (!BOSSES.some((t) => t.id === id)) return false;
  const prev = file[id];
  if (
    prev &&
    (prev.shots < shots || (prev.shots === shots && prev.hearts >= hearts))
  )
    return false;
  file[id] = { shots, hearts, banks, crew: s.players };
  return true;
}
