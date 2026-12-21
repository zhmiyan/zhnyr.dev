import { random } from './shapes.js';

const ivory = 0xfff7d9,
  poppy = 0xeb483b,
  navy = 0x254761,
  brass = 0xffbe46;

// The same light stands watch over the bay and on a little patch of Puddle's deck.
export function lighthouse({ log, box, cone, orb }) {
  log(navy, 0, 0.08, 0, 0.43, 0.16);
  for (let i = 0; i < 5; i++)
    log(i % 2 ? poppy : ivory, 0, 0.29 + i * 0.26, 0, 0.36 - i * 0.024, 0.26);
  box(navy, 0, 0.31, 0.35, 0.21, 0.32, 0.05);
  orb(navy, 0, 0.46, 0.33, 0.106, 0.11, 0.05);
  orb(brass, 0.06, 0.31, 0.38, 0.026);
  for (const [y, z] of [
    [0.81, 0.31],
    [1.33, 0.26],
  ]) {
    log(navy, 0, y, z, 0.093, 0.06, 0.093, 0, Math.PI / 2);
    log(brass, 0, y, z + 0.03, 0.06, 0.02, 0.06, 0, Math.PI / 2);
  }
  log(navy, 0, 1.48, 0, 0.4, 0.09);
  log(0xffdf60, 0, 1.7, 0, 0.22, 0.36);
  for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.17]) log(navy, x, 1.7, z, 0.031, 0.37);
  log(navy, 0, 1.88, 0, 0.33, 0.055);
  cone(poppy, 0, 2.04, 0, 0.37, 0.29);
  orb(brass, 0, 2.19, 0, 0.074);
}

function sailboat({ orb, rod, cone, box }) {
  orb(navy, 0, 0, 0, 1.17, 0.37, 0.44);
  orb(poppy, 0, 0.21, 0, 1.15, 0.16, 0.44);
  rod(navy, [0, 0.25, 0], [0, 2.76, 0], 0.045);
  cone(ivory, -0.5, 1.44, 0, 0.52, 1.95, 0.14, -0.42);
  cone(0xffcf59, 0.46, 1.26, 0, 0.45, 1.59, 0.14, 0.42);
  box(poppy, 0.24, 2.64, 0, 0.5, 0.24, 0.055);
}

// Repeat an identical run of tide-line finds; the wrap stays invisible even on a wide screen.
function beach({ rock, orb, cone }) {
  for (let offset = -48; offset <= 48; offset += 24) {
    const rng = random(102);
    for (let i = 0; i < 84; i++) {
      const x = offset + rng() * 24,
        z = (i % 2 ? 1 : -1) * (1.75 + rng() * 0.65);
      if (i % 9 === 0) {
        for (let k = 0; k < 5; k++) {
          const a = (k * 2 * Math.PI) / 5;
          cone(
            i % 2 ? 0xfa6547 : 0xff9640,
            x + 0.12 * Math.cos(a),
            0,
            z + 0.12 * Math.sin(a),
            0.092,
            0.29,
            0.058,
            -Math.PI / 2,
            0,
            -a,
          );
        }
      } else if (i % 5 === 0) {
        // A fan of pink flutes meeting at the hinge of a scallop.
        for (let k = -2; k <= 2; k++) {
          const a = k * 0.41;
          orb(
            k % 2 ? 0xff9885 : 0xffdec3,
            x + 0.093 * Math.sin(a),
            0,
            z + 0.093 * Math.cos(a),
            0.06,
            0.085,
            0.14,
            0,
            -0.24,
            a,
          );
        }
      } else {
        rock(i % 3 ? 0xd5935b : ivory, x, -0.03, z, 0.047 + rng() * 0.087, 0.06, 0.08);
        orb(
          i % 2 ? 0xffe8a5 : 0xf3bd69,
          x,
          -0.042,
          rng() * 3.5 - 1.75,
          0.09 + rng() * 0.24,
          0.01,
          0.064,
        );
      }
    }
  }
}

