import { skyGuest } from '../../core/atlas.js';
import { floatOver } from './sky.js';
import { alongside } from './dragons.js';
import { costume } from '../../core/roost.js';
import { charm } from './charm.js';
import { ornaments } from '../../core/jewels.js';
import { travelingLights } from './glow.js';
import { pennant } from './pennant.js';
import { passenger } from './hatchling.js';
import { garland } from './blossoms.js';
import { Group } from 'three';
import { random } from './shapes.js';
import { puddle, critter } from './puddle.js';
import { cottage, addition } from './cottage.js';
const brown = 0x85432b,
  wood = 0xcb8449,
  cream = 0xffeab8;
function garden(deck, part, h, now) {
  part(deck, 'garden', ({ box, orb, rod, cone }) => {
    for (const [i, bed] of h.beds.entries()) {
      const x = 0.66 + i * 0.78,
        z = 0.26;
      box(wood, x, 0.132, z, 0.747, 0.231, 1.55);
      box(brown, x, 0.263, z, 0.667, 0.086, 1.463);
      for (const side of [-1, 1]) box(cream, x + 0.351 * side, 0.258, z, 0.053, 0.097, 1.54);
      if (!bed) continue;
      const ripe = bed.ready <= now;
      for (let j = 0; j < 3; j++) {
        const a = z - 0.48 + j * 0.48,
          y = ripe ? 0.487 : 0.3;
        if (ripe && bed.id === 'corn') {
          orb(0xffd32e, x, 0.578, a, 0.139, 0.268, 0.134);
          orb(0xffeb81, x, 0.79, a, 0.087, 0.106, 0.084);
        } else if (ripe) {
          const c = { potato: 0xffc65c, carrot: 0xff6824, berry: 0xc82650, mint: 0x3ee6ad }[bed.id];
          orb(c, x, 0.382, a, 0.22, 0.162, 0.184);
        }
        for (const s of [-1, 1])
          orb(
            s === 1 ? 0x429444 : 0x72c236,
            x + 0.091 * s,
            y + 0.096,
            a,
            0.084,
            0.156,
            0.072,
            -s * 0.71,
          );
      }
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const a = 1.97 + j * 0.203;
        box(cream, s * 3.1 * Math.sin(a), 0.241, 1.745 * Math.cos(a), 0.157, 0.493, 0.138);
        cone(cream, s * 3.1 * Math.sin(a), 0.556, 1.745 * Math.cos(a), 0.113, 0.14, 0.108);
      }
      rod(wood, [s * 2.94, 0.303, -0.752], [s * 1.25, 0.303, -1.68], 0.062);
    }
  });
}
export function village(parent, part, h, other, x, now, flying = false) {
  const rng = random(26),
    body = new Group();
  parent.add(body);
  body.position.x = x;
  body.userData.neighbor = other;
  const head = puddle(body, part, other, h.dye, h.hat, flying),
    deck = new Group();
  body.add(deck);
  deck.position.y = 4.25;
  part(deck, 'trail', ({ orb, log, rod, box }) => {
    log(brown, 0, -0.36, 0, 3.3, 0.25, 1.89);
    log(wood, 0, -0.195, 0, 3.49, 0.16, 2.03);
    log(0x94bf4b, 0, -0.054, 0, 3.44, 0.126, 2.01);
    for (let j = 0; j < 73; j++) {
      const a = j * 0.086,
        x = 3.39 * Math.cos(a),
        z = 1.991 * Math.sin(a);
      orb(j % 3 ? 0x579247 : 0x7eb442, x, -0.101, z, 0.19, 0.13 + rng() * 0.15, 0.146);
      if (j % 3 === 0) orb(j % 2 ? 0xff9885 : 0xffe489, x, 0.067, z, 0.112, 0.101, 0.095);
      if (j % 9 === 2 && z > 0)
        for (let k = 0; k < 6; k++)
          orb(
            k % 2 ? 0x7db547 : 0x4d9035,
            x + 0.091 * Math.sin(k),
            -0.23 - k * 0.124,
            z - 0.04,
            0.135,
            0.132,
            0.09,
          );
    }
  });
  part(deck, 'walk', ({ rod, box }) => {
    for (const xx of [-1.96, -1.48]) rod(brown, [xx, -0.04, 1.83], [xx - 0.06, -2.24, 1.84], 0.036);
    for (let j = 0; j < 8; j++) box(wood, -1.735, -0.26 - j * 0.263, 1.858, 0.625, 0.065, 0.103);
  });
  part(deck, 'trail', ({ rod, orb }) => {
    for (const s of [-1, 1]) rod(brown, [s * 2.81, 0, -0.69], [s * 2.81, 2.04, -0.69], 0.053);
    let prev;
    for (let j = 0; j <= 20; j++) {
      const u = j / 10 - 1,
        p = [u * 2.81, 1.347 + u * u * 0.65, -0.689];
      if (prev) rod(brown, prev, p, 0.025);
      prev = p;
      if (j % 2) orb(0xffe27c, p[0], p[1] - 0.084, p[2], 0.077, 0.099, 0.077);
    }
  });
  const butterfly = garland(deck, part, h);
  const rider = passenger(deck, part, h.rider);
  const drake = !flying ? alongside(deck, part, h.air ? costume(h.air) : h.flightKit) : null;
  const hover = floatOver(deck, part, h.moon ? skyGuest(h) : h.sky);
  const lights = travelingLights(body, part, ornaments(h));
  const wave = pennant(deck, part, h.derby?.flag ?? h.pennant);
  cottage(deck, part);
  garden(deck, part, h, now);
  let wheel;
  for (const id of h.shown)
    wheel = addition(id, h.positions[id], deck, part, h.cafe?.awning ?? h.awning) || wheel;
  let pet;
  if (h.pet) {
    pet = critter(deck, part, h.pet);
    charm(pet, part, h);
    pet.position.set(-0.67, 0, 1.51);
    pet.scale.setScalar(0.68);
  }
  return (time) => {
    head.position.y = 1.65 + Math.sin(time * 1.7) * 0.073;
    head.rotation.z = 0.053 * Math.sin(time * 1.44);
    body.position.y = 0.033 * Math.cos(time * 2);
    if (h.pet === 'cove') {
      pet.position.x = -0.778 + 0.088 * Math.sin(time * 2.3);
      pet.position.y = 0.026 * Math.abs(Math.sin(time * 7));
      pet.rotation.z = 0.078 * Math.sin(time * 7);
    }
    if (h.pet === 'hollow') {
      pet.position.y = 0.53 + 0.15 * Math.cos(time * 3);
      pet.rotation.z = 0.12 * Math.sin(time * 3);
    }
    butterfly?.(time);
    rider?.(time);
    wave?.(time);
    lights?.(time);
    hover?.(time);
    drake?.(time);
    if (wheel) wheel.rotation.z = time * 0.72;
  };
}
export function bridge(parent, part) {
  part(parent, 'crew', ({ box, rod, orb }) => {
    for (let i = 0; i < 14; i++)
      box(i % 2 ? wood : 0xbd763b, -1.974 + i * 0.301, 4.21, 0, 0.284, 0.133, 1.1);
    for (const z of [-0.534, 0.534]) {
      for (const x of [-2, 0, 2]) {
        box(brown, x, 4.494, z, 0.09, 0.82, 0.09);
        orb(0xffd571, x, 4.933, z, 0.115);
      }
      rod(cream, [-2, 4.74, z], [2, 4.74, z], 0.036);
    }
  });
}
