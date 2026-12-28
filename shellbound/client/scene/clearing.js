import {
  Scene,
  Color,
  OrthographicCamera,
  HemisphereLight,
  DirectionalLight,
  Vector3,
} from 'three';
import { walks, size } from '../../content/walks.js';
import { ground } from '../../core/walk.js';
import { random, discard } from './shapes.js';
import { critter } from './puddle.js';
import { bloom } from './blossoms.js';

// A single pixel scale and a DOM frame let the same renderer serve touch, keyboard and desktop.
export function frameAt(camera, width, height, box, units) {
  const u = box.width / units,
    x = box.left + box.width / 2,
    y = box.top + box.height / 2;
  camera.left = -x / u;
  camera.right = (width - x) / u;
  camera.top = y / u;
  camera.bottom = (y - height) / u;
  camera.updateProjectionMatrix();
}
const tilt = 0.93,
  depth = 1 / Math.sin(tilt);
function anchor(i) {
  return new Vector3((i % size) - 2, 0, (Math.floor(i / size) - 2) * depth);
}
function landscape(scene, part, w) {
  const tiles = ground(w),
    { turf, pond } = walks[w.place],
    rng = random(136 + w.place.length),
    snowy = w.place === 'peak',
    night = snowy || w.place === 'hollow',
    beach = w.place === 'cove';
  scene.background = new Color(pond);
  const key = new DirectionalLight(0xfff1d2, 1.95);
  key.position.set(-4, 9, 3);
  scene.add(key, new HemisphereLight(night ? 0xe6ddff : 0xfffcef, 0xffdfc0, 1.85));
  part(scene, null, ({ box, orb, log, rock, cone, rod }) => {
    box(pond, 0, -0.39, 0, 55, 0.13, 55);
    for (let i = 0; i < 25; i++) {
      const { x, z } = anchor(i);
      if (tiles[i] === '#') {
        if (w.place === 'hollow') {
          log(0xffdfa0, x, 0.02, z, 0.14, 0.59);
          orb(0xe366a1, x, 0.28, z, 0.43, 0.25, 0.43);
          for (let j = 0; j < 5; j++)
            orb(
              0xffed8f,
              x + 0.27 * Math.cos(j * 1.25),
              0.462,
              z + 0.27 * Math.sin(j * 1.25),
              0.053,
            );
        } else if (w.place === 'grove' || w.place === 'meadow') {
          log(0x88503b, x, 0, z, 0.17, 0.64);
          rock(w.place === 'grove' ? 0xea742b : 0x318759, x, 0.28, z, 0.45, 0.37, 0.46);
          rock(
            w.place === 'grove' ? 0xffac3d : 0x75bd4d,
            x - 0.07,
            0.48,
            z + 0.03,
            0.32,
            0.217,
            0.35,
          );
        } else {
          for (const s of [-1, 1]) {
            rock(
              snowy ? 0x655e9e : 0x498697,
              x + 0.167 * s,
              0,
              z,
              0.245,
              s < 0 ? 0.46 : 0.25,
              0.32,
            );
            if (snowy) cone(0xfff6ef, x + 0.167 * s, s < 0 ? 0.35 : 0.201, z, 0.206, 0.3, 0.26);
          }
        }
        continue;
      }
      // Terraced sod, with a caramel cut edge and small tufts at the corners.
      box(0x755236, x, -0.21, z, 0.96, 0.26, depth * 0.96);
      box(0xb57945, x, -0.132, z, 0.964, 0.08, depth * 0.966);
      box(turf, x, -0.055, z, 0.96, 0.11, depth * 0.96);
      log(night ? 0x8f99bc : beach ? 0xffe5a5 : 0xc5d982, x, 0.003, z, 0.358, 0.018, 0.403);
      for (let j = 0; j < 6; j++) {
        const a = x + (j % 2 ? -1 : 1) * (0.32 + 0.11 * rng()),
          b = z + (j % 3 ? -1 : 1) * (0.36 + 0.12 * rng());
        orb(j % 3 ? turf : 0xffeb99, a, 0.012, b, 0.045, 0.04, 0.07, rng());
      }
      if (tiles[i] === 'H') {
        log(0x9a4836, x, 0.025, z, 0.436, 0.062, 0.451);
        log(0xffae3c, x, 0.072, z, 0.39, 0.047, 0.409);
        for (const s of [-1, 1]) {
          rod(0x86432c, [x + 0.35 * s, 0, z - 0.19], [x + 0.35 * s, 0.51, z - 0.19], 0.028);
          orb(0xffed85, x + s * 0.35, 0.51, z - 0.19, 0.067);
        }
      }
    }
    for (let j = 0; j < 660; j++) {
      const x = rng() * 19 - 9.5,
        z = rng() * 18 - 9;
      if (Math.abs(x) < 2.82 && Math.abs(z) < 3.54) continue;
      if (j % 5) {
        box(night ? 0x868cd7 : 0xb9f9e6, x, -0.307, z, 0.047 + rng() * 0.28, 0.015, 0.034);
        continue;
      }
      if (Math.abs(x) < 3.08 && Math.abs(z) < 3.93) continue;
      const r = rng() * 0.54 + 0.14;
      if (j % 3) {
        log(night ? 0x3d786d : 0x529958, x, -0.314, z, r, 0.1, r * 0.83);
        if (r > 0.34) {
          for (let p = 0; p < 5; p++)
            orb(
              j % 2 ? 0xffbbca : 0xffefc0,
              x + 0.087 * Math.sin(p * 1.257),
              -0.175,
              z + 0.087 * Math.cos(p * 1.257),
              0.075,
              0.072,
              0.085,
            );
          orb(0xffb04d, x, -0.108, z, 0.087);
        }
      } else {
        rock(turf, x, -0.29, z, r * 1.45, r * 0.62, r * 1.35);
        cone(
          snowy ? 0x8eabff : beach ? 0xec8764 : 0x256959,
          x,
          r * 0.3 - 0.14,
          z,
          r * 0.68,
          r * 1.52,
          r * 0.66,
        );
        cone(
          snowy ? 0xffeeff : beach ? 0xffd099 : 0x53934c,
          x,
          r * 0.75 - 0.1,
          z,
          r * 0.48,
          r * 1.36,
          r * 0.44,
        );
      }
    }
  });
}
export function clearing(part, w) {
  const scene = new Scene(),
    camera = new OrthographicCamera(-4, 4, 4, -4, 0.1, 80);
  camera.position.set(0, 18 * Math.sin(tilt), 18 * Math.cos(tilt));
  camera.lookAt(0, 0, 0);
  landscape(scene, part, w);
  const tiles = ground(w),
    buds = new Map();
  for (let i = 0; i < tiles.length; i++)
    if (tiles[i] === '*') {
      const bud = part(scene, null, (g) => bloom(g, w.place));
      bud.position.copy(anchor(i));
      bud.position.z += 0.25;
      bud.rotation.x = -0.42;
      bud.scale.setScalar(0.97);
      buds.set(i, bud);
    }
  function figure(kind, slot, name) {
    const obj = critter(scene, part, kind);
    obj.name = name;
    obj.rotation.x = -0.36;
    obj.scale.setScalar(kind === 'kit' ? 0.84 : 0.65);
    obj.position.copy(anchor(slot));
    obj.position.z += 0.41;
    return obj;
  }
  const cat = figure('kit', w.path[0], 'walker'),
    buddy = figure(w.place, tiles.indexOf('H'), 'guide');
  let turn = -1,
    trail,
    finished = false;
  const target = cat.position.clone(),
    from = target.clone();
  let slide = 1;
  function sync(walk) {
    if (walk.turn === turn) return;
    slide = turn < 0 ? 1 : 0;
    turn = walk.turn;
    finished = !!walk.end;
    for (const [k, node] of buds) node.visible = !walk.path.includes(k);
    from.copy(cat.position);
    target.copy(anchor(walk.path.at(-1)));
    target.z += 0.41;
    target.x -= finished ? 0.205 : 0;
    buddy.position.x = anchor(tiles.indexOf('H')).x + (finished ? 0.21 : 0);
    if (trail) discard(trail);
    trail = part(scene, null, ({ rod, log, orb }) => {
      for (const [i, k] of walk.path.entries()) {
        const { x, z } = anchor(k);
        const gold = tiles[k] === '*';
        if (i) {
          const last = anchor(walk.path[i - 1]);
          rod(0xf9b549, [last.x, 0.058, last.z], [x, 0.058, z], 0.102);
          rod(0xffec9b, [last.x, 0.105, last.z], [x, 0.105, z], 0.065);
        }
        log(gold ? 0xfb833c : 0xfcba50, x, 0.077, z, gold ? 0.36 : 0.21, 0.12, gold ? 0.388 : 0.24);
        for (const s of [-1, 1])
          orb(0xfff0b4, x + s * 0.063, 0.145, z + 0.046 * s, 0.048, 0.029, 0.077);
      }
    });
  }
  sync(w);
  return {
    scene,
    camera,
    sync,
    anchor,
    frame(width, height, rect, t, dt) {
      frameAt(camera, width, height, rect, size);
      slide = Math.min(1, slide + dt * 5.6);
      cat.position.lerpVectors(from, target, slide);
      cat.position.y = 0.16 + Math.sin(slide * Math.PI) * 0.23;
      cat.rotation.z = 0.09 * Math.sin(slide * Math.PI * 2);
      buddy.position.y = 0.133 + Math.sin(t * 3) * 0.044;
      for (const [i, bud] of buds) bud.rotation.z = Math.sin(t * 2 + i) * 0.094;
    },
    dispose() {
      discard(scene);
    },
  };
}
