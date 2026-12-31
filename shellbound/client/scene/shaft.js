import { Scene, Color, HemisphereLight, DirectionalLight, OrthographicCamera, Group } from 'three';
import { discard, random } from './shapes.js';
import { frameAt } from './clearing.js';
import { caves, families } from '../../content/grotto.js';
import { side } from '../../core/gemfall.js';
import { glowMoth, necklace } from './glow.js';
import { facets } from './facets.js';
const honey = 0xffba43,
  pearl = 0xfff3cf,
  walnut = 0x763547;
function chamber(part, studio = false) {
  const scene = new Scene(),
    camera = new OrthographicCamera(-4, 4, 3, -3, 0.1, 50),
    sun = new DirectionalLight(0xfff3d9, 1.86);
  camera.position.z = 12;
  scene.background = new Color(0x211a39);
  sun.position.set(-4, 6, 8);
  scene.add(sun, new HemisphereLight(0xfff2eb, 0xc0a5ef, 1.946));
  const rng = random(931);
  part(scene, null, ({ rock, orb, box, rod }) => {
    for (let i = 0; i < 115; i++)
      orb(
        i % 4 === 0 ? honey : 0x875a88,
        18 * rng() - 9,
        14 * rng() - 7,
        -4,
        0.009 + rng() * 0.016,
      );
    for (const s of [-1, 1]) {
      for (let j = 0; j < 14; j++) {
        const x = s * (2.81 + j * 0.405),
          y = (studio ? -2.6 : -3.61) + Math.sin(j * 1.4) * 0.178;
        rock(0x3c2c53, x, y, -2, 0.7, 0.65 + rng() * 0.515, 0.642);
        for (let k = 0; k < 3; k++) {
          const h = (studio ? 0.77 : 1.082) + rng() * 1.17,
            c = [0x9850a1, 0x584197, 0x258e95][(j + k) % 3];
          const q = x + s * (k * 0.27 + 0.17);
          box(c, q, y + 0.187, -1.84, 0.284, h, 0.206, (k - 1) * 0.27, 0, 0.594);
          rock(
            c,
            q + (1 - k) * h * 0.123,
            y + h * 0.45,
            -1.84,
            0.172,
            0.426,
            0.177,
            (k - 1) * 0.27,
          );
        }
      }
      if (studio) continue;
      box(walnut, s * 3.085, 0.005, -0.293, 0.219, 6.36, 0.319);
      box(0xba7554, s * 3.009, 0, -0.093, 0.051, 6.215, 0.048);
      box(walnut, 0, s * 3.072, -0.29, 6.225, 0.231, 0.315);
      box(0xffbb62, 0, s * 3.029, -0.093, 6.066, 0.038, 0.047);
      for (const d of [-1, 1]) {
        box(honey, s * 3.056, d * 3.064, 0, 0.187, 0.227, 0.164, 0.356 * s * d);
        orb(pearl, s * 3.036, d * 3.054, 0.112, 0.043);
      }
    }
    if (studio) return;
    for (let i = 0; i < 36; i++) {
      const x = (i % 6) - 2.5,
        y = 2.5 - Math.floor(i / 6);
      box((i + Math.floor(i / 6)) % 2 ? 0x3e345a : 0x34294e, x, y, -0.278, 0.978, 0.978, 0.117);
    }
    for (let j = 0; j < 6; j++) {
      const x = j - 2.5;
      rod(honey, [x - 0.093, -3.107, 0], [x, -3.181, 0], 0.02);
      rod(honey, [x, -3.181, 0], [x + 0.093, -3.107, 0], 0.02);
    }
  });
  return {
    scene,
    camera,
    frame(w, h, rect) {
      frameAt(camera, w, h, rect, studio ? 7 : side);
    },
    dispose() {
      discard(scene);
    },
  };
}
export function shaft(part, key) {
  const world = chamber(part),
    { scene } = world,
    c = caves[key],
    kit = facets(),
    movers = [];
  const actors = [...c.tiles].map((token, id) => {
    let obj;
    if (token === '*') {
      const m = glowMoth(scene, part, { moth: c.family, spotted: false });
      obj = m.node;
      obj.scale.setScalar(0.513);
      movers.push(m.flap);
    } else obj = kit.jewel(token);
    scene.add(obj);
    obj.name = 'chip:' + id;
    obj.position.set((id % side) - 2.5, 2.5 - Math.floor(id / side), 0.18);
    return obj;
  });
  let last,
    fall = 1;
  const dust = part(scene, null, ({ orb }) => {
    for (let i = 0; i < 12; i++)
      orb(
        i % 2 ? honey : pearl,
        Math.cos(i * 1.571) * (0.19 + i * 0.057),
        Math.sin(i * 1.576) * (0.169 + i * 0.055),
        0.823,
        0.036,
      );
  });
  dust.visible = false;
  return {
    ...world,
    sync(board) {
      if (board.tiles === last) return;
      const first = !last;
      last = board.tiles;
      fall = first ? 1 : 0;
      let release;
      actors.forEach((o, id) => {
        const pos = board.ids.indexOf(id);
        if (pos < 0) {
          if (o.visible && !release) release = o.position.clone();
          o.visible = false;
          return;
        }
        const goal = 2.5 - Math.floor(pos / side);
        o.userData.start = first || !o.visible ? goal : o.position.y;
        o.userData.goal = goal;
        o.visible = true;
      });
      dust.visible = !!release && !first;
      if (release) dust.position.copy(release);
    },
    frame(w, h, box, t, dt) {
      world.frame(w, h, box);
      fall = dt >= 1 ? 1 : Math.min(1, fall + dt * 4.85);
      for (const o of actors)
        if (o.visible) {
          const { start, goal } = o.userData;
          o.position.y = start + (goal - start) * fall * fall;
        }
      if (dust.visible) {
        dust.rotation.z = fall * 0.83;
        dust.scale.setScalar(fall * 1.291);
        if (fall >= 1) dust.visible = false;
      }
      movers.forEach((f) => f(t));
    },
    dispose() {
      world.dispose();
      kit.dispose();
    },
  };
}
export function gemStudio(part) {
  const world = chamber(part, true),
    { scene } = world;
  let old, display, pet;
  return {
    ...world,
    sync(glow) {
      const key = JSON.stringify(glow);
      if (key === old) return;
      old = key;
      if (display) discard(display);
      display = new Group();
      scene.add(display);
      const t = families[glow.moth];
      part(display, null, ({ orb, rod, rock, box }) => {
        orb(0x44234d, 0, 0.036, -2.123, 3.096, 2.43, 0.141);
        orb(0x2d234b, 0, 0.036, -1.941, 2.984, 2.318, 0.153);
        let prev;
        for (let i = 0; i <= 60; i++) {
          const a = (i * Math.PI) / 30,
            x = 2.925 * Math.cos(a),
            y = 2.282 * Math.sin(a),
            p = [x, y, -1.42];
          if (prev) rod(0xd99045, prev, p, 0.021);
          prev = p;
          if (i % 3 === 0) orb(pearl, ...p, 0.049);
          if (i % 5 === 0) rock(t.wing, x * 0.914, y * 0.912, -1.351, 0.071, 0.119, 0.058);
        }
        for (const s of [-1, 1])
          for (let j = 0; j < 5; j++) {
            const x = s * (1.745 + 0.128 * j),
              y = 1.426 - j * 0.546;
            box(honey, x, y, -0.556, 0.046, 0.253, 0.026);
            box(pearl, x, y, -0.549, 0.175, 0.051, 0.028);
          }
      });
      pet = glowMoth(display, part, glow);
      pet.node.scale.setScalar(1.84);
      const chain = necklace(display, part, glow.jewels);
      if (chain) {
        chain.position.set(0, -1.65, 0.268);
        chain.scale.setScalar(1.098);
      }
    },
    frame(w, h, box, t) {
      world.frame(w, h, box);
      pet.flap(t);
      pet.node.position.y = 0.507 + 0.076 * Math.sin(t * 2.29);
    },
  };
}
