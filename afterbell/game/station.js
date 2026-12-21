// World units in the floor plane. One line definition, also consumed by the sign painter and HUD.
export const emitter = Object.freeze({ x: 0, z: 0 }),
  gate = Object.freeze({ x: 0, z: -4.25 });
export const edge = Object.freeze({ x: 8.65, z: 4.65 });
export const route = Object.freeze([
  {
    name: "Copper Steps",
    short: "Copper",
    x: -5.2,
    z: 2.25,
    pitch: 330,
    mark: "I",
  },
  {
    name: "Rain Market",
    short: "Market",
    x: 5.65,
    z: 0.55,
    pitch: 415,
    mark: "II",
  },
  {
    name: "Swallow Gate",
    short: "Swallow",
    x: 1.9,
    z: -3.65,
    pitch: 494,
    mark: "III",
  },
]);
export const limit = (v, l, h) => Math.max(l, Math.min(h, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const stops = (rows) =>
  rows.map(([name, short, x, z, pitch], i) => ({
    name,
    short,
    x,
    z,
    pitch,
    mark: ["I", "II", "III", "IV", "V", "VI"][i] ?? String(i + 1),
  }));
export const lines = {
  mothline: {
    id: "mothline",
    par: 18,
    name: "Mothline Yard",
    sign: "MOTHLINE · 03",
    brief: "One brass clock, one steady beat. Learn the route here.",
    sky: 0x586c80,
    floor: 0x47666d,
    route,
    sources: [emitter],
    beats: [3.05],
    speed: 2.9,
    waves: [["ink"], ["ink", "ink", "velvet"], ["ink", "velvet", "ink"]],
  },
  exchange: {
    id: "exchange",
    par: 20,
    name: "Chime Exchange",
    sign: "CHIME EXCHANGE",
    scenery: "hall",
    brief:
      "Two clocks on opposite sides take turns. Watch which ring is coming.",
    sky: 0x685984,
    floor: 0x61566e,
    route: stops([
      ["Ticket Arch", "Arch", 5.7, 2.2, 370],
      ["West Switch", "Switch", -3.9, -3.25, 440],
      ["Rain Awning", "Awning", -6.9, 2.5, 555],
    ]),
    sources: [
      { x: -3.4, z: -0.4 },
      { x: 3.15, z: 0.65 },
    ],
    beats: [2.45, 2.9],
    speed: 3.18,
    waves: [
      ["needle", "ink"],
      ["ink", "needle", "velvet"],
      ["needle", "velvet", "ink"],
    ],
  },
  glassroof: {
    id: "glassroof",
    par: 19,
    name: "Glassroof Terminus",
    sign: "GLASSROOF",
    scenery: "garden",
    brief:
      "The greenhouse clock sends a quick second ring, then takes a breath.",
    sky: 0x69837e,
    floor: 0x466e5f,
    route: stops([
      ["Glass Orchard", "Orchard", -6.1, -2.6, 392],
      ["Fern Walk", "Ferns", 6.4, 2.5, 494],
      ["Dawn Gate", "Dawn", -2.0, 3.55, 622],
    ]),
    sources: [{ x: 1.1, z: -1.45 }],
    beats: [1.05, 3.25],
    speed: 3.45,
    waves: [
      ["cinder", "ink"],
      ["velvet", "cinder"],
      ["ink", "needle", "cinder"],
    ],
  },
  pier: {
    id: "pier",
    par: 24,
    name: "Lantern Pier",
    sign: "LANTERN PIER",
    scenery: "lanterns",
    brief:
      "Three clocks play a waltz. Dodge the Regent or fight for its stamp.",
    sky: 0x61446a,
    floor: 0x474465,
    route: stops([
      ["Koi Bridge", "Bridge", 6.35, -2.55, 330],
      ["Lantern Row", "Lanterns", -6.5, 2.55, 392],
      ["Sail Loft", "Loft", -4.7, -3.4, 494],
      ["Moon Ferry", "Ferry", 5.5, 3.35, 659],
    ]),
    sources: [
      { x: 0, z: -1.65 },
      { x: 3.95, z: 0.5 },
      { x: -3.8, z: 0.4 },
    ],
    beats: [1.7, 1.7, 2.85],
    speed: 3.25,
    waves: [
      ["needle", "ink"],
      ["cinder", "ink"],
      ["velvet", "needle", "cinder"],
      ["ink", "cinder", "needle"],
    ],
    guardian: { kind: "regent", x: 0.5, z: 1.4 },
  },
};
export const stationFor = (id) =>
  Object.hasOwn(lines, id) ? lines[id] : lines.mothline;
export function nextLine(id) {
  const ids = Object.keys(lines),
    i = ids.indexOf(id);
  return i < 0 ? null : (ids[i + 1] ?? null);
}
