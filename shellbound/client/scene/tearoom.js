import { Scene, OrthographicCamera, Color, HemisphereLight, DirectionalLight } from 'three';
import { menu, awnings } from '../../content/cafe.js';
import { critter, toque } from './puddle.js';
import { random, discard } from './shapes.js';
import { pastry } from './pastry.js';
import { frameAt } from './clearing.js';
const jam = 0xc84632,
  wood = 0x97492c,
  oak = 0xc16c38,
  cream = 0xfff1ca,
  gold = 0xffc344,
  teal = 0x348987;
function backdrop(g) {
  const { box, orb, rock, rod, log, cone } = g,
    rng = random(617);
  box(0xaee2da, 0, 3, -15, 85, 45, 1);
  box(0x92b955, 0, -0.45, 0, 72, 0.65, 60);
  orb(0xffefaf, -2, 2.32, -10, 1.45);
  for (let j = 0; j < 41; j++) {
    const x = rng() * 27 - 13,
      z = -5 - rng() * 7;
    rock(
      [0x529b63, 0x8ac350, 0x6fbe7f, 0xffba54][j % 4],
      x,
      rng() * 1.9,
      z,
      1.8,
      0.9 + rng() * 1.7,
      1.38,
    );
  }
  // A trellis, two hanging herb pots and rows of preserve jars frame the window.
  for (const s of [-1, 1]) {
    const x = s * 2.71;
    box(wood, x, 1.81, -1.62, 0.22, 4.6, 0.22);
    box(wood, s * 4.5, 1.5, -2.75, 3.6, 4, 0.193);
    for (let i = 0; i < 3; i++) {
      const y = 0.49 + 0.86 * i;
      box(oak, s * 4.5, y, -2.438, 3.75, 0.141, 0.643);
      for (let j = 0; j < 6; j++) {
        const u = s * (3 + j * 0.506),
          c = [jam, gold, teal, 0xeb8f60, 0xae4467][(i + j) % 5];
        log(c, u, y + 0.294, -2.396, 0.174, 0.413);
        log(cream, u, y + 0.51, -2.396, 0.185, 0.081);
        box(cream, u, y + 0.311, -2.22, 0.193, 0.133, 0.026);
        orb(c, u, y + 0.306, -2.199, 0.036);
      }
    }
    const u = s * 2.21;
    rod(wood, [u, 3.6, -1.61], [u, 2.32, -1.61], 0.028);
    log(jam, u, 2.35, -1.61, 0.241, 0.311);
    log(cream, u, 2.48, -1.61, 0.277, 0.086);
    for (let j = 0; j < 14; j++) {
      const a = j * 0.449;
      orb(
        j % 2 ? 0x207948 : 0x8fbb38,
        u + 0.213 * Math.cos(a),
        2.608,
        -1.61 + 0.163 * Math.sin(a),
        0.136,
        0.221,
        0.091,
        j * 0.79,
      );
      if (j % 3 === 0)
        orb(
          j % 2 ? gold : 0xf8806f,
          u + 0.243 * Math.cos(a),
          2.643,
          -1.61 + 0.181 * Math.sin(a),
          0.082,
        );
    }
  }
  for (let j = 0; j < 16; j++) {
    const x = -2.6 + j * 0.34,
      y = 2.77 + 0.055 * x * x;
    rod(wood, [x, y, -1.8], [x + 0.34, 2.77 + 0.055 * (x + 0.34) ** 2, -1.8], 0.018);
    if (j % 2) {
      cone(j % 3 ? jam : teal, x, y - 0.126, -1.8, 0.156, 0.266, 0.05, Math.PI);
    } else orb(gold, x, y - 0.058, -1.8, 0.081);
  }
  box(oak, 0, 0.522, -1.719, 5.85, 0.295, 0.725);
  for (let i = 0; i < 15; i++) {
    box(i % 2 ? 0xd99153 : 0xd3864c, 0, 0.709, -0.943 + i * 0.404, 36, 0.159, 0.399);
    for (let j = 0; j < 5; j++)
      box(
        0xc67b41,
        rng() * 11 - 5,
        0.79,
        -0.943 + i * 0.404 + rng() * 0.185,
        0.19 + rng() * 0.593,
        0.006,
        0.009,
      );
  }
  // A checked linen runner and a raised ceramic dessert stand.
  for (let j = -4; j <= 4; j++)
    for (let i = -2; i <= 10; i++)
      box(
        j % 2 ? (i % 2 ? 0xe0644d : 0xffb18d) : i % 2 ? 0xffbe9a : cream,
        j * 0.264,
        0.799,
        i * 0.259,
        0.265,
        0.014,
        0.26,
      );
  log(0x2a6a64, 0, 0.826, 0.74, 0.927, 0.052);
  log(cream, 0, 0.868, 0.74, 0.97, 0.068);
  log(teal, 0, 0.901, 0.74, 0.842, 0.019);
  log(cream, 0, 0.912, 0.74, 0.809, 0.014);
  for (const s of [-1, 1]) {
    const x = 1.577 * s;
    log(0xa25330, x, 0.814, 0.776, 0.351, 0.046);
    log(cream, x, 0.844, 0.776, 0.357, 0.048);
    log(s === 1 ? teal : jam, x, 1, 0.776, 0.242, 0.277);
    log(cream, x, 1.146, 0.776, 0.252, 0.066);
    log(0x77361d, x, 1.181, 0.776, 0.206, 0.012);
    for (let j = 0; j < 8; j++) {
      let a = (j - 4) * 0.434;
      orb(cream, x + s * (0.228 + 0.134 * Math.cos(a)), 1.012 + 0.114 * Math.sin(a), 0.776, 0.044);
    }
    for (let j = 0; j < 3; j++) {
      const u = s * (1.46 + 0.18 * j);
      orb(
        j === 0 ? 0xda5856 : 0xffcf45,
        u,
        0.899,
        1.374 + 0.093 * Math.sin(j * 6),
        0.116,
        0.107,
        0.124,
      );
      orb(0x75a541, u, 0.997, 1.353, 0.073, 0.031, 0.045);
    }
  }
}
function fabric({ orb, box }, stripe) {
  for (let j = -15; j <= 15; j++) {
    const x = j * 0.434,
      c = j % 2 ? cream : stripe;
    box(c, x, 3.688, -1.32, 0.436, 0.113, 2.332, 0, 0.234);
    box(c, x, 3.351, -0.178, 0.437, 0.229, 0.09);
    orb(c, x, 3.255, -0.171, 0.218, 0.163, 0.056);
    box(c, x, 0.535, 4.954, 0.436, 0.367, 0.131);
  }
}
export function tearoom(part) {
  const scene = new Scene(),
    camera = new OrthographicCamera(-4, 4, 4, -4, 0.1, 110);
  scene.background = new Color(0x95d5df);
  const sun = new DirectionalLight(0xffebc8, 1.773);
  sun.position.set(-3, 7, 5);
  scene.add(sun, new HemisphereLight(0xfffaed, 0xf3bb99, 1.81));
  camera.position.set(0, 1.65 + 25 * Math.sin(0.317), 25 * Math.cos(0.317));
  camera.lookAt(0, 1.65, 0);
  part(scene, null, backdrop);
  const baker = critter(scene, part, 'kit'),
    hat = part(baker, null, toque, 0, 0.962, -0.014);
  hat.scale.setScalar(0.534);
  const helper = critter(scene, part, 'neighbor');
  helper.name = 'helper';
  helper.scale.setScalar(1.14);
  helper.position.set(1.98, 0.689, -0.703);
  helper.rotation.y = -0.34;
  const steam = part(scene, null, ({ orb }) => {
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++)
        orb(
          cream,
          1.577 * s + 0.033 * Math.sin(i),
          1.274 + i * 0.049,
          0.779,
          0.024 - i * 0.0024,
          0.037,
          0.016,
        );
  });
  const hearts = part(scene, null, ({ orb, cone }) => {
    for (const x of [-1, 0, 1]) {
      const y = x ? 2.343 : 2.566;
      for (const s of [-1, 1]) orb(jam, x * 0.344 + s * 0.063, y, 0.054, 0.089, 0.083, 0.069);
      cone(jam, x * 0.344, y - 0.075, 0.054, 0.143, 0.215, 0.068, Math.PI);
    }
  });
  let customer, guest, awning, cloth, plate, dish, win;
  function sync(t) {
    const kind = menu[t.ticket].guest;
    if (kind !== guest) {
      if (customer) discard(customer);
      customer = critter(scene, part, kind);
      guest = kind;
      customer.name = 'guest:' + kind;
      customer.position.set(-1.441, 0.724, -0.54);
      customer.rotation.y = 0.28;
      customer.scale.setScalar(kind === 'hollow' ? 1.24 : 1.46);
    }
    if (awning !== t.awning) {
      if (cloth) discard(cloth);
      awning = t.awning;
      cloth = part(scene, null, (g) => fabric(g, awnings[awning].tint));
    }
    helper.visible = t.team;
    baker.position.set(t.team ? 1.125 : 1.483, 0.703, -0.492);
    baker.rotation.y = -0.264;
    baker.scale.setScalar(t.team ? 1.221 : 1.403);
    const key = [t.ticket, ...t.plate].join(':');
    if (dish !== key) {
      if (plate) discard(plate);
      dish = key;
      plate = pastry(scene, part, t.plate);
      scene.userData.dish = key;
    }
    win = !!t.prize;
    hearts.visible = win || !!t.marks?.every(Boolean);
  }
  function frame(w, h, rect, t) {
    frameAt(camera, w, h, rect, Math.max(5.09, (3.69 * rect.width) / rect.height));
    baker.rotation.z = Math.sin(t * 2.2) * 0.04;
    helper.rotation.z = -0.058 * Math.sin(t * 2.1);
    customer.rotation.z = Math.sin(t * 2.06) * 0.049;
    customer.position.y = 0.718 + (win ? 0.144 : 0.029) * Math.abs(Math.sin(t * 3.09));
    steam.position.set(0.047 * Math.cos(t * 3.75), 0.085 * Math.sin(t * 2.48), 0);
    hearts.position.y = 0.096 * Math.sin(t * 3.5);
    plate.rotation.y = 0.099 * Math.sin(t * 1.73);
  }
  return {
    scene,
    camera,
    sync,
    frame,
    dispose() {
      discard(scene);
    },
  };
}
