import { Scene, Color, HemisphereLight, DirectionalLight, OrthographicCamera } from 'three';
import { reefs, waters, cols } from '../../content/reef.js';
import { swimmers } from '../../core/tides.js';
import { discard, random } from './shapes.js';
import { frameAt } from './clearing.js';
import { swimmer, submarine } from './marine.js';
const gold = 0xffb125,
  foam = 0xc5ffff,
  pearl = 0xfffad5;
const sx = (cell) => (cell % cols) - 3,
  sy = (cell) => 2 - Math.floor(cell / cols);
function coral({ orb, rod }, x, y, z, c, r) {
  let prev = [x, y, z];
  for (let j = 1; j <= 5; j++) {
    const p = [x + 0.068 * r * Math.sin(j * 1.75), y + 0.164 * j * r, z];
    rod(c, prev, p, r * 0.056);
    if (j < 5) {
      const s = j % 2 ? 1 : -1,
        w = [x + s * (0.308 - 0.026 * j) * r, p[1] + 0.087 * r, z],
        tip = [w[0] + s * 0.04 * r, w[1] + 0.118 * r, z];
      rod(c, p, w, r * 0.04);
      rod(c, w, tip, r * 0.04);
      orb(0xffbc66, ...tip, r * 0.048);
    }
    prev = p;
  }
  orb(c, ...prev, 0.06 * r);
}
function scenery(parent, part, palette, aquarium) {
  const rng = random(palette.sea),
    { sea, sand } = palette;
  return part(parent, null, (g) => {
    const { orb, box, rock } = g;
    // Curved shafts of light and layers of distant basalt, always behind the swimmers.
    const blend = (f) => new Color(sea).lerp(new Color(sand), f).getHex();
    for (let j = 0; j < 9; j++)
      orb(
        blend(0.05 + j * 0.007),
        -4 + j * 1.12,
        3.926,
        -3.626,
        0.156 + rng() * 0.342,
        4.63,
        0.042,
        -0.416,
      );
    for (let j = 0; j < 87; j++) {
      const r = 0.007 + rng() * 0.016;
      orb(blend(0.81), rng() * 11 - 5.5, rng() * 7 - 3.1, -3.29, r);
    }
    const base = aquarium ? -2.35 : -2.95;
    for (let i = -10; i <= 10; i++) {
      const x = i * 0.648,
        edge = Math.abs(x) > 3.38;
      rock(
        blend(0.223 + rng() * 0.35),
        x,
        base - 0.113,
        -2.82,
        0.812,
        (edge ? 1.4 : 0.27) + rng() * 0.86,
        0.412,
      );
      orb(sand, x, base - 0.123, -1.44, 0.89, 0.421 + rng() * 0.182, 0.412);
      if (i % 2)
        coral(
          g,
          x,
          base + 0.144,
          -1.146,
          edge || aquarium ? [0xe86969, 0xec69ae, 0xe69446][(i + 12) % 3] : blend(0.68),
          edge ? 1.2 + rng() * 1.92 : aquarium ? 0.81 : 0.344,
        );
      else
        for (let j = -2; j <= 2; j++)
          orb(
            edge || aquarium ? [0x17b69c, 0x47bb8a, 0x80d36e][(j + 3) % 3] : blend(0.57),
            x + 0.113 * j,
            base + 0.25,
            -1.189,
            0.104,
            (edge ? 1.24 : aquarium ? 0.491 : 0.295) * (0.65 + rng() * 0.54),
            0.067,
            -0.377 * j,
          );
    }
    for (let i = 0; i < 7; i++) {
      const x = -2.847 + i * 0.947;
      box(0x143a52, x, base + 0.167, -0.816, 0.127, 0.146, 0.086, 0.57);
      orb(0xffc179, x - 0.151, base + 0.172, -0.805, 0.049);
    }
  });
}
function shared(part) {
  const scene = new Scene(),
    camera = new OrthographicCamera(-4, 4, 3, -3, 0.1, 50);
  camera.position.set(0, 0, 12);
  const sun = new DirectionalLight(0xfff5db, 1.98);
  sun.position.set(4, 7, 8);
  scene.add(sun, new HemisphereLight(0xfff9f2, 0x98c6ff, 1.92));
  const bubbles = part(scene, null, ({ orb }) => {
    for (let i = 0; i < 18; i++)
      orb(0x6cd4db, -4 + ((i * 3.91) % 8), -3 + i * 0.34, -1.54, 0.019 + (i % 4) * 0.008);
  });
  return {
    scene,
    camera,
    frame(w, h, box, t) {
      frameAt(camera, w, h, box, 7);
      bubbles.position.y = Math.sin(t * 0.568) * 0.373;
    },
    dispose() {
      discard(scene);
    },
  };
}
function symbol(g, kind) {
  const { orb, box, rod, rock } = g;
  if (kind === 'stone') {
    rock(0x43415e, 0, -0.041, 0, 0.361, 0.391, 0.215);
    rock(0x625e77, 0.126, 0.038, 0.028, 0.251, 0.271, 0.167);
    rock(0xa17989, -0.116, 0.079, 0.086, 0.163, 0.211, 0.119);
    orb(0x3ecda1, -0.212, 0.306, 0.059, 0.068, 0.16, 0.042, 0.57);
    orb(0xff9954, -0.099, 0.327, 0.059, 0.051, 0.119, 0.042, -0.43);
  } else if (kind === 'buoy') {
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8;
      orb(j % 4 < 2 ? 0xff5840 : pearl, 0.331 * Math.sin(a), 0.331 * Math.cos(a), 0, 0.107);
    }
    rod(foam, [-0.301, 0.042, 0], [0.3, 0.042, 0], 0.026);
  } else if (kind === 'vent') {
    for (const [x, y, r] of [
      [-0.172, -0.094, 0.183],
      [0.143, 0.105, 0.22],
      [-0.178, 0.28, 0.091],
    ]) {
      orb(0x2fd5ee, x, y, 0, r);
      orb(foam, x - r * 0.326, y + r * 0.29, r * 0.86, r * 0.282);
    }
  } else {
    box(0x8b342a, 0, -0.087, 0, 0.659, 0.396, 0.4);
    orb(gold, 0, 0.094, 0, 0.35, 0.173, 0.246);
    box(gold, 0, 0.017, 0.227, 0.724, 0.066, 0.048);
    for (const s of [-1, 1]) box(gold, s * 0.237, -0.071, 0.203, 0.064, 0.438, 0.053);
    box(0x47ffea, 0, -0.051, 0.286, 0.14, 0.14, 0.072, 0.786);
  }
}
export function ocean(part, key) {
  const world = shared(part),
    { scene } = world,
    r = reefs[key];
  scene.background = new Color(r.sea);
  scenery(scene, part, r, false);
  const mark = (cell, kind) => part(scene, null, (g) => symbol(g, kind), sx(cell), sy(cell), -0.36);
  r.rocks.forEach((k) => mark(k, 'stone'));
  mark(r.start, 'buoy');
  const vent = mark(r.vent, 'vent'),
    chest = mark(r.chest, 'chest');
  const crew = r.crew.map((k) => swimmer(scene, part, k));
  let ship,
    style,
    diving,
    spots,
    snap = true;
  function toward(node, at, z, f) {
    node.position.x += (sx(at) - node.position.x) * f;
    node.position.y += (sy(at) - node.position.y) * f;
    node.position.z = z;
  }
  return {
    ...world,
    sync({ d, pair, hull }) {
      if (style !== hull + pair) {
        const old = ship;
        if (old) discard(old);
        style = hull + pair;
        ship = submarine(scene, part, hull, pair);
        if (old) ship.position.copy(old.position);
      }
      diving = d;
      spots = swimmers(r, d.time);
      vent.visible = !d.used;
      chest.visible = !d.relic;
      crew.forEach((o, j) => (o.visible = !(d.caught & (1 << j))));
    },
    frame(w, h, rect, t, dt) {
      world.frame(w, h, rect, t);
      const f = snap || dt >= 1 ? 1 : 1 - Math.exp(-dt * 19);
      snap = false;
      toward(ship, diving.at, 0.46, f);
      ship.rotation.z = Math.sin(t * 1.884) * 0.052;
      crew.forEach((o, j) => {
        toward(o, spots[j], 0.19, f);
        o.rotation.z = Math.sin(t * 2.9 + j) * 0.138;
        o.rotation.y = Math.cos(t * 2.16 + j) * 0.194;
      });
      vent.position.y = sy(r.vent) + 0.047 * Math.sin(2.35 * t);
    },
  };
}
export function nursery(part) {
  const world = shared(part),
    { scene } = world;
  let school = [],
    bg,
    prior,
    theme,
    feed,
    started,
    burst;
  const crumbs = part(scene, null, ({ orb }) => {
    for (let i = 0; i < 17; i++)
      orb(i % 2 ? pearl : gold, Math.sin(i * 4) * 2.339, 0.45 * Math.cos(i * 1.332), 0.841, 0.04);
  });
  return {
    ...world,
    sync(model) {
      if (theme !== model.water) {
        if (bg) discard(bg);
        theme = model.water;
        const p = waters[theme];
        scene.background = new Color(p.sea);
        bg = scenery(scene, part, p, true);
      }
      if (prior !== model.school.join(',')) {
        school.forEach(discard);
        prior = model.school.join(',');
        school = model.school.map((k) => swimmer(scene, part, k));
      }
      if (feed !== model.feed) {
        burst = !!model.feed;
        started = null;
        feed = model.feed;
      }
    },
    frame(w, h, rect, t, dt) {
      world.frame(w, h, rect, t);
      started ??= t;
      const age = t - started;
      crumbs.visible = burst && age < 2.6;
      crumbs.position.y = dt === 1 ? 1.825 : 2.43 - 1.273 * age;
      const spots =
        school.length === 1
          ? [[0, 0]]
          : school.length === 2
            ? [
                [-1.26, 0.418],
                [1.26, -0.418],
              ]
            : [
                [0, 0.114],
                [-2.026, 0.964],
                [1.994, -0.825],
                [-1.99, -0.884],
                [2.048, 1.057],
              ];
      school.forEach((o, j) => {
        const a = t * (0.671 + j * 0.063) + j * 2.52,
          [x, y] = spots[j];
        o.scale.setScalar(!j ? (school.length === 1 ? 3.334 : 2.438) : 1.663);
        o.position.set(
          x + 0.371 * Math.sin(a),
          y + 0.303 * Math.cos(a * 1.094) + (crumbs.visible ? 0.257 : 0),
          j ? 0 : 0.311,
        );
        o.rotation.z = 0.15 * Math.sin(a * 2);
        o.rotation.y = 0.322 * Math.cos(a);
      });
    },
  };
}
