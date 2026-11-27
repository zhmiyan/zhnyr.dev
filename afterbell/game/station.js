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
export const forks = {
  stride: { title: "Spring heels", detail: "Dash recharges twice as fast." },
  sweep: { title: "Choir fork", detail: "A wider swing reaches more moths." },
};
export const limit = (v, l, h) => Math.max(l, Math.min(h, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