export function shore(root, part) {
  const rng = random(62);
  part(root, null, ({ box, rock, orb }) => {
    // Deep channel, jade shallows, wet gold sand and the dry causeway.
    box(0x198bb0, 0, -0.25, 0, 125, 0.2, 88);
    box(0x17c4c3, 0, -0.2, 0, 124, 0.16, 23);
    box(0x69e1c7, 0, -0.17, 0, 124, 0.13, 11);
    box(0xe6a961, 0, -0.14, 0, 124, 0.1, 6.15);
    box(0xffd487, 0, -0.09, 0, 124, 0.09, 4.92);
    for (let x = -52; x <= 52; x += 8) {
      const h = 1.4 + rng() * 3;
      rock(0x488ca0, x, -0.7, -20, 6, h, 3.3);
      rock(0x69b794, x, -0.14, -20, 5.2, h - 0.37, 2.84);
      orb(0x428695, x + 3, -0.36, -18, 2.2, 1.21, 1.4);
      for (const j of [-1, 0, 1]) orb(ivory, x + j * 1.36, h + 3, -22, 1.66, j ? 0.7 : 1.24, 1.1);
    }
    for (let i = 0; i < 23; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 23);
      rock(
        i % 2 ? 0x497587 : 0x7a96a0,
        -8.5 + Math.cos(a) * r * 2.5,
        -0.2,
        -9 + Math.sin(a) * r * 1.7,
        0.89,
        1.24 - r * 0.82,
        0.76,
      );
    }
    orb(0x89c751, -8.5, 0.66, -9, 1.38, 0.26, 1.06);
  });
  part(root, null, lighthouse, -8.5, 0.82, -9).scale.setScalar(1.58);
  const sand = part(root, null, beach);
  sand.name = 'beach';
  const foam = [-1, 1].map((side) => {
    const line = part(root, null, ({ orb, box }) => {
      box(0x55dace, 0, -0.092, 0.66 * side, 108, 0.035, 1.3);
      for (let x = -53; x < 53; x += 0.6) {
        const z = (0.08 * Math.sin(x) - rng() * 0.08) * side;
        orb(0xfffcee, x, -0.069, z, 0.406, 0.016, 0.11 + rng() * 0.1);
        orb(0xc5fff2, x, -0.07, z + side * rng() * 0.71, 0.22, 0.011, 0.044);
      }
    });
    line.name = 'surf';
    return line;
  });
  const glints = part(root, null, ({ orb }) => {
    for (let i = 0; i < 440; i++) {
      const z = (i % 3 ? -1 : 1) * (4.3 + rng() * 13);
      orb(i % 4 ? 0x84efed : ivory, rng() * 84 - 42, -0.084, z, rng() * 0.29 + 0.12, 0.017, 0.075);
    }
  });
  const boats = [part(root, null, sailboat, 0, 0, -12.6), part(root, null, sailboat, 0, 0, -15)];
  boats[1].scale.setScalar(0.71);
  for (const boat of boats) boat.name = 'sailboat';
  const gulls = part(
    root,
    null,
    ({ rod }) => {
      for (const [x, y] of [
        [0, 0],
        [-1.3, -0.49],
        [0.89, -0.62],
      ])
        for (const s of [-1, 1]) {
          const elbow = [x + s * 0.28, y + 0.19, 0];
          rod(ivory, [x, y, 0], elbow, 0.065);
          rod(navy, elbow, [x + s * 0.5, y + 0.14, 0], 0.041);
        }
    },
    0,
    4,
    -10,
  );
  return (t) => {
    sand.position.x = -((t * 0.75) % 24);
    const tide = 2.78 + 0.31 * Math.sin(t * 1.34);
    foam[0].position.z = -tide;
    foam[1].position.z = tide;
    glints.position.x = 0.43 * Math.sin(t * 1.6);
    gulls.position.x = 2 + 5 * Math.sin(t * 0.17);
    gulls.position.y = 3.75 + 0.41 * Math.sin(t * 0.86);
    boats.forEach((boat, i) => {
      boat.position.x = 32 - ((t * (i ? 0.29 : 0.47) + (i ? 47 : 28)) % 64);
      boat.position.y = -0.076 + 0.058 * Math.sin(2 * t + i);
      boat.rotation.z = 0.069 * Math.sin(t * 1.65 + i);
    });
  };
}
