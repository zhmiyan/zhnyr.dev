import { ornaments } from '../../core/jewels.js';
import { Group } from 'three';
import { wings } from '../../content/sky.js';
import { costume } from '../../core/roost.js';
import { skyGuest } from '../../core/atlas.js';
import { discard } from './shapes.js';
import { village } from './deck.js';
import { critter } from './puddle.js';
import { hatchlingDragon } from './dragons.js';
import { wearsCharm } from './charm.js';
function plumage(part, root, style, side) {
  const w = part(
    root,
    null,
    ({ orb, rod }) => {
      const { color, edge } = wings[style];
      rod(0x8c462c, [0, 0, 0], [-0.6, 0.36, side * 1.75], 0.15);
      for (let i = 0; i < 7; i++) {
        const a = side * (0.31 + i * 0.116),
          x = -0.08 - i * 0.45,
          z = side * (1.44 - 0.106 * i),
          size = 2.65 - 0.184 * i;
        orb(edge, x - 0.107, 0.181, z + side * 0.17, 0.534, 0.227, size, 0, -0.102 * side, -a);
        orb(color, x, 0.242, z, 0.503, 0.227, size, 0, -0.102 * side, -a);
        orb(
          i % 2 ? color : 0xfff3cd,
          x + 0.216,
          0.386,
          z * 0.588,
          0.481,
          0.229,
          size * 0.47,
          0,
          -0.132 * side,
          -a,
        );
      }
      for (let i = 0; i < 5; i++) orb(edge, -i * 0.419, 0.382, side * (0.66 - 0.086 * i), 0.196);
    },
    -1.03,
    2.05,
    side * 0.94,
  );
  return w;
}
export function flyer(scene, part, other) {
  const root = new Group();
  root.name = other ? 'air:peer' : 'air:me';
  scene.add(root);
  let prev,
    ship,
    wing,
    animate,
    pet,
    active,
    oldX,
    oldZ,
    face = -0.28,
    lean = 0;
  function sync(h) {
    const kit = h.air ? costume(h.air) : h.flightKit;
    const signature = JSON.stringify([
      kit,
      h.positions,
      h.shown,
      h.beds,
      h.pet,
      h.dye,
      h.hat,
      h.rider,
      h.flowers ?? Object.keys(h.press),
      h.derby?.flag ?? h.pennant,
      ornaments(h),
      h.cafe?.awning ?? h.awning,
      h.moon ? skyGuest(h) : h.sky,
      wearsCharm(h),
    ]);
    if (prev === signature) return;
    prev = signature;
    if (ship) discard(ship);
    if (pet) discard(pet.root);
    ship = new Group();
    root.add(ship);
    root.userData.wing = kit.wing;
    animate = village(ship, part, h, other, 0, Date.now(), true);
    const driver = critter(ship, part, other ? 'neighbor' : 'kit');
    driver.position.set(0, 4.273, 1.4);
    driver.scale.setScalar(1.27);
    wing = [-1, 1].map((side) => plumage(part, ship, kit.wing, side));
    pet = kit.dragon ? hatchlingDragon(root, part, kit.dragon, kit.rank) : null;
    part(ship, null, ({ orb }) => {
      for (let i = 0; i < 18; i++)
        orb(
          i % 3 ? 0xffefac : 0xb2fcfa,
          -4.3 - i * 0.242,
          0.61 + Math.sin(i * 2.2) * 0.346,
          Math.cos(i * 1.8) * 0.31,
          0.139 - i * 0.006,
        );
    });
  }
  return function fly(h, p, t, dt, wide, offset) {
    root.visible = !!(h && p);
    if (!root.visible) {
      active = false;
      return;
    }
    sync(h);
    const dx = p.x - (oldX ?? p.x),
      dz = p.z - (oldZ ?? p.z);
    oldX = p.x;
    oldZ = p.z;
    if (Math.hypot(dx, dz) > 0.003) {
      face = Math.atan2(-dz, dx);
      lean = 0.075;
    }
    const blend = active && other ? 1 - Math.exp(-dt * 13) : 1;
    active = true;
    root.position.x += (p.x + offset - root.position.x) * blend;
    root.position.z += (p.z - root.position.z) * blend;
    root.position.y = (wide ? 1.8 : 3.08) + Math.cos(t * 2.72 + (other ? 2 : 0)) * 0.087;
    ship.scale.setScalar(wide ? 0.275 : 0.494);
    const delta = face - ship.rotation.y;
    ship.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 11));
    ship.rotation.z = 0.032 * Math.cos(t * 2.66) + lean;
    lean *= Math.exp(-dt * 6);
    wing.forEach((w, i) => {
      w.rotation.x = (i ? 1 : -1) * (-0.19 + 0.341 * Math.sin(t * 4.67));
    });
    animate(t);
    if (pet) {
      pet.root.scale.setScalar(wide ? 0.396 : 0.66);
      pet.root.position.set(-2.13 + 0.143 * Math.cos(t), 1.59 + 0.14 * Math.sin(t * 3.28), 0.78);
      pet.root.rotation.set(-0.442, 0.274, 0.062 * Math.sin(t * 2));
      pet.flap(t);
    }
  };
}
