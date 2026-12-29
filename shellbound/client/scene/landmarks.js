import { parcels } from '../../content/lost.js';
import { Group } from 'three';
import { islands, ports, rings } from '../../content/sky.js';
import { random } from './shapes.js';
const cream = 0xfff0c4,
  wood = 0xa05b31,
  ruby = 0xd24b38,
  gold = 0xffbd34,
  roof = 0x226578;
function tower(g, x, z, h, color) {
  const { log, cone, box, orb } = g;
  log(cream, x, h * 0.5, z, 0.41, h);
  log(wood, x, 0.11, z, 0.441, 0.172);
  log(wood, x, h - 0.06, z, 0.47, 0.095);
  cone(color, x, h + 0.366, z, 0.602, 0.84, 0.589);
  orb(gold, x, h + 0.816, z, 0.085);
  box(wood, x, h * 0.45, z + 0.408, 0.208, 0.321, 0.051);
  box(gold, x, h * 0.45, z + 0.438, 0.141, 0.226, 0.032);
}
function cherry({ log, rock, orb }, x, z, s) {
  log(wood, x, 0.47 * s, z, 0.087 * s, s);
  for (let j = 0; j < 5; j++)
    rock(
      [0xf0809a, 0xffbdd0, 0xff83a7, 0xffb8aa, 0xffd9ed][j],
      x + 0.278 * s * Math.sin(j * 1.571),
      s * (j === 4 ? 1.21 : 0.882),
      z + 0.258 * s * Math.cos(j * 1.571),
      0.461 * s,
      0.437 * s,
      0.456 * s,
    );
  for (let j = 0; j < 6; j++)
    orb(
      cream,
      x + 0.454 * s * Math.sin(j * 2),
      s * (0.88 + 0.162 * Math.sin(j)),
      z + 0.453 * s * Math.cos(j * 2),
      0.053 * s,
    );
}
function feature(g, key, rnd) {
  const { orb, log, rock, box, cone, rod } = g;
  if (key === 'reed') {
    tower(g, -0.785, -0.62, 1.42, ruby);
    for (let i = 0; i < 14; i++) {
      const x = 0.36 + (i % 7) * 0.18,
        z = -0.84 + (i % 2) * 0.532;
      rod(0x97b236, [x, 0, z], [x + 0.087, 0.44, z], 0.023);
      orb(gold, x + 0.099, 0.475, z, 0.065, 0.166, 0.068, -0.28);
    }
  } else if (key === 'petal') {
    for (const [x, z, s] of [
      [-1.22, -0.56, 1.11],
      [-0.58, -1.315, 0.94],
      [1.08, -0.67, 0.9],
    ])
      cherry(g, x, z, s);
    for (const sign of [-1, 1]) log(ruby, 0.413 * sign, 0.631, 0.216, 0.063, 1.34);
    box(ruby, 0, 1.141, 0.216, 1.467, 0.095, 0.116);
    box(roof, 0, 1.391, 0.216, 1.594, 0.123, 0.292);
  } else if (key === 'ember') {
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.728,
        z = -0.696,
        h = j === 1 ? 1.91 : 1.079;
      cone(0x6f4051, x, h * 0.51, z, 0.916, h * 1.36, 0.917);
      cone(0xcf4630, x, h * 1.024, z, 0.414, h * 0.647, 0.397);
      log(0xff9d1b, x, h * 1.237, z, 0.167, 0.092);
      orb(0xffe46b, x, h * 1.33, z, 0.164, 0.19, 0.152);
    }
    for (let j = 0; j < 5; j++)
      box(
        j % 2 ? gold : ruby,
        0.024 + j * 0.101,
        0.041,
        0.094 + j * 0.303,
        0.279,
        0.077,
        0.466,
        0,
        0,
        0.36,
      );
  } else if (key === 'glacier') {
    for (let i = -2; i <= 2; i++) {
      const h = 2.32 - 0.534 * Math.abs(i),
        x = i * 0.551,
        z = -0.919 + 0.114 * i * i;
      log(i % 2 ? 0x97d4ed : 0xc8f3fb, x, h * 0.431, z, 0.29, h * 0.874, 0.326);
      cone(0x4696ce, x, h * 0.945, z, 0.385, 0.753, 0.381);
      orb(cream, x, h * 0.945 + 0.38, z, 0.076);
      box(0x457192, x, h * 0.621, z + 0.311, 0.113, 0.281, 0.035);
    }
  } else if (key === 'dusk') {
    for (let j = 0; j < 5; j++) {
      const x = Math.cos(j * 0.761) * 1.21,
        z = -0.27 - Math.sin(j * 0.761),
        h = 0.816 + rnd() * 0.901;
      log(0xffd0c8, x, h * 0.45, z, 0.128, h);
      orb(0xffde64, x, h, z, 0.572, 0.154, 0.58);
      orb(j % 2 ? 0xe55389 : 0x6945ad, x, h + 0.173, z, 0.604, 0.376, 0.594);
      for (let i = 0; i < 5; i++)
        orb(
          cream,
          x + 0.38 * Math.sin(i * 1.257),
          h + 0.449,
          z + 0.38 * Math.cos(i * 1.257),
          0.071,
        );
    }
  } else if (key === 'reef') {
    tower(g, -1, -0.422, 1.34, 0x31878a);
    log(ruby, -1, 0.548, -0.422, 0.416, 0.228);
    for (let j = 0; j < 3; j++) {
      const x = 0.04 + j * 0.61,
        z = -1.194 + j * 0.468,
        c = j % 2 ? 0xff795e : 0xffb23c;
      for (const s of [-1, 0, 1]) {
        rod(c, [x, 0.031, z], [x + s * 0.239, 0.554, z], 0.081);
        rod(c, [x + s * 0.239, 0.554, z], [x + s * 0.232, 0.944 - 0.209 * Math.abs(s), z], 0.075);
        orb(cream, x + 0.231 * s, 0.937 - 0.208 * Math.abs(s), z, 0.092);
      }
    }
  } else {
    tower(g, 0, -1.623, 2.137, roof);
    for (const s of [-1, 1]) tower(g, s * 1.121, -1.38, 1.224, ruby);
    for (let i = 0; i < 12; i++) {
      const x = 1.85 * Math.cos(i * 0.524),
        z = 1.865 * Math.sin(i * 0.524);
      log(cream, x, 0.094, z, 0.147, 0.143);
      orb(gold, x, 0.189, z, 0.091);
    }
    log(0xf1a734, 0, 0.075, 0, 1.412, 0.074);
    log(0x48a9bd, 0, 0.116, 0, 1.289, 0.048);
  }
}
function cliff(g, key, rnd) {
  const { orb, rock, rod, log, box } = g,
    f = islands[key],
    s = key === 'spire' ? 2.6 : 2;
  rock(0x815044, 0, -0.957, 0, s, 1.079, s);
  rock(0x66485a, 0.19, -1.71, 0.06, s * 0.571, 1.083, s * 0.54);
  log(0xa36745, 0, -0.356, 0, s, 0.565);
  log(0xf0bc66, 0, -0.151, 0, s + 0.036, 0.152);
  log(f.land, 0, -0.046, 0, s + 0.069, 0.148);
  for (let i = 0; i < 30; i++) {
    const t = i * 0.209,
      x = Math.sin(t),
      z = Math.cos(t),
      r = s * (0.684 + rnd() * 0.29);
    rock(
      i % 2 ? 0xbc8a54 : 0x966245,
      s * 0.915 * x,
      -0.449,
      s * 0.914 * z,
      0.253,
      0.194 + 0.397 * rnd(),
      0.208,
    );
    if (i % 3 === 0) rock(f.land, r * x, 0.088, r * z, 0.284, 0.211, 0.26);
    if (i % 3) orb(i % 2 ? cream : f.gem, r * x, 0.085, r * z, 0.093, 0.083, 0.088);
    if (i % 5 === 1) rod(0x3c9064, [s * x, -0.176, s * z], [s * x, -1.155, s * z], 0.053);
  }
  for (const [j, c] of [0xc5f7ff, 0x57cde2, 0x8ae3fa, 0x44bfd7, 0x9cedff].entries()) {
    const x = -0.767 + j * 0.142;
    box(c, x, -1.78, s - 0.026, 0.147, 3.68 + rnd() * 0.631, 0.199);
    box(c, x, 0.049, s - 0.346, 0.148, 0.054, 0.686);
  }
  for (let i = 0; i < 6; i++)
    orb(cream, -0.719 + 0.603 * rnd(), -3.71 + rnd() * 0.32, s, 0.22, 0.167, 0.246);
  feature(g, key, rnd);
}
export function landmark(scene, part, key) {
  const f = islands[key],
    rnd = random(119 + ports.indexOf(key));
  const root = new Group();
  root.name = 'isle:' + key;
  scene.add(root);
  root.position.set(f.x, 0, f.z);
  part(root, null, (g) => cliff(g, key, rnd));
  const light = part(
    root,
    null,
    ({ orb, cone, log }) => {
      log(wood, 0, 0.25, 0, 0.214, 0.49);
      log(gold, 0, 0.544, 0, 0.271, 0.12);
      cone(cream, 0, 0.975, 0, 0.246, 0.435, 0.235);
      cone(f.gem, 0, 0.729, 0, 0.249, 0.321, 0.239, Math.PI);
      for (let j = 0; j < 6; j++)
        orb(
          cream,
          0.354 * Math.sin(j * 1.047),
          0.886 + 0.246 * Math.sin(j),
          0.367 * Math.cos(j * 1.047),
          0.056,
        );
    },
    0.641,
    0,
    0.73,
  );
  light.name = 'lit:' + key;
  const blades =
    key === 'reed' &&
    part(
      root,
      null,
      ({ box, orb }) => {
        for (let j = 0; j < 4; j++) {
          const t = (j * Math.PI) / 2;
          box(cream, 0.414 * Math.cos(t), 0.414 * Math.sin(t), 0.017, 0.818, 0.136, 0.059, t);
          box(wood, 0.691 * Math.cos(t), 0.691 * Math.sin(t), 0.069, 0.112, 0.146, 0.058, t);
        }
        orb(gold, 0, 0, 0.067, 0.143);
      },
      -0.785,
      1.352,
      -0.086,
    );
  return (t, lit) => {
    if (blades) blades.rotation.z = t * 0.87 + 0.541;
    light.visible = lit;
    light.rotation.y = t * 1.67;
  };
}
export function hoops(scene, part) {
  const circles = rings.map((r, index) => {
    const hoop = part(
      scene,
      null,
      ({ orb, rod }) => {
        const at = (i) => [
          0.659 * Math.sin((i * Math.PI) / 10),
          0.659 * Math.cos((i * Math.PI) / 10),
          0,
        ];
        for (let j = 0; j < 20; j++) {
          rod(j % 5 === 0 ? cream : gold, at(j), at(j + 1), 0.067);
          if (j % 5 === 0) orb(cream, ...at(j), 0.101);
        }
        orb(cream, 0, 0, 0, 0.069, 0.271, 0.078);
        orb(gold, 0, 0, 0, 0.219, 0.062, 0.077);
      },
      r.x,
      1.177,
      r.z,
    );
    hoop.rotation.x = -0.56;
    hoop.name = 'hoop:' + index;
    return hoop;
  });
  return (t, a, next, wide) =>
    circles.forEach((n, i) => {
      n.scale.setScalar(i === next ? 1.18 + 0.084 * Math.sin(t * 4) : 0.735);
      n.visible = !a.rings.includes(i);
      n.position.y = (wide ? 0.42 : 3.77) + 0.114 * Math.sin(2 * t + i);
      n.rotation.z = 0.125 * Math.sin(i + t * 2.34);
    });
}

