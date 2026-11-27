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
    z: -3.7,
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
export const PROPS = STANDS.flatMap((s) =>
  s.kinds.map((kind, i) => ({
    id: `${s.letter}${i + 1}`,
    zone: s.name,
    kind,
    x: s.x + (s.w > s.d ? i - 1.5 : 0),
    z: s.z + (s.d > s.w ? i - 1.5 : 0),
    base: s.h,
    w: kind === "noodles" ? 0.56 : 0.43,
    h: kind === "milk" ? 0.79 : 0.53,
  })),
);
export const byId = (id) => PROPS.find((p) => p.id === id);
