import * as T from "./vendor/three.module.js";
export const CREW = ["#eab963", "#73cfe3", "#ea968e", "#b69be1"];
const shape = {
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
// Batch repeated planks, kelp and reef stones by geometry and color, once per scene.
export function builder(scene) {
  const groups = new Map(),
    dummy = new T.Object3D();
  function add(k, c, p, s, r = [0, 0, 0], light = false) {
    const key = k + c + light;
    if (!groups.has(key))
      groups.set(key, { geo: shape[k], mat: material(c, light), matrices: [] });
    dummy.position.set(...p);
    dummy.scale.set(...s);
    dummy.rotation.set(...r);
    dummy.updateMatrix();
    groups.get(key).matrices.push(dummy.matrix.clone());
  }
  function beam(c, a, b, width, light = false) {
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
      "drum",
      c,
      mid.toArray(),
      [width, delta.length(), width],
      [rot.x, rot.y, rot.z],
      light,
    );
  }
  function flush() {
    for (const { geo, mat, matrices } of groups.values()) {
      const mesh = new T.InstancedMesh(geo, mat, matrices.length);
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
    groups.clear();
  }
  return { add, beam, flush };
}
export function diver(slot) {
  const group = new T.Group(),
    color = CREW[slot % 4],
    bronze = "#ba7748",
    suit = "#264e5a";
  piece(group, "ball", suit, [0, -0.07, 0], [0.32, 0.46, 0.26]);
  piece(group, "drum", color, [0, -0.15, 0], [0.32, 0.15, 0.26]);
  piece(group, "ball", bronze, [0, 0.43, -0.03], [0.36, 0.34, 0.33]);
  piece(group, "ball", "#77ced2", [0, 0.46, -0.28], [0.25, 0.21, 0.105]);
  piece(group, "ring", "#f4cb7b", [0, 0.46, -0.36], [0.24, 0.21, 0.18]);
  piece(group, "drum", color, [0, 0.78, -0.035], [0.15, 0.075, 0.15]);
  piece(group, "drum", "#446c71", [0, 0.1, 0.29], [0.15, 0.63, 0.14]);
  piece(group, "drum", "#d9c780", [0, 0.1, 0.3], [0.16, 0.09, 0.15]);
  for (const sign of [-1, 1])
    piece(
      group,
      "ball",
      suit,
      [sign * 0.34, -0.13, -0.04],
      [0.12, 0.29, 0.12],
      [sign * 0.18, 0, sign * 0.22],
    );
  const fins = [-1, 1].map((s) =>
    piece(
      group,
      "box",
      color,
      [s * 0.18, -0.57, 0.17],
      [0.21, 0.095, 0.54],
      [-0.25, 0, s * 0.14],
    ),
  );
  const lamp = piece(
    group,
    "ball",
    "#ffda83",
    [0.38, -0.26, -0.18],
    [0.14, 0.16, 0.14],
    [0, 0, 0],
    true,
  );
  piece(group, "ring", bronze, [0.38, -0.12, -0.18], [0.105, 0.13, 0.05]);
  return { group, fins, lamp };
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
