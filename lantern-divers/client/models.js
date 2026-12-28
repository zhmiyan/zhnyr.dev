import * as T from "./vendor/three.module.js";
export const CREW = ["#eab963", "#73cfe3", "#ea968e", "#b69be1"];
const shape = {
  stone: new T.DodecahedronGeometry(1, 0),
  twig: new T.CylinderGeometry(0.63, 1, 1, 5),
  box: new T.BoxGeometry(1, 1, 1),
  ball: new T.SphereGeometry(1, 12, 10),
  drum: new T.CylinderGeometry(1, 1, 1, 12),
  cone: new T.ConeGeometry(1, 1, 14),
  gem: new T.OctahedronGeometry(1),
  ring: new T.TorusGeometry(1, 0.065, 6, 28),
};
const palette = new Map();
function material(color, glow = false) {
  const key = color + glow;
  if (!palette.has(key))
    palette.set(
      key,
      glow
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshLambertMaterial({ color, flatShading: true }),
    );
  return palette.get(key);
}
export function piece(
  parent,
  k,
  color,
  at,
  size,
  rot = [0, 0, 0],
  glow = false,
) {
  const m = new T.Mesh(shape[k], material(color, glow));
  m.position.set(...at);
  m.scale.set(...size);
  m.rotation.set(...rot);
  parent.add(m);
  return m;
}
// Batch repeated planks, kelp and reef stones by geometry with per-instance colors, once per scene.
export function builder(scene) {
  const groups = new Map(),
    dummy = new T.Object3D();
  function add(k, c, p, s, r = [0, 0, 0], light = false) {
    const key = k + light;
    if (!groups.has(key))
      groups.set(key, {
        geo: shape[k],
        mat: material("#ffffff", light),
        matrices: [],
        colors: [],
      });
    dummy.position.set(...p);
    dummy.scale.set(...s);
    dummy.rotation.set(...r);
    dummy.updateMatrix();
    groups.get(key).colors.push(new T.Color(c));
    groups.get(key).matrices.push(dummy.matrix.clone());
  }
  function beam(c, a, b, width, light = false, shape = "drum") {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      delta = B.clone().sub(A),
      mid = A.clone().lerp(B, 0.5);
    const rot = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        delta.clone().normalize(),
      ),
    );
    add(
      shape,
      c,
      mid.toArray(),
      [width, delta.length(), width],
      [rot.x, rot.y, rot.z],
      light,
    );
  }
  function flush() {
    for (const { geo, mat, matrices, colors } of groups.values()) {
      const mesh = new T.InstancedMesh(geo, mat, matrices.length);
      matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, colors[i]);
      });
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
    groups.clear();
  }
  return { add, beam, flush };
}
// A small pressure suit. Static seams, brass, glass and shell share batches;
// shoulders and fins have their own rig. Forward is -Z.
export function diver(slot) {
  const group = new T.Group(),
    color = CREW[slot % 4],
    { add, beam, flush } = builder(group);
  const brass = "#efae51",
    copper = "#a85125",
    suit = "#102c45",
    rubber = "#0c1f2e",
    scarf = ["#f34d30", "#51cde6", "#ff95ab", "#bc9eff"][slot % 4];
  const side = [0, Math.PI / 2, 0],
    flat = [Math.PI / 2, 0, 0];
  add("ball", suit, [0, -0.12, 0], [0.295, 0.42, 0.255]);
  add("drum", rubber, [0, -0.29, 0], [0.32, 0.09, 0.267]);
  add("drum", color, [0, -0.26, 0], [0.325, 0.04, 0.269]);
  add("ball", copper, [0, 0.45, -0.03], [0.374, 0.362, 0.36]);
  add("ring", brass, [0, 0.45, -0.03], [0.37, 0.36, 0.37], flat);
  add("ring", brass, [0, 0.45, -0.03], [0.37, 0.36, 0.37], side);
  add("ball", "#0a4360", [0, 0.45, -0.31], [0.296, 0.25, 0.156]);
  add("ring", brass, [0, 0.45, -0.408], [0.253, 0.216, 0.23]);
  add("drum", rubber, [0, 0.797, -0.03], [0.139, 0.05, 0.135]);
  add("drum", brass, [0, 0.83, -0.03], [0.12, 0.04, 0.12]);
  add("drum", scarf, [0, 0.147, -0.02], [0.34, 0.117, 0.306]);
  const fins = [];
  for (const s of [-1, 1]) {
    const x = s * 0.38;
    add(
      "drum",
      brass,
      [s * 0.361, 0.45, -0.04],
      [0.127, 0.06, 0.127],
      [0, 0, Math.PI / 2],
    );
    add("ball", rubber, [s * 0.398, 0.45, -0.04], [0.025, 0.083, 0.083]);
    beam(rubber, [s * 0.33, 0.44, 0.07], [s * 0.29, 0.12, 0.28], 0.031);
    beam(brass, [s * 0.29, 0.12, 0.28], [s * 0.11, 0.15, 0.31], 0.032);
    add("drum", "#195366", [s * 0.104, -0.055, 0.278], [0.106, 0.53, 0.103]);
    add("ball", brass, [s * 0.104, 0.213, 0.278], [0.102, 0.074, 0.101]);
    for (const y of [-0.23, 0.071])
      add("drum", brass, [s * 0.104, y, 0.278], [0.113, 0.063, 0.112]);
    add(
      "ball",
      suit,
      [x, -0.068, -0.03],
      [0.128, 0.27, 0.127],
      [0.2, 0, s * 0.38],
    );
    add("ball", color, [s * 0.329, 0.064, -0.02], [0.13, 0.12, 0.125]);
    add("ball", rubber, [s * 0.488, -0.25, -0.155], [0.108, 0.123, 0.11]);
    const leg = new T.Group();
    group.add(leg);
    leg.position.set(0.15 * s, -0.33, 0);
    fins.push(leg);
    piece(leg, "ball", suit, [0, -0.19, 0.03], [0.109, 0.246, 0.121]);
    piece(leg, "drum", brass, [0, -0.31, 0.04], [0.11, 0.055, 0.12]);
    piece(
      leg,
      "box",
      color,
      [0, -0.419, 0.155],
      [0.2, 0.074, 0.49],
      [-0.28, 0, s * 0.08],
    );
  }
  add("ring", brass, [0.5, -0.32, -0.16], [0.095, 0.124, 0.09]);
  for (const y of [-0.39, -0.626])
    add("drum", brass, [0.5, y, -0.16], [0.138, 0.042, 0.14]);
  const glass = piece(
    group,
    "ball",
    "#ffe693",
    [0.5, -0.51, -0.16],
    [0.118, 0.143, 0.118],
    undefined,
    true,
  );
  const ribbon = piece(
    group,
    "box",
    scarf,
    [-0.262, 0.1, 0.322],
    [0.115, 0.036, 0.45],
    [0.32, -0.46, 0],
  );
  flush();
  return {
    group,
    fins,
    ribbon,
    paint(tint) {
      glass.material = material(tint || "#ffe693", true);
    },
  };
}
export function keepsake(form) {
  const g = new T.Group();
  if (form === "bell") {
    piece(g, "cone", "#ffbe53", [0, 0, 0], [0.43, 0.65, 0.43]);
    piece(g, "drum", "#fbd689", [0, -0.23, 0], [0.46, 0.12, 0.46]);
    piece(g, "ring", "#ffdc92", [0, 0.33, 0], [0.17, 0.2, 0.1]);
    piece(
      g,
      "ball",
      "#fff1b2",
      [0, -0.35, 0],
      [0.09, 0.1, 0.09],
      [0, 0, 0],
      true,
    );
  } else if (form === "compass") {
    piece(
      g,
      "drum",
      "#e7a85d",
      [0, 0, 0],
      [0.47, 0.19, 0.47],
      [Math.PI / 2, 0, 0],
    );
    piece(g, "ball", "#83d3c0", [0, 0, 0.12], [0.37, 0.37, 0.055]);
    piece(
      g,
      "gem",
      "#ffc67b",
      [0, 0.04, 0.2],
      [0.075, 0.33, 0.055],
      [0, 0, -0.36],
      true,
    );
    piece(g, "ring", "#e7a85d", [0, 0.48, 0], [0.14, 0.14, 0.1]);
  } else {
    piece(
      g,
      "gem",
      "#c49cfa",
      [0, 0, 0],
      [0.37, 0.6, 0.32],
      [0, 0, 0.16],
      true,
    );
    piece(g, "ring", "#ffdb80", [0, 0, 0], [0.57, 0.57, 0.4], [0.7, 0.22, 0]);
    piece(g, "ring", "#88ead4", [0, 0, 0], [0.5, 0.5, 0.3], [-0.55, 0.4, 0]);
  }
  return g;
}
