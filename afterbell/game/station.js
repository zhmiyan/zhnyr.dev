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
    stray: {
      name: "Biscuit",
      x: -4.35,
      z: -1.8,
      coat: 0xffba65,
      bib: 0xe55447,
      story:
        "Biscuit punched six tiny holes in the conductor’s ticket. It’s valid now.",
    },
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
    stray: {
      name: "Chai",
      x: 1.2,
      z: -3.45,
      coat: 0xf3d6ae,
      bib: 0x6098fa,
      story: "Chai can tell the two clocks apart. One ticks. The other tocks.",
    },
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
    stray: {
      name: "Fig",
      x: -5.85,
      z: 2.1,
      coat: 0x93e4b1,
      bib: 0xde725a,
      story:
        "Fig curled up in a seed tray. Three days later, a single whisker sprouted.",
    },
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
    stray: {
      name: "Koi",
      x: 2.7,
      z: 3.3,
      coat: 0xff9074,
      bib: 0x8ff3ea,
      story:
        "Koi counted every fish under the pier. Then one winked, so she started over.",
    },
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
  moonrail: {
    id: "moonrail",
    par: 30,
    name: "Moonrail Overpass",
    stray: {
      name: "Nova",
      x: 2.25,
      z: 3.35,
      coat: 0xb7afff,
      bib: 0xfad678,
      story:
        "Nova saved the seat beside her for the moon. It rode all the way home.",
    },
    sign: "MOONRAIL",
    scenery: "moon",
    brief:
      "Five bells under a tall moon. Wax moths burst when you stand too close.",
    sky: 0x28365f,
    floor: 0x39466f,
    route: stops([
      ["Star Gate", "Star", -7.2, -2.9, 349],
      ["Cloud Stair", "Stair", 7.3, 2.8, 392],
      ["Comet Switch", "Comet", -3.2, -3.0, 466],
      ["Orrery Arch", "Orrery", -6.4, 3.4, 523],
      ["Moon Door", "Door", 6.6, -2.6, 698],
    ]),
    sources: [
      { x: -5.2, z: -0.2 },
      { x: 5.2, z: -0.2 },
      { x: 0, z: -1.55 },
    ],
    beats: [1.6, 1.6, 2.8],
    speed: 3.35,
    waves: [
      ["tallow", "ink"],
      ["ink", "needle", "tallow"],
      ["cinder", "tallow", "needle"],
      ["velvet", "tallow", "cinder"],
      ["needle", "tallow", "cinder", "velvet"],
    ],
  },
  apricot: {
    id: "apricot",
    name: "Apricot Café",
    sign: "APRICOT CAFÉ",
    scenery: "cafe",
    par: 23,
    brief:
      "Two clocks chime together. Catch either ring, or split up and take both.",
    stray: {
      name: "Soufflé",
      x: 0,
      z: -2.5,
      coat: 0xffe2ac,
      bib: 0xbf6cb2,
      story:
        "Soufflé fell asleep in the bread basket. The baker put up a SOLD OUT sign.",
    },
    floor: 0x77565e,
    sky: 0x965765,
    route: stops([
      ["Marmalade Lane", "Jam", -6.65, 2.9, 392],
      ["Sugar Loft", "Loft", 6.65, -2.7, 494],
      ["Cocoa Corner", "Cocoa", -6.7, -2.6, 587],
      ["Sunrise Table", "Sun", 5.9, 2.85, 784],
    ]),
    duet: true,
    sources: [
      { x: -3.15, z: 0 },
      { x: 3.15, z: 0 },
    ],
    beats: [2.2, 2.7],
    speed: 3.5,
    waves: [
      ["tallow", "ink"],
      ["needle", "cinder", "ink"],
      ["cinder", "velvet", "tallow"],
      ["needle", "tallow", "cinder"],
    ],
  },
  kite: {
    id: "kite",
    name: "Kite Market",
    sign: "KITE MARKET",
    scenery: "kites",
    par: 24,
    brief: "Two quick gusts, then a lull. The center of a Halo is safe.",
    stray: {
      name: "Bobbin",
      x: -4.6,
      z: -3.08,
      coat: 0xffb78d,
      bib: 0xd83969,
      story:
        "Bobbin wound the west wind onto a spool. He’ll let it out when the laundry’s up.",
    },
    floor: 0x326568,
    sky: 0x527e88,
    route: stops([
      ["Spool Row", "Spools", -6.85, 0, 392],
      ["Silk Steps", "Silk", 2, -2.75, 587],
      ["Carp Parade", "Carp", 6.85, -0.4, 494],
      ["Ribbon Quay", "Ribbon", -4.45, 3.2, 784],
    ]),
    sources: [
      { x: -2.65, z: -0.75 },
      { x: 3.35, z: 0.65 },
    ],
    beats: [1.25, 3.05],
    speed: 3.4,
    waves: [
      ["halo", "ink"],
      ["needle", "halo", "velvet"],
      ["cinder", "ink", "needle"],
      ["halo", "needle", "cinder", "velvet"],
    ],
  },
  crown: {
    id: "crown",
    name: "Crown Observatory",
    sign: "CROWN OBSERVATORY",
    scenery: "observatory",
    par: 29,
    brief: "Four clocks sweep east. Slip past the Eclipse Queen or fight her.",
    stray: {
      name: "Orbit",
      x: -7.12,
      z: 2.47,
      coat: 0xbadfff,
      bib: 0xff803e,
      story:
        "Orbit added six constellations to the star chart. They’re all fish.",
    },
    floor: 0x30345b,
    sky: 0x171938,
    route: stops([
      ["Dusk Spire", "Dusk", -6.85, -2.55, 370],
      ["Brass Cradle", "Brass", -3.95, 2.95, 440],
      ["Polestar", "Pole", 0, -1.88, 659],
      ["Lens Room", "Lens", 3.95, 2.95, 554],
      ["Dawn Spire", "Dawn", 6.85, -2.55, 740],
    ]),
    sources: [
      { x: -5.85, z: 0.1 },
      { x: -2.55, z: -0.68 },
      { x: 2.55, z: -0.68 },
      { x: 5.85, z: 0.1 },
    ],
    beats: [1.45, 1.95, 1.45, 2.85],
    speed: 3.55,
    waves: [
      ["cinder", "halo"],
      ["halo", "ink", "cinder"],
      ["needle", "velvet", "halo"],
      ["tallow", "cinder", "needle", "halo"],
      ["ink", "velvet", "needle"],
    ],
    guardian: { kind: "eclipse", x: 0, z: 0.75 },
  },
  theatre: {
    id: "theatre",
    name: "Roseglass Theatre",
    sign: "ROSEGLASS",
    scenery: "theatre",
    par: 26,
    brief:
      "Twin clocks. Wait for the pink spotlight to turn coral, then dodge.",
    floor: 0x523952,
    sky: 0x40233c,
    stray: {
      name: "Purl",
      x: 0,
      z: -1.45,
      coat: 0x493650,
      bib: 0xffbb52,
      story:
        "Purl knitted herself a leading role. By the time the curtain went up, the whole cast had scarves.",
    },
    route: stops([
      ["Velvet Box", "Box", -6.55, -2.65, 392],
      ["Dress Circle", "Circle", 6.55, 2.6, 494],
      ["Footlights", "Lights", -6.55, 2.6, 587],
      ["Stage Door", "Stage", 6.55, -2.65, 740],
    ]),
    sources: [
      { x: -3.15, z: 0 },
      { x: 3.15, z: 0 },
    ],
    duet: true,
    beats: [1.65, 2.75],
    speed: 3.28,
    waves: [
      ["spot", "ink"],
      ["needle", "spot", "ink"],
      ["halo", "spot", "velvet"],
      ["ink", "spot", "halo"],
    ],
    guardian: { kind: "prima", x: 0, z: 0.3 },
  },
  cloudpost: {
    id: "cloudpost",
    name: "Cloudpost Office",
    sign: "CLOUDPOST",
    scenery: "airmail",
    par: 26,
    brief: "Two quick chimes and a long one. Find the letter after bell one.",
    floor: 0x32536e,
    sky: 0x508a9c,
    stray: {
      name: "Smudge",
      x: -4.2,
      z: -3,
      coat: 0x849bab,
      bib: 0xff594e,
      story:
        "Smudge fell asleep on the ink pad. Every letter on tonight’s train has a tiny blue paw of approval.",
    },
    route: stops([
      ["Parcel Lift", "Lift", -6.6, 1.8, 392],
      ["Sorting Desk", "Desk", 6.5, -2.5, 494],
      ["Pigeon Loft", "Loft", 0.2, -1.55, 587],
      ["Airship Dock", "Dock", 6.7, 2.55, 784],
    ]),
    sources: [
      { x: -3.35, z: 0 },
      { x: 3.15, z: 0.4 },
    ],
    beats: [1.25, 1.35, 2.75],
    speed: 3.15,
    waves: [
      ["ink", "velvet"],
      ["spot", "ink", "needle"],
      ["halo", "ink", "cinder"],
      ["spot", "velvet", "needle", "halo"],
    ],
  },
};
export const stationFor = (id) =>
  Object.hasOwn(lines, id) ? lines[id] : lines.mothline;
export function nextLine(id) {
  const ids = Object.keys(lines),
    i = ids.indexOf(id);
  return i < 0 ? null : (ids[i + 1] ?? null);
}
