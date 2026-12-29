import * as T from "three";
// Geometry and palette for a brass-and-enamel night railway. No external art or textures.
const geo = {
  box: new T.BoxGeometry(1, 1, 1),
  drum: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  bell: new T.CylinderGeometry(0.21, 0.5, 1, 12),
  cone: new T.ConeGeometry(0.5, 1, 5),
  orb: new T.IcosahedronGeometry(0.5, 1),
  gem: new T.OctahedronGeometry(0.5),
};
const materials = new Map();
export const palette = {
  coal: 0x183039,
  deep: 0x24414b,
  tile: 0x47666d,
  teal: 0x208d87,
  mint: 0x9df5ce,
  gold: 0xffce66,
  cream: 0xffe8ba,
  amber: 0xb56a36,
  ink: 0x332841,
  coral: 0xf78858,
};
export function mat(c, glow = false) {
  const id = String(c) + glow;
  if (!materials.has(id))
    materials.set(
      id,
      glow
        ? new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })
        : new T.MeshLambertMaterial({ color: c, flatShading: true }),
    );
  return materials.get(id);
}
export function part(g, k, c, x, y, z, w, h, d, lit = false) {
  const o = new T.Mesh(geo[k], mat(c, lit));
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  g.add(o);
  return o;
}
// Static pieces use instancing: hundreds of windows and sleepers do not mean hundreds of draws.
export function batch(scene) {
  const buckets = new Map(),
    dummy = new T.Object3D();
  function add(k, c, x, y, z, w, h, d, rz = 0, lit = false) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(0, 0, rz);
    dummy.updateMatrix();
    const key = k + ":" + c + ":" + lit;
    let row = buckets.get(key);
    if (!row) {
      row = { k, m: mat(c, lit), items: [] };
      buckets.set(key, row);
    }
    row.items.push(dummy.matrix.clone());
  }
  function finish() {
    for (const b of buckets.values()) {
      const m = new T.InstancedMesh(geo[b.k], b.m, b.items.length);
      b.items.forEach((v, i) => m.setMatrixAt(i, v));
      scene.add(m);
    }
  }
  return { add, finish };
}
export function label(
  parent,
  text,
  x,
  y,
  z,
  w,
  h,
  bg = "#1c4447",
  fg = "#ffdfa0",
) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 100;
  const a = c.getContext("2d");
  a.fillStyle = bg;
  a.fillRect(0, 0, 512, 100);
  a.strokeStyle = fg;
  a.lineWidth = 4;
  a.strokeRect(6, 6, 500, 88);
  a.fillStyle = fg;
  a.font = "bold 52px Georgia,serif";
  a.textAlign = "center";
  a.textBaseline = "middle";
  a.fillText(text, 256, 52, 475);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }),
  );
  sign.position.set(x, y, z);
  parent.add(sign);
  return sign;
}
export function makeKeeper() {
  const g = new T.Group(),
    body = new T.Group();
  g.add(body);
  const p = (...a) => part(body, ...a),
    C = palette;
  const feet = [-1, 1].map((a) =>
    p("box", C.coal, 0.135 * a, 0.14, 0.06, 0.2, 0.28, 0.3),
  );
  const coat = p("bell", C.teal, 0, 0.55, 0, 0.77, 0.67, 0.63);
  p("box", C.amber, -0.26, 0.5, -0.13, 0.28, 0.31, 0.25);
  p("drum", C.gold, 0, 0.8, 0, 0.5, 0.12, 0.47);
  p("orb", C.cream, 0, 1.11, 0.02, 0.72, 0.62, 0.64);
  for (const side of [-1, 1]) {
    const ear = p("cone", C.amber, side * 0.226, 1.42, 0, 0.26, 0.3, 0.25);
    ear.rotation.z = -side * 0.2;
    p("orb", C.coal, side * 0.133, 1.14, 0.303, 0.052, 0.08, 0.04);
  }
  p("gem", C.coral, 0, 1.035, 0.326, 0.1, 0.07, 0.05);
  p("drum", C.deep, 0, 1.35, -0.01, 0.65, 0.1, 0.55);
  p("box", C.deep, 0, 1.32, 0.239, 0.54, 0.065, 0.23);
  p("gem", C.gold, 0, 1.36, 0.285, 0.12, 0.12, 0.035, true);
  const arm = new T.Group();
  body.add(arm);
  arm.position.set(0.32, 0.74, 0.03);
  part(arm, "box", C.teal, 0, -0.13, 0, 0.23, 0.38, 0.23);
  part(arm, "box", C.cream, 0, -0.28, 0.07, 0.16, 0.16, 0.2);
  const fork = new T.Group();
  arm.add(fork);
  fork.position.set(0, -0.18, 0.2);
  fork.rotation.x = 0.75;
  part(fork, "box", C.amber, 0, 0.28, 0, 0.09, 0.6, 0.1);
  part(fork, "box", C.gold, 0, 0.57, 0, 0.36, 0.08, 0.1);
  for (const a of [-1, 1])
    part(fork, "box", C.gold, 0.14 * a, 0.78, 0, 0.07, 0.42, 0.09, true);
  p("box", C.teal, -0.31, 0.61, 0.045, 0.23, 0.37, 0.23).rotation.z = -0.22;
  const tail = p("orb", C.amber, 0, 0.52, -0.34, 0.17, 0.21, 0.65);
  tail.rotation.x = -0.47;
  const note = p("gem", C.gold, -0.55, 1.18, 0.08, 0.29, 0.44, 0.29, true);
  const hats = {};
  for (const id of [
    "scarf",
    "helm",
    "medic",
    "moon",
    "star",
    "wrench",
    "plume",
    "postcap",
    "sprout",
    "visor",
    "prism",
  ]) {
    const accessory = new T.Group();
    body.add(accessory);
    accessory.visible = false;
    hats[id] = accessory;
  }
  part(hats.scarf, "box", C.coral, 0, 0.84, -0.5, 0.23, 0.11, 1.04).rotation.y =
    -0.4;
  part(hats.helm, "bell", 0x926aba, 0, 1.48, 0, 0.83, 0.32, 0.76);
  part(hats.helm, "box", C.gold, 0, 1.67, 0, 0.1, 0.17, 0.5);
  part(hats.medic, "drum", C.cream, 0, 1.47, 0, 0.69, 0.2, 0.61);
  for (const side of [0, 1])
    part(
      hats.medic,
      "box",
      0xef4f6d,
      0,
      1.58,
      0,
      side ? 0.11 : 0.41,
      0.035,
      side ? 0.41 : 0.11,
      true,
    );
  part(hats.moon, "cone", 0x3f467e, 0, 1.66, 0, 0.79, 0.76, 0.73).rotation.z =
    0.18;
  part(hats.moon, "gem", C.gold, -0.065, 2.03, 0, 0.2, 0.26, 0.2, true);
  // A night-sky cape and a four-point, luminous compass rose.
  const star = hats.star;
  part(star, "bell", 0x454584, 0, 0.61, -0.36, 0.94, 0.69, 0.28).rotation.x =
    0.45;
  part(star, "drum", 0x454584, 0, 1.44, 0, 0.75, 0.16, 0.67);
  part(star, "gem", C.gold, 0, 1.71, 0, 0.23, 0.74, 0.23, true);
  part(star, "gem", C.gold, 0, 1.71, 0, 1.08, 0.22, 0.23, true);
  part(star, "gem", C.cream, 0, 1.71, 0, 0.37, 0.37, 0.36, true);
  // Copper goggles and a spanner slung diagonally over the right shoulder.
  const wrench = hats.wrench;
  part(wrench, "orb", C.amber, 0, 1.43, -0.02, 0.86, 0.51, 0.78);
  part(wrench, "drum", C.coal, 0, 1.47, 0, 0.9, 0.12, 0.8);
  part(wrench, "box", C.tile, 0.27, 0.99, -0.37, 0.14, 1.19, 0.14).rotation.z =
    -0.61;
  part(wrench, "box", C.cream, 0.59, 1.44, -0.37, 0.4, 0.12, 0.16).rotation.z =
    -0.61;
  for (const side of [-1, 1]) {
    part(
      wrench,
      "drum",
      C.gold,
      side * 0.19,
      1.49,
      0.35,
      0.32,
      0.14,
      0.32,
    ).rotation.x = 1.25;
    part(
      wrench,
      "drum",
      C.mint,
      side * 0.19,
      1.52,
      0.42,
      0.22,
      0.05,
      0.22,
      true,
    ).rotation.x = 1.25;
    part(
      wrench,
      "box",
      C.cream,
      0.64 + side * 0.12,
      1.52 - side * 0.08,
      -0.37,
      0.11,
      0.25,
      0.16,
    ).rotation.z = -0.61;
  }
  const visor = hats.visor,
    prism = hats.prism;
  part(visor, "drum", 0x754036, 0, 1.49, 0, 1.07, 0.27, 0.93);
  part(visor, "drum", 0xe39233, 0, 1.65, 0, 0.98, 0.11, 0.95);
  part(visor, "box", 0xffc667, 0, 1.43, 0.35, 1.06, 0.08, 0.67);
  part(visor, "box", 0x4d3026, -0.29, 0.67, -0.34, 0.52, 0.6, 0.27);
  part(prism, "drum", 0x522b7a, 0, 1.46, 0, 1.12, 0.15, 0.97);
  part(prism, "cone", 0x8543c3, 0, 1.78, 0, 0.82, 0.72, 0.8).rotation.z = -0.26;
  part(prism, "gem", 0xb9efff, 0.12, 2.14, 0, 0.19, 0.27, 0.19, true);
  for (const side of [-1, 1]) {
    part(visor, "orb", 0x43302a, side * 0.22, 1.57, 0.46, 0.43, 0.37, 0.18);
    part(
      visor,
      "orb",
      0x8beafe,
      side * 0.22,
      1.58,
      0.51,
      0.31,
      0.26,
      0.15,
      true,
    );
    part(
      prism,
      "gem",
      0xffbeef,
      side * 0.28,
      1.51,
      0.4,
      0.13,
      0.25,
      0.17,
      true,
    );
    part(
      prism,
      "box",
      0xb693fa,
      side * 0.17,
      0.8,
      -0.41,
      0.17,
      0.08,
      0.83,
    ).rotation.y = -side * 0.26;
  }
  const sprout = hats.sprout;
  part(sprout, "drum", 0x236056, 0, 1.46, 0, 1.12, 0.11, 0.95);
  part(sprout, "bell", 0x83a451, 0, 1.65, 0, 0.85, 0.37, 0.72);
  for (const side of [-1, 1])
    part(
      sprout,
      "orb",
      side < 0 ? 0xe1f675 : 0x95d861,
      side * 0.15,
      1.94,
      0.05,
      0.18,
      0.47,
      0.17,
      true,
    ).rotation.z = -side * 0.88;
  part(sprout, "gem", 0xffed84, 0, 1.54, 0.44, 0.22, 0.28, 0.1, true);
  const cap = hats.postcap;
  part(cap, "drum", 0x143953, 0, 1.53, 0, 0.96, 0.24, 0.88);
  part(cap, "drum", 0x6ad8ee, 0, 1.68, 0, 1.04, 0.12, 0.92);
  part(cap, "box", 0x21547c, 0, 1.45, 0.39, 0.74, 0.075, 0.43);
  part(cap, "box", C.cream, 0, 1.58, 0.454, 0.29, 0.17, 0.025, true);
  part(cap, "gem", 0xd8425a, 0, 1.58, 0.48, 0.085, 0.085, 0.06, true);
  part(cap, "box", 0x874130, -0.29, 0.64, -0.29, 0.5, 0.46, 0.26);
  part(cap, "box", C.amber, -0.29, 0.77, -0.43, 0.53, 0.22, 0.09);
  part(cap, "box", C.gold, -0.29, 0.65, -0.48, 0.08, 0.12, 0.04, true);
  const plume = hats.plume;
  part(plume, "drum", 0x4f2038, 0, 1.47, -0.02, 1.1, 0.1, 0.92);
  part(plume, "drum", 0x87274b, 0, 1.59, -0.04, 0.76, 0.22, 0.72);
  part(plume, "drum", C.gold, 0, 1.53, -0.04, 0.78, 0.055, 0.72, true);
  part(
    plume,
    "gem",
    C.cream,
    0.38,
    1.84,
    -0.07,
    0.2,
    0.84,
    0.22,
    true,
  ).rotation.z = -0.61;
  part(
    plume,
    "gem",
    0xff7d9c,
    0.48,
    1.73,
    -0.08,
    0.2,
    0.64,
    0.22,
    true,
  ).rotation.z = -1.02;
  let current;
  function dress(uniform) {
    if (current === uniform) return;
    current = uniform;
    coat.material = mat(uniform.color);
    for (const [id, accessory] of Object.entries(hats))
      accessory.visible = id === uniform.costume;
  }
  return { g, body, arm, feet, note, tail, coat, hats, dress };
}
export function makeMoth() {
  const g = new T.Group(),
    body = new T.Group();
  g.add(body);
  part(body, "orb", palette.ink, 0, 0, 0, 0.38, 0.52, 0.62);
  part(body, "gem", 0xff9879, 0, 0.04, 0.24, 0.21, 0.2, 0.16, true);
  const wings = [-1, 1].map((sign) => {
    const pivot = new T.Group();
    body.add(pivot);
    part(
      pivot,
      "gem",
      0x77638e,
      sign * 0.36,
      0.09,
      -0.05,
      0.77,
      0.49,
      0.4,
    ).rotation.z = sign * 0.36;
    part(
      pivot,
      "gem",
      0xffb993,
      sign * 0.43,
      0.12,
      0.065,
      0.18,
      0.17,
      0.13,
      true,
    );
    part(pivot, "gem", 0x55445f, sign * 0.27, -0.11, -0.18, 0.55, 0.34, 0.39);
    return pivot;
  });
  const tell = new T.Group();
  g.add(tell);
  const target = hoop(0xff7155, 0.105),
    timer = hoop(0xffc2a8, 0.075);
  tell.add(target, timer);
  const rails = [-1, 1].map((side) =>
    part(tell, "box", 0xff7155, side, 0, 0, 0.07, 0.02, 1, true),
  );
  const crown = new T.Group();
  body.add(crown);
  for (const i of [-1, 0, 1])
    part(
      crown,
      "cone",
      palette.gold,
      i * 0.15,
      0.36,
      0,
      0.21,
      i ? 0.28 : 0.42,
      0.16,
      true,
    );
  part(crown, "drum", palette.amber, 0, 0.25, 0, 0.45, 0.08, 0.38);
  const mask = new T.Group();
  body.add(mask);
  // Fanned, porcelain half-mask with two dark eye slots.
  for (const side of [-1, 1]) {
    const cheek = part(
      mask,
      "orb",
      palette.cream,
      0.133 * side,
      0.06,
      0.285,
      0.38,
      0.24,
      0.15,
      true,
    );
    cheek.rotation.z = side * 0.28;
    part(
      mask,
      "gem",
      palette.coal,
      0.14 * side,
      0.077,
      0.367,
      0.155,
      0.075,
      0.038,
    ).rotation.z = side * 0.28;
    part(
      mask,
      "gem",
      palette.gold,
      0.28 * side,
      0.18,
      0.26,
      0.12,
      0.35,
      0.1,
      true,
    ).rotation.z = -side * 0.68;
  }
  part(mask, "gem", 0xff4776, 0, 0.025, 0.37, 0.11, 0.23, 0.08, true);
  return { g, body, wings, tell, target, timer, rails, crown, mask };
}
export function hoop(c, width = 0.055, inner = 1, end = 2 * Math.PI) {
  const o = new T.Mesh(
    new T.RingGeometry(inner - width, inner, 80, 1, 0, end),
    mat(c, true),
  );
  o.rotation.x = -Math.PI / 2;
  return o;
}
export function makeTram() {
  const g = new T.Group(),
    p = (...a) => part(g, ...a),
    c = palette;
  p("box", c.coal, 0, 0.43, 0, 7.6, 0.5, 1.6);
  const body = p("box", 0xc96337, 0, 1.1, 0, 7.8, 1.15, 1.8);
  p("box", c.cream, 0, 1.79, 0, 7.82, 0.78, 1.78);
  const roof = p("box", 0x286e67, 0, 2.23, 0, 8.0, 0.23, 1.95);
  for (let x = -3.1; x <= 3.1; x += 0.78)
    p("box", 0xf7ba64, x, 1.78, 0.908, 0.59, 0.5, 0.035, true);
  p("box", c.teal, 0, 1.1, 0.94, 1.04, 1.7, 0.05);
  p("box", c.ink, 0, 1.1, 0.98, 0.05, 1.6, 0.03);
  p("box", c.gold, 0, 0.72, 0.93, 7.8, 0.07, 0.04, true);
  for (const x of [-3.94, 3.94])
    p("orb", c.gold, x, 0.99, 0.45, 0.2, 0.23, 0.23, true);
  g.paint = (scheme) => {
    body.material = mat(scheme?.body ?? 0xc96337);
    roof.material = mat(scheme?.roof ?? 0x286e67);
  };
  label(g, "LAST SERVICE", 0, 2.1, 0.985, 1.92, 0.29);
  return g;
}

