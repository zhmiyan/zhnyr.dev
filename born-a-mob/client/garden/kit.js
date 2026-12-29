import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Material swatches, in story order: Mossgate / Ember Vault / Moonkeep.
const colors = {
  lawn: [0x549769, 0x714951, 0x48588a],
  sun: [0x96be62, 0xa46b56, 0x737bb3],
  shade: [0x25635b, 0x472e43, 0x2b335f],
  deep: [0x123f45, 0x291e33, 0x191e43],
  worn: [0x88a279, 0x986359, 0x67699c],
  fleck: [0xb5cd75, 0xca855a, 0x90a2cf],
  grout: [0x2a4053, 0x382738, 0x222043],
  stone: [0x708398, 0x625062, 0x66618f],
  cap: [0xa3b5af, 0xa8806a, 0xb0a6d3],
  brass: [0xc0833d, 0xb55930, 0xba85a5],
  gilt: [0xffd67d, 0xffb048, 0xffdc9a],
  rune: [0xa0f1b6, 0xff6a28, 0x80d6ff],
  well: [0x153669, 0x700d27, 0x2f145a],
  magic: [0x31bdcb, 0xff4b15, 0x8561ff],
  moss: [0x80b742, 0x9d4231, 0x557ac8],
  ivy: [0x337c4a, 0x642e3b, 0x454783],
  bark: [0x75483d, 0x512c3a, 0x443361],
  cedar: [0x205349, 0x422033, 0x283968],
  pine: [0x258760, 0x7c3038, 0x3d559c],
  mint: [0x48ac69, 0xb04a2d, 0x5495bc],
  lime: [0x90bd46, 0xe5722d, 0x9c87d9],
  blossom: [0xff98a6, 0xffb754, 0xd789eb],
  ivory: [0xffedc0, 0xffb05b, 0xe5ecff],
  roof: [0xd65545, 0x4e3946, 0x433892],
  tile: [0xff8359, 0x865854, 0x8664d9],
  lamp: [0xffcb59, 0xff671d, 0x8ae5ff],
  silk: [0x215ca5, 0xb72836, 0x6730b1],
};
for (const key in colors) colors[key] = colors[key].map(rgb => new THREE.Color(rgb));

export const TAU = 2 * Math.PI;

export function circle(n, offset = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = offset + TAU * i / n;
    return [Math.sin(a), Math.cos(a)];
  });
}

export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Positions are shared across all three chapters. Only the color buffer is
// refreshed at a chapter boundary, never in the animation loop.
export class Batch {
  positions = [];
  indices = [];
  constructor(chapter) {
    this.chapter = chapter;
    this.tints = chapter == null ? [[], [], []] : [[]];
  }

  point(x, y, z, key, light = 1, blend = key, weight = 0) {
    const id = this.positions.length / 3;
    this.positions.push(x, y, z);
    for (let i = 0; i < this.tints.length; i++) {
      const j = this.chapter ?? i;
      const a = colors[key][j], b = colors[blend][j];
      this.tints[i].push(
        (a.r + (b.r - a.r) * weight) * light,
        (a.g + (b.g - a.g) * weight) * light,
        (a.b + (b.b - a.b) * weight) * light,
      );
    }
    return id;
  }

  quad(a, b, c, d) {
    this.indices.push(a, b, c, a, c, d);
  }

  // Local +Z points away from the arena when yaw is the polar angle.
  place(x, y, z, yaw, draw, pitch = 0, scale = 1) {
    const p = this.positions, first = p.length;
    draw();
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const sp = Math.sin(pitch), cp = Math.cos(pitch);
    for (let i = first; i < p.length; i += 3) {
      const u = p[i], v = p[i + 2] * cp + p[i + 1] * sp;
      p[i] = x + scale * (c * u + s * v);
      p[i + 1] = y + scale * (p[i + 1] * cp - p[i + 2] * sp);
      p[i + 2] = z + scale * (c * v - s * u);
    }
  }

  band(inner, outer, y, key, light = 1, n = 160) {
    const start = this.positions.length / 3;
    for (const [x, z] of circle(n)) {
      const k = this.point(x * inner, y, z * inner, key, light);
      this.point(x * outer, y, z * outer, key, light);
      const j = k + 2 === start + n * 2 ? start : k + 2;
      this.quad(k, k + 1, j + 1, j);
    }
  }

  // A stack of contours: [height, x radius, z radius, pigment, value].
  loft(outline, levels) {
    const n = outline.length;
    let top;
    for (const [y, w, d, key, light] of levels) {
      const start = this.positions.length / 3;
      for (const [x, z] of outline) this.point(x * w, y, z * d, key, light);
      if (top !== undefined) {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          this.quad(top + i, top + j, start + j, start + i);
        }
      }
      top = start;
    }
    for (let i = 1; i < n - 1; i++) this.indices.push(top, top + i, top + i + 1);
  }

  block(x, y, z, width, h, depth, key, bevel = 0.06, light = 1, yaw = 0) {
    const w = width / 2, d = depth / 2;
    const b = Math.min(bevel, h * 0.48, w * 0.4, d * 0.4);
    const u = 1 - b / w, v = 1 - b / d;
    const corners = [[-u, 1], [u, 1], [1, v], [1, -v], [u, -1], [-u, -1], [-1, -v], [-1, v]];
    this.place(x, y, z, yaw, () => this.loft(corners, [
      [0, w, d, key, light * 0.54], [h - b, w, d, key, light * 0.92],
      [h, w - b, d - b, key, light * 1.08],
    ]));
  }

  // Staggered rings instead of UV spheres: fewer faces and dappled crowns.
  puff(x, y, z, w, h, d, key, light = 1, yaw = 0, n = 5) {
    const apex = this.point(x - 0.08 * w, y + h, z, key, light * 1.24);
    const root = this.point(x, y - h, z, key, light * 0.38);
    for (let i = 0; i < n; i++) {
      const a = yaw + i * TAU / n, b = a + Math.PI / n;
      const k = this.point(x + w * Math.sin(a), y - h * 0.29, z + d * Math.cos(a), key, light * 0.63);
      this.point(x + w * Math.sin(b) * 0.89, y + h * 0.54, z + d * Math.cos(b) * 0.89, key, light);
      const j = i + 1 === n ? root + 1 : k + 2;
      this.indices.push(k, j, k + 1, k + 1, j, j + 1, k + 1, j + 1, apex, root, j, k);
    }
  }

  bake() {
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(this.indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    this.tints.forEach((array, i) => {
      const key = this.chapter == null ? `chapter${i}` : 'color';
      geometry.setAttribute(key, new THREE.Float32BufferAttribute(array, 3));
    });
    return geometry;
  }
}

export function combine(...parts) {
  const geometry = parts.length === 1 ? parts[0].bake() : mergeGeometries(parts.map(p => p.bake()));
  geometry.computeVertexNormals();
  if (geometry.hasAttribute('color')) return { geometry };
  const tints = [0, 1, 2].map(i => {
    const key = `chapter${i}`;
    const { array } = geometry.attributes[key];
    geometry.deleteAttribute(key);
    return array;
  });
  geometry.setAttribute('color', new THREE.BufferAttribute(tints[0].slice(), 3));
  return { geometry, tints };
}
