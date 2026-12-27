import * as T from '../vendor/three.module.js';

// Combine flat-shaded parts into one draw per static group. Parts use full widths for boxes,
// radii for round forms. Templates never leave CPU memory.
const forms = {
  oval: new T.IcosahedronGeometry(1, 1),
  stone: new T.DodecahedronGeometry(1),
  bud: new T.IcosahedronGeometry(1),
  box: new T.BoxGeometry(),
  cone: new T.ConeGeometry(1, 1, 8),
  pole: new T.CylinderGeometry(1, 1, 1, 10),
  skirt: new T.CylinderGeometry(0.63, 1, 1, 12),
  disc: new T.CylinderGeometry(0.98, 1, 1, 20),
};
for (const [id, g] of Object.entries(forms)) if (g.index) forms[id] = g.toNonIndexed();
export const matte = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
const colors = new Map();
const c = (v) => {
  if (v.isColor) return v;
  if (!colors.has(v)) colors.set(v, new T.Color(v));
  return colors.get(v);
};
export class Shapes {
  pos = [];
  rgb = [];
  point(x, y, z, tint) {
    const { r, g, b } = c(tint);
    this.pos.push(x, y, z);
    this.rgb.push(r, g, b);
  }
  add(form, tint, x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    const color = c(tint),
      a = forms[form].attributes.position.array;
    const e = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(rx, ry, rz))
      .scale(new T.Vector3(w, h, d)).elements;
    for (let i = 0; i < a.length; i += 3) {
      const u = a[i],
        v = a[i + 1],
        s = a[i + 2];
      this.pos.push(
        x + e[0] * u + e[4] * v + e[8] * s,
        y + e[1] * u + e[5] * v + e[9] * s,
        z + e[2] * u + e[6] * v + e[10] * s,
      );
      this.rgb.push(color.r, color.g, color.b);
    }
    return this;
  }
  mesh(material = matte) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return new T.Mesh(g, material);
  }
}
export function dispose(group) {
  group.traverse((obj) => obj.geometry?.dispose());
  group.removeFromParent();
}