// A single rider per platform. Reuse its meshes and shared palette on the next stop.
export function makePassenger() {
  const g = new T.Group(),
    p = (...args) => part(g, ...args),
    C = palette;
  const fur = [p("orb", C.cream, 0, 0.28, 0, 0.51, 0.48, 0.53)],
    head = p("orb", C.cream, 0, 0.61, 0.1, 0.76, 0.6, 0.61);
  fur.push(head);
  const bib = p("drum", C.coral, 0, 0.38, 0, 0.53, 0.13, 0.55, true),
    tail = p("orb", C.cream, 0.31, 0.37, -0.22, 0.13, 0.57, 0.17);
  fur.push(tail);
  p("gem", C.gold, 0, 0.35, 0.29, 0.115, 0.15, 0.08, true);
  for (const side of [-1, 1]) {
    const ear = p("cone", C.cream, side * 0.235, 0.9, 0.06, 0.26, 0.3, 0.22);
    ear.rotation.z = -side * 0.2;
    fur.push(ear);
    p("orb", C.ink, side * 0.136, 0.7, 0.36, 0.066, 0.1, 0.064, true);
    p("orb", C.cream, side * 0.12, 0.13, 0.2, 0.18, 0.17, 0.18);
  }
  p("gem", C.coral, 0, 0.606, 0.41, 0.09, 0.067, 0.06, true);
  let current;
  function dress(pet) {
    if (current === pet) return;
    current = pet;
    for (const o of fur) o.material = mat(pet.coat);
    bib.material = mat(pet.bib, true);
  }
  return { g, head, bib, tail, dress };
}
