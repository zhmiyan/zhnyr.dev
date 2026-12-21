import {
  Group,
  Matrix4,
  Quaternion,
  Vector3,
  Euler,
  Color,
  MeshLambertMaterial,
  InstancedMesh,
  BoxGeometry,
  SphereGeometry,
  CylinderGeometry,
  ConeGeometry,
  DodecahedronGeometry,
} from 'three';
// Batch one moving part at a time. Geometry and lighting are shared for the entire stage.
export function workshop() {
  const shapes = {
    bead: new SphereGeometry(1, 8, 6),
    orb: new SphereGeometry(1, 20, 16),
    box: new BoxGeometry(),
    log: new CylinderGeometry(1, 1, 1, 12),
    cone: new ConeGeometry(1, 1, 12),
    rock: new DodecahedronGeometry(1, 0),
  };
  const paint = new MeshLambertMaterial();
  const up = new Vector3(0, 1, 0);
  function part(parent, panel, build, x = 0, y = 0, z = 0) {
    const node = new Group();
    parent.add(node);
    node.position.set(x, y, z);
    node.userData.panel = panel;
    const batches = new Map();
    const add = (type, c, v, q, s) => {
      if (!batches.has(type)) batches.set(type, []);
      batches.get(type).push([new Matrix4().compose(v, q, s), new Color(c)]);
    };
    const draw =
      (type) =>
      (c, x, y, z, w, h = w, d = w, rz = 0, rx = 0, ry = 0) =>
        add(
          type === 'orb' && Math.max(w, h, d) < 0.42 ? 'bead' : type,
          c,
          new Vector3(x, y, z),
          new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ')),
          new Vector3(w, h, d),
        );
    const rod = (c, a, b, r) => {
      const start = new Vector3(...a),
        end = new Vector3(...b),
        dir = end.clone().sub(start);
      add(
        'log',
        c,
        start.lerp(end, 0.5),
        new Quaternion().setFromUnitVectors(up, dir.clone().normalize()),
        new Vector3(r, dir.length(), r),
      );
    };
    build({
      orb: draw('orb'),
      box: draw('box'),
      log: draw('log'),
      cone: draw('cone'),
      rock: draw('rock'),
      rod,
    });
    for (const [type, batch] of batches) {
      const mesh = new InstancedMesh(shapes[type], paint, batch.length);
      batch.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      node.add(mesh);
    }
    return node;
  }
  return {
    part,
    dispose() {
      paint.dispose();
      Object.values(shapes).forEach((g) => g.dispose());
    },
  };
}
export function discard(node) {
  node.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
  });
  node.removeFromParent();
}
export function random(seed) {
  return () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
}