export function airMail(scene, part) {
  const boxes = Object.entries(parcels).map(([k, p]) => {
    const n = part(
      scene,
      null,
      ({ orb, rod, box }) => {
        orb(0xdc353c, 0, 0.615, 0, 0.379, 0.447, 0.364);
        for (const s of [-1, 1]) {
          orb(cream, s * 0.186, 0.615, 0.073, 0.169, 0.42, 0.263);
          rod(wood, [s * 0.242, 0.336, 0], [s * 0.192, -0.063, 0], 0.019);
          rod(ruby, [s * 0.254, 0.024, 0.142], [0, -0.113, 0.142], 0.02);
        }
        box(cream, 0, -0.113, 0, 0.535, 0.349, 0.24);
        box(gold, 0, -0.112, 0.142, 0.093, 0.093, 0.067, 0.785);
        orb(cream, 0, 1.05, 0, 0.072);
      },
      p.x,
      3.35,
      p.z,
    );
    n.name = 'parcel:' + k;
    return [k, n];
  });
  return (t, a, wide) =>
    boxes.forEach(([k, n], i) => {
      n.visible = !a.letters.includes(k);
      n.position.y = (wide ? 0.4 : 3.41) + Math.sin(t * 2 + i) * 0.116;
      n.rotation.z = Math.sin(i + t) * 0.092;
    });
}
