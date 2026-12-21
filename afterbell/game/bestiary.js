// A species can reuse an attack, or cycle through several during one encounter.
export const attacks = {
  burst: {
    shape: "disc",
    at: "self",
    range: 2.2,
    windup: 0.9,
    radius: 2.1,
    rest: 1.3,
  },
  flare: { shape: "disc", range: 6.8, windup: 1.12, radius: 1.38, rest: 1.5 },
  nip: {
    shape: "lane",
    range: 1.55,
    windup: 0.65,
    distance: 1.34,
    duration: 0.23,
    radius: 0.84,
    rest: 0.65,
  },
  rush: {
    shape: "lane",
    range: 5.3,
    windup: 0.85,
    distance: 5.8,
    duration: 0.46,
    radius: 0.65,
    rest: 1.05,
  },
};
export const species = {
  tallow: {
    name: "Tallow moth",
    tip: "Its wax glows, then bursts all round it. Back out of the circle or strike first.",
    color: 0xe9b44c,
    scale: 1.3,
    wing: [0.9, 1.15, 1],
    hp: 2,
    speed: 1.3,
    fares: 2,
    pattern: ["burst"],
  },
  regent: {
    name: "Lantern Regent",
    tip: "It alternates blasts and rushes. Strike during the rest, or carry the fourth note past it.",
    color: 0xf56c95,
    scale: 1.8,
    wing: [1.14, 1.42, 1],
    hp: 5,
    speed: 2,
    fares: 4,
    repair: true,
    pattern: ["flare", "rush"],
  },
  ink: {
    name: "Ink moth",
    tip: "Swing before it lunges.",
    color: 0x987ac3,
    scale: 1,
    hp: 1,
    speed: 1.68,
    fares: 1,
    pattern: ["nip"],
  },
  velvet: {
    name: "Velvet",
    tip: "Two hits. Its mint repair restores a missing heart.",
    color: 0xd083cb,
    scale: 1.4,
    hp: 2,
    speed: 1.35,
    fares: 2,
    repair: true,
    pattern: ["nip"],
  },
  cinder: {
    name: "Cinder",
    tip: "Walk out of its coral circle before the flash.",
    color: 0xff6664,
    wing: [0.8, 1.55, 1],
    scale: 1.15,
    hp: 1,
    speed: 1.5,
    fares: 2,
    pattern: ["flare"],
  },
  needle: {
    name: "Needlewing",
    tip: "Step sideways out of the long coral lane.",
    color: 0xff995c,
    wing: [1.24, 0.47, 1],
    scale: 1.12,
    hp: 1,
    speed: 2.05,
    fares: 1,
    pattern: ["rush"],
  },
};
export const attackFor = (e) => {
  const pattern = species[e.kind].pattern;
  return attacks[pattern[(e.turn ?? 0) % pattern.length]];
};
// Both projections paint the same world-space danger area before impact.
export function warning(e) {
  if (e.mode !== "warn") return null;
  const a = attackFor(e);
  const info = {
    radius: a.radius,
    progress: 1 - e.t / a.windup,
    shape: a.shape,
  };
  return a.shape === "lane"
    ? {
        ...info,
        x: e.x,
        z: e.z,
        dx: e.aimX * a.distance,
        dz: e.aimZ * a.distance,
      }
    : { ...info, x: e.markX, z: e.markZ };
}
