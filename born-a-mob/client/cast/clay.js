import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const sides = [-1, 1];
export const ink = 0x19132d, gold = 0xffbc31, honey = 0xffeb88, white = 0xfffbe7;
export const coral = 0xff414a, wine = 0x891f43, plum = 0x41234b, rose = 0xff7692;
export const sat = n => Math.max(0, Math.min(1, n));
export const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

export function group(parent, name, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// Bake paint and transforms into one indexed draw per movable piece. Each mould
// is built just once per theatre (even the ragdolls use the living meshes).
function mould(sculpt) {
  const positions = [], normals = [], colors = [], indices = [];
  const mat = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
  const v = new T.Vector3(), n = new T.Matrix3(), paint = new T.Color();
  function add(g, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ax = 0, ay = 0, az = 0) {
    const base = positions.length / 3;
    mat.makeRotationFromQuaternion(q.setFromEuler(e.set(ax, ay, az))).scale(v.set(sx, sy, sz)).setPosition(x, y, z);
    n.getNormalMatrix(mat);
    const { position, normal } = g.attributes;
    const ramp = Array.isArray(color);
    if (ramp) g.computeBoundingBox();
    const bottom = new T.Color(ramp ? color[0] : color), top = ramp && new T.Color(color[1]);
    for (let i = 0; i < position.count; ++i) {
      v.fromBufferAttribute(position, i).applyMatrix4(mat).toArray(positions, positions.length);
      v.fromBufferAttribute(normal, i).applyNormalMatrix(n).toArray(normals, normals.length);
      if (ramp) {
        const { min, max } = g.boundingBox;
        paint.lerpColors(bottom, top, (position.getY(i) - min.y) / (max.y - min.y || 1));
      } else paint.copy(bottom);
      paint.toArray(colors, colors.length);
    }
    for (let i = 0; i < (g.index?.count ?? position.count); i++) indices.push(base + (g.index ? g.index.getX(i) : i));
  }
  const sculptor = {
    add,
    ball: (...args) => add(new T.SphereGeometry(1, 12, 8), ...args),
    bead: (...args) => add(new T.SphereGeometry(1, 8, 5), ...args),
    gem: (...args) => add(new T.OctahedronGeometry(), ...args),
    box: (...args) => add(new RoundedBoxGeometry(1, 1, 1, 1, 0.21), ...args),
    drum: (c, x, y, z, rt, rb, h, ...angles) => add(new T.CylinderGeometry(rt, rb, h, 12), c, x, y, z, 1, 1, 1, ...angles),
    rim: (c, x, y, z, r, width, tilt = 0) => add(new T.TorusGeometry(r, width, 6, 24), c, x, y, z, 1, 1, 1, Math.PI / 2 + tilt),
    line: (c, r, points) => add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * 3, r, 6), c),
    cut(c, points, depth, ...args) {
      const shape = new T.Shape(points.map(p => new T.Vector2(...p)));
      const bevel = Math.min(0.025, depth * 0.32);
      add(new T.ExtrudeGeometry(shape, { depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 })
        .translate(0, 0, -depth / 2), c, ...args);
    },
  };
  sculpt(sculptor);
  const g = new T.BufferGeometry();
  for (const [key, data] of [['position', positions], ['normal', normals], ['color', colors]]) {
    g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
  }
  g.setIndex(indices);
  g.computeBoundingSphere();
  return g;
}

export function workshop() {
  const moulds = new Map();
  const materials = {
    enamel: new T.MeshPhongMaterial({ vertexColors: true, specular: 0x403652, shininess: 24 }),
    dew: new T.MeshPhongMaterial({ vertexColors: true, emissive: 0x003029, specular: 0x76eedd, shininess: 48 }),
    flat: new T.MeshBasicMaterial({ vertexColors: true }),
    flash: new T.MeshBasicMaterial({ color: 0xfff6cf }),
  };
  function piece(parent, key, sculpt, finish = 'enamel') {
    if (!moulds.has(key)) moulds.set(key, mould(sculpt));
    const mesh = new T.Mesh(moulds.get(key), materials[finish]);
    mesh.name = key;
    parent.add(mesh);
    return mesh;
  }
  function dispose() {
    for (const g of moulds.values()) g.dispose();
    for (const m of Object.values(materials)) m.dispose();
    moulds.clear();
  }
  return { piece, materials, dispose };
}
