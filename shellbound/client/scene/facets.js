import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  MeshBasicMaterial,
  Mesh,
  DoubleSide,
} from 'three';
import { shards } from '../../content/grotto.js';
// One shared cut per color; hand-set facet highlights stay distinct even on a dim phone.
function cut(k) {
  const { color, shade } = shards[k];
  const pos = [],
    rgb = [];
  const face = (a, b, c, tint) => {
    pos.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) rgb.push(tint.r, tint.g, tint.b);
  };
  const light = new Color(color),
    dark = new Color(shade),
    white = new Color(0xffffff);
  const sides = { j: 8, r: 4, s: 3, a: 4 }[k],
    offset = k === 'a' ? Math.PI / 4 : k === 'j' ? Math.PI / 8 : 0;
  const rim = [],
    inside = [];
  for (let i = 0; i < sides; i++) {
    const theta = (i * 2 * Math.PI) / sides + offset,
      r = k === 'a' ? 0.471 : k === 'r' ? 0.46 : k === 's' ? 0.485 : 0.397;
    const x = -Math.sin(theta) * r,
      y = Math.cos(theta) * r;
    rim.push([x, y + (k === 's' ? -0.041 : 0), 0]);
    inside.push([x * 0.603 - 0.013, y * 0.603 + (k === 's' ? -0.027 : 0.024), 0.154]);
  }
  for (let i = 0; i < sides; i++) {
    const n = (i + 1) % sides,
      a = rim[i],
      b = rim[n],
      c = inside[n],
      d = inside[i],
      upper = (a[1] + b[1]) * 0.5 - (a[0] + b[0]) * 0.27;
    const base =
      upper > 0 ? light.clone().lerp(white, 0.22 + upper * 0.67) : dark.clone().lerp(light, 0.238);
    face(a, b, c, base);
    face(a, c, d, upper > 0 ? light : dark);
    face(d, c, [0, 0.012, 0.185], light.clone().lerp(white, i % 2 ? 0.061 : 0.154));
    const lower = (p) => [p[0], p[1] - 0.059, -0.108];
    face(a, b, lower(a), dark);
    face(lower(a), b, lower(b), dark);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
  return g;
}
export function facets() {
  const shapes = Object.fromEntries(Object.keys(shards).map((k) => [k, cut(k)]));
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  return {
    jewel(k) {
      return new Mesh(shapes[k.toLowerCase()], material);
    },
    dispose() {
      for (const g of Object.values(shapes)) g.dispose();
      material.dispose();
    },
  };
}
