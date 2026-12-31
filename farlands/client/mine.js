import * as T from '../vendor/three.module.js';
import { Shapes } from './shapes.js';
import { height, random } from '../world/terrain.js';
import { basin, walls, obstructed, radiusAt } from '../world/starfall.js';
const iron = '#30334c',
  rim = '#ad7562',
  oak = '#814732',
  honey = '#e8a34a',
  gold = '#ffca60',
  rope = '#503440',
  lit = '#fff8ba',
  ink = '#31293c';
const pairs = [-1, 1];
// Flat faces are batched. Only the wheel, a few reflected glints and seam lights move.
const plank = (s, c, x, y, z, w, h, d, rz = 0, rx = 0) =>
  s.add('box', c, x, y, z, w, h, d, rx, 0, rz);
function lantern(base, glow, x, y, z, r = 0.17) {
  glow.add('pole', lit, x, y, z, r, 2.37 * r, r);
  for (const sign of pairs)
    base.add('disc', iron, x, y + sign * 1.26 * r, z, r * 1.27, r * 0.31, r * 1.27);
  base.add('cone', honey, x, y + 1.7 * r, z, r * 1.19, r * 0.91, r * 1.19);
  for (const k of pairs) plank(base, oak, x + k * r, y, z, 0.035, r * 2.35, 0.04);
}
function crystal(s, color, x, y, z, r, h, tilt) {
  const top = [x + tilt, y + h, z - 0.06],
    low = [],
    high = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.24;
    low.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]);
    high.push([x + Math.cos(a) * r * 0.85 + tilt * 0.71, y + h * 0.73, z + Math.sin(a) * r * 0.85]);
  }
  const face = (a, b, c, tint) => {
    for (const p of [a, b, c]) s.point(...p, tint);
  };
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6,
      col = new T.Color(color),
      shade = col.clone().multiplyScalar([0.46, 0.8, 0.35, 0.7, 0.33, 0.62][i]);
    face(low[i], low[j], high[j], shade);
    face(low[i], high[j], high[i], i === 1 ? col : shade);
    face(
      high[i],
      high[j],
      top,
      col.clone().lerp(new T.Color('#fffddd'), i === 1 ? 0.85 : i % 2 ? 0.16 : 0.48),
    );
  }
}
function outcrop(base, glow, site, item, rng) {
  const { x, z } = site,
    y = height(x, z);
  base.add('stone', '#403950', x, y + 0.24, z, 1.39, 0.68, 1.26);
  for (let i = 0; i < 11; i++) {
    const a = i * 0.571,
      u = x + 1.03 * Math.cos(a),
      v = z + 1.03 * Math.sin(a);
    base.add(
      'stone',
      i % 2 ? '#615477' : '#514b6a',
      u,
      y + 0.22,
      v,
      0.37,
      0.31 + rng() * 0.25,
      0.36,
    );
    if (i % 2)
      crystal(glow, item.color, u, y + 0.26, v, 0.13, 0.52 + rng() * 0.42, 0.3 * Math.cos(a));
  }
  crystal(glow, item.color, x, y + 0.56, z - 0.14, 0.56, 2.36, 0.17);
  for (const k of pairs) {
    crystal(glow, item.color, x + k * 0.58, y + 0.54, z + 0.12, 0.34, 1.34 + k * 0.23, k * 0.44);
    crystal(glow, item.color, x + k * 0.23, y + 0.49, z + 0.62, 0.19, 0.84, k * 0.18);
  }
}
function drift(base, glow) {
  const [x, z] = walls[6],
    y = height(x, z);
  base
    .add('stone', '#514765', x, y + 0.76, z - 0.48, 2.2, 2.5, 1.32)
    .add('oval', '#191c33', x, y + 0.61, z + 0.31, 1.47, 2.02, 0.62);
  for (const k of pairs) {
    plank(base, oak, x + 1.21 * k, y + 1.21, z + 0.84, 0.34, 2.91, 0.43);
    plank(base, rim, x + 0.96 * k, y + 2.02, z + 1.07, 0.184, 1.09, 0.19, k * 0.72);
    for (const h of [0.31, 1.21, 2.44])
      plank(base, iron, x + 1.21 * k, y + h, z + 0.84, 0.362, 0.15, 0.458);
    lantern(base, glow, x + 1.41 * k, y + 1.84, z + 1.19);
    for (let i = 0; i < 3; i++)
      crystal(
        glow,
        i === 2 ? '#b179ee' : '#55c6fb',
        x + k * (1.36 + 0.17 * i),
        y + 1.58,
        z - 0.14,
        0.24,
        1.3 - i * 0.29,
        k * 0.53,
      );
  }
  plank(base, honey, x, y + 2.7, z + 0.86, 3.47, 0.36, 0.44);
  plank(base, iron, x, y + 2.95, z + 0.88, 3.57, 0.19, 0.61);
  base
    .add('bud', gold, x, y + 2.795, z + 1.18, 0.441, 0.421, 0.089)
    .add('bud', iron, x, y + 2.8, z + 1.256, 0.336, 0.32, 0.07);
  for (const k of pairs)
    plank(glow, '#ffe49c', x + k * 0.081, y + 2.8, z + 1.329, 0.061, 0.484, 0.074, k * 0.72);
  // A cart on the incline, strapped to a pair of narrow rails.
  for (let i = 0; i < 17; i++) {
    const v = 26.9 + i * 0.46,
      u = -7.13;
    plank(base, i % 2 ? oak : rim, u, height(u, v) + 0.02, v, 1.49, 0.072, 0.19);
    for (const k of pairs) {
      const cx = u + k * 0.51,
        dy = height(cx, v + 0.23) - height(cx, v - 0.23);
      plank(
        base,
        '#aa9fb5',
        cx,
        height(cx, v) + 0.1,
        v,
        0.078,
        0.079,
        0.47 + Math.abs(dy) * 0.6,
        0,
        -Math.atan2(dy, 0.46),
      );
    }
  }
  const [u, v] = walls[7],
    h = height(u, v);
  for (const k of pairs)
    for (const sign of pairs)
      base.add(
        'pole',
        iron,
        u + k * 0.63,
        h + 0.26,
        v + sign * 0.39,
        0.22,
        0.144,
        0.22,
        0,
        0,
        Math.PI / 2,
      );
  for (let i = 0; i < 3; i++)
    plank(
      base,
      i === 1 ? oak : iron,
      u,
      h + 0.39 + i * 0.23,
      v,
      1.27 + 0.07 * i,
      0.228,
      1.12 + 0.084 * i,
    );
  for (const k of pairs) {
    plank(base, gold, u + k * 0.51, h + 0.613, v + 0.644, 0.09, 0.71, 0.08);
    crystal(glow, k > 0 ? '#38bfff' : '#ffc329', u + k * 0.29, h + 0.91, v, 0.202, 0.52, k * 0.21);
  }
}
function shop(base, glow, site) {
  const { x, z } = site,
    y = height(x, z);
  plank(base, oak, x, y + 0.13, z, 4.35, 0.33, 3.28);
  plank(base, '#c17c45', x, y + 0.327, z, 4.21, 0.103, 3.2);
  plank(base, '#704542', x, y + 1.49, z - 1.29, 3.99, 2.4, 0.2);
  for (const side of pairs) {
    for (const dir of pairs) {
      const u = x + 1.91 * side,
        v = z + 1.35 * dir;
      plank(base, oak, u, y + 1.59, v, 0.19, 2.88, 0.19);
      plank(base, honey, u, y + 0.55, v, 0.27, 0.36, 0.29);
      plank(base, rim, u, y + 2.63, v, 0.272, 0.36, 0.271);
    }
    for (let j = 0; j < 6; j++) {
      const a = j * 0.356;
      plank(
        base,
        j % 2 ? '#385478' : '#35688b',
        x + side * (0.19 + a),
        y + 3.78 - 0.51 * a,
        z,
        0.53,
        0.17,
        3.69,
        -side * 0.49,
      );
    }
    plank(base, gold, x + side * 1.06, y + 3.31, z + 1.828, 2.45, 0.13, 0.165, -side * 0.49);
    plank(base, oak, x + side * 2.06, y + 2.866, z, 0.28, 0.25, 3.6);
    lantern(base, glow, x + side * 1.616, y + 2.04, z + 1.35, 0.2);
    plank(base, rope, x + side * 1.616, y + 2.53, z + 1.35, 0.044, 0.55, 0.044);
  }
  plank(base, '#ffc865', x, y + 3.887, z, 0.19, 0.15, 3.83);
  for (let i = 0; i < 9; i++)
    plank(
      base,
      i % 2 ? '#e58359' : '#ffd588',
      x - 1.63 + i * 0.407,
      y + 2.72,
      z + 1.503,
      0.414,
      0.36,
      0.083,
    );
  for (const h of [1.1, 1.72, 2.34]) plank(base, '#d89451', x, y + h, z - 1, 3.71, 0.09, 0.49);
  for (let i = 0; i < 7; i++) {
    const u = x - 1.39 + i * 0.469;
    base
      .add('pole', i % 2 ? '#ba6473' : '#388379', u, y + 1.96, z - 0.94, 0.16, 0.36, 0.164)
      .add('pole', gold, u, y + 2.165, z - 0.94, 0.116, 0.065, 0.11);
    crystal(
      glow,
      ['#65bdff', '#ffb22e', '#b891ff'][i % 3],
      u,
      y + 1.12,
      z - 0.93,
      0.154,
      0.419,
      0.015,
    );
  }
  plank(base, oak, x, y + 0.742, z + 1.064, 3.53, 0.87, 0.953);
  plank(base, '#eb9961', x, y + 1.2, z + 1.064, 3.71, 0.116, 1.046);
  for (const k of pairs) {
    plank(base, '#58426c', x + k * 1.12, y + 0.832, z + 1.545, 0.79, 0.599, 0.047);
    plank(base, gold, x + k * 1.12, y + 0.839, z + 1.58, 0.29, 0.29, 0.048, 0.785);
  }
  for (let i = 0; i < 3; i++)
    crystal(
      glow,
      ['#ffbe40', '#5fb6ff', '#d390ff'][i],
      x + 0.49 + i * 0.379,
      y + 1.237,
      z + 1.17,
      0.15,
      0.417 + i * 0.072,
      0.093,
    );
  // A little black cat watching the wheel.
  const u = x + 0.64;
  base
    .add('oval', ink, u, y + 1.374, z + 0.36, 0.337, 0.412, 0.276)
    .add('oval', ink, u, y + 1.776, z + 0.433, 0.353, 0.301, 0.321);
  for (const k of pairs) {
    base
      .add('cone', ink, u + k * 0.221, y + 2.026, z + 0.44, 0.131, 0.36, 0.136, 0, 0, -k * 0.2)
      .add('bud', milk, u + k * 0.14, y + 1.291, z + 0.711, 0.11, 0.09, 0.135);
    glow.add('oval', gold, u + k * 0.134, y + 1.79, z + 0.728, 0.039, 0.052, 0.044);
  }
  base.add('bud', '#ff9d85', u, y + 1.723, z + 0.75, 0.046);
  const wheel = new Shapes();
  wheel
    .add('pole', '#7283a7', 0, 0, 0, 0.463, 0.212, 0.463, Math.PI / 2)
    .add('pole', gold, 0, 0, 0.132, 0.266, 0.078, 0.266, Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    wheel.add('bud', milk, 0.343 * Math.cos(a), 0.343 * Math.sin(a), 0.112, 0.046);
  }
  const mesh = wheel.mesh();
  mesh.position.set(x - 0.73, y + 1.732, z + 1.08);
  return mesh;
}
const milk = '#ffefbd';
export function mineView(book, scene) {
  const group = new T.Group(),
    base = new Shapes(),
    lamps = new Shapes(),
    rng = random(82, 11, 204);
  const bright = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const sites = book.stations.filter((s) => s.kind === 'vein'),
    desk = book.stations.find((s) => s.id === book.quarry.wheel);
  for (const [i, [x, z, r, h]] of walls.slice(0, 6).entries()) {
    const y = height(x, z);
    base
      .add('stone', '#605576', x, y + 0.47 * h, z, r, h * 0.61, r)
      .add('stone', '#776c86', x + 0.17, y + h * 0.71, z, r * 0.88, h * 0.36, r * 0.86);
    for (let n = 0; n < 3; n++)
      crystal(
        lamps,
        i % 2 ? '#ab8cff' : '#4bacd7',
        x + 0.46,
        y + 0.58 * h,
        z - 0.57 + n * 0.43,
        0.17,
        0.72 + rng(),
        0.55,
      );
  }
  for (let i = 0; i < 132; i++) {
    const a = rng() * Math.PI * 2,
      d = 0.75 + rng() * 0.43,
      x = basin.x + Math.cos(a) * basin.w * d,
      z = basin.z + Math.sin(a) * basin.d * d;
    const w = 0.08 + rng() * 0.32;
    base.add('stone', i % 3 ? '#90829f' : '#5e5970', x, height(x, z), z, w, w * 0.51, w * 0.85);
  }
  drift(base, lamps);
  const wheel = shop(base, lamps, desk);
  group.add(wheel);
  const clusters = [];
  for (const site of sites) {
    const glow = new Shapes(),
      sparks = new Shapes();
    outcrop(base, glow, site, book.items[book.quarry.seams[site.id].rough], rng);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.48,
        x = site.x + Math.cos(a) * 1.05,
        z = site.z + Math.sin(a) * 1.05,
        y = height(site.x, site.z) + 1 + rng() * 1.96;
      sparks
        .add('bud', lit, x, y, z, 0.026, 0.125, 0.026)
        .add('bud', lit, x, y, z, 0.099, 0.024, 0.024);
    }
    const mesh = glow.mesh(bright.clone()),
      shine = sparks.mesh(bright);
    clusters.push({ mesh, shine, site });
    group.add(mesh, shine);
  }
  group.add(base.mesh(), lamps.mesh(bright));
  scene.add(group);
  return {
    draw(state, now, reduce) {
      const p = state.me.pos;
      group.visible = Math.hypot(p.x - basin.x, p.z - basin.z) < 53;
      if (!group.visible) return;
      if (!reduce) wheel.rotation.z = now * 0.0013;
      for (const { mesh, shine, site } of clusters) {
        const solved = state.quarry?.id === site.id && !!state.quarry.until;
        mesh.material.color.setScalar(solved ? 0.5 : 1.12);
        shine.visible = !solved;
        shine.position.y = reduce ? 0 : 0.143 * Math.sin(now * 0.0025 + site.x);
      }
    },
    blocks(x, z) {
      if (radiusAt(x, z) > 1.5) return false;
      return (
        obstructed(x, z) ||
        sites.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 0.08) ||
        (Math.abs(x - desk.x) < desk.w / 2 + 0.1 && Math.abs(z - desk.z) < desk.d / 2 + 0.18)
      );
    },
  };
}
