// Metres; +x is right, -z is toward the back wall. Both views use this file.
export const SHOP = { half: 5.2, eye: 1.65, spawn: { x: 0, z: 3.85, yaw: 0 } };
export const GOODS = {
  noodles: {
    name: "Noodle cup",
    ink: "#c64c35",
    paper: "#ffdf9a",
    print: "CUP",
  },
  milk: {
    name: "Milk carton",
    ink: "#356d7a",
    paper: "#e1f0d2",
    print: "MILK",
  },
  tea: { name: "Tea tin", ink: "#52662d", paper: "#eadba3", print: "TEA" },
  soda: { name: "Soda can", ink: "#915076", paper: "#ffd5c8", print: "POP" },
};
export const STANDS = [
  {
    id: "pantry",
    name: "Noodle bar",
    letter: "A",
    x: -3.3,
    z: -0.7,
    w: 1.15,
    d: 4.25,
    h: 1.03,
    kinds: ["tea", "noodles", "milk", "noodles"],
  },
  {
    id: "chill",
    name: "Cold case",
    letter: "B",
    x: 0,
    z: -3.4,
    w: 4.25,
    d: 1.15,
    h: 1.03,
    kinds: ["milk", "soda", "milk", "tea"],
  },
  {
    id: "till",
    name: "Checkout",
    letter: "C",
    x: 3.3,
    z: -0.7,
    w: 1.15,
    d: 4.25,
    h: 1.03,
    kinds: ["noodles", "tea", "soda", "soda"],
  },
];
// Only the stands carry disguises. The map, walk and shot tests share these footprints.
export const FIXTURES = [
  { id: "apples", x: -2.18, z: 1.42, w: 1.08, d: 1.16, h: 0.94 },
  { id: "citrus", x: 2.18, z: 1.42, w: 1.08, d: 1.16, h: 0.94 },
  { id: "register", x: 3.32, z: 3.92, w: 2.25, d: 1.12, h: 1.02 },
  { id: "baskets", x: -3.35, z: 3.78, w: 1.18, d: 0.86, h: 0.83 },
  { id: "west", x: -5.01, z: 0, w: 0.38, d: 10.4, h: 2.55 },
  { id: "east", x: 5.01, z: 0, w: 0.38, d: 10.4, h: 2.55 },
  { id: "coolers", x: 0, z: -5.01, w: 9.64, d: 0.38, h: 2.65 },
];
export const SOLIDS = [...STANDS, ...FIXTURES];
const flavors = {
  noodles: "Curry ramen",
  milk: "Berry milk",
  tea: "Roast tea",
  soda: "Orange pop",
};
const products = (stands) =>
  stands.flatMap((s) =>
    s.kinds.map((kind, i) => ({
      id: `${s.letter}${i + 1}`,
      zone: s.name,
      kind,
      flavor:
        i !== s.kinds.indexOf(kind) || (kind === "tea" && s.letter === "C"),
      x: s.x + (s.w > s.d ? i - 1.5 : 0),
      z: s.z + (s.d > s.w ? i - 1.5 : 0),
      base: s.h,
      w: kind === "noodles" ? 0.46 : 0.37,
      h: kind === "milk" ? 0.63 : 0.45,
    })),
  );
// Counters keep their four gold pads. Service furniture and blocking stacks
// travel with the floor plan: different rooms may play different maps at once.
function layout(id, name, description, rows, positions, crates) {
  const stands = rows.map(([label, x, z, across], i) => ({
    ...STANDS[i],
    name: label,
    x,
    z,
    w: across ? 4.25 : 1.15,
    d: across ? 1.15 : 4.25,
  }));
  const fixtures = FIXTURES.map((f) =>
    positions[f.id]
      ? { ...f, x: positions[f.id][0], z: positions[f.id][1] }
      : f,
  );
  for (const [i, [x, z, w, d, h]] of crates.entries())
    fixtures.push({ id: `stack${i}`, x, z, w, d, h, stack: true });
  return makeShop(id, name, description, stands, fixtures);
}
function makeShop(id, name, description, stands, fixtures) {
  const props = products(stands);
  return {
    id,
    name,
    description,
    stands,
    fixtures,
    props,
    spawn: SHOP.spawn,
    solids: [...stands, ...fixtures],
    byId: (id) => props.find((p) => p.id === id),
  };
}
export const SHOPS = [
  makeShop(
    "mart",
    "Nite Mart",
    "Open center · watch the whole shop from the cold case.",
    STANDS,
    FIXTURES,
  ),
  layout(
    "lantern",
    "Lantern Lane",
    "Parallel stalls · slip across the lane when they pass.",
    [
      ["Ramen row", -3.27, -0.45, false],
      ["Tea stall", 0, -1.38, false],
      ["Sweets", 3.27, -0.45, false],
    ],
    { apples: [-2.27, 2.32], citrus: [2.33, 2.32] },
    [
      [-1.67, -2.45, 1.01, 1.22, 1.75],
      [1.67, 0.18, 1, 1.24, 1.75],
    ],
  ),
  layout(
    "polar",
    "Polar Depot",
    "Staggered rows · use the ice crates to break sightlines.",
    [
      ["Dispatch", -2.04, -3.27, true],
      ["Ice box", 2.04, -0.51, true],
      ["Dock", -1.98, 1.86, true],
    ],
    { apples: [3.7, -3.15], citrus: [-3.66, -0.59] },
    [
      [0.96, 1.82, 1.08, 1.15, 1.86],
      [-0.98, -0.5, 1.04, 1.15, 1.86],
      [1.06, -3.25, 1.13, 1.15, 1.86],
    ],
  ),
];
export const getShop = (id) => SHOPS.find((s) => s.id === id) ?? SHOPS[0];
export const { props: PROPS, byId } = SHOPS[0];
export const stockName = (p) =>
  p.flavor ? flavors[p.kind] : GOODS[p.kind].name;
