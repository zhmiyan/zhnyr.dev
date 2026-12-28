import {
  Color,
  Group,
  Scene,
  DirectionalLight,
  HemisphereLight,
  PointLight,
  OrthographicCamera,
} from 'three';
import { critter } from './puddle.js';
import { random, discard } from './shapes.js';
import { charm, wearsCharm } from './charm.js';
import { frameAt } from './clearing.js';
const amber = 0xffad32,
  cream = 0xffefb6,
  oak = 0x9e5134;
function lakeside(scene, part) {
  const rng = random(214);
  part(scene, null, ({ box, rod, log, orb, cone, rock }) => {
    box(0x244b4f, 0, -0.26, 6, 80, 0.48, 24);
    box(0x1e6b89, 0, -0.23, -9, 76, 0.4, 9);
    for (let i = 0; i < 80; i++)
      box(
        i % 4 ? 0x448ca7 : 0xb7dacd,
        rng() * 26 - 13,
        0,
        -5.1 - rng() * 6,
        0.21 + rng() * 0.82,
        0.012,
        0.062,
      );
    orb(0xffe5a9, 2.1, 2.14, -8, 0.81);
    orb(0x233458, 1.82, 2.4, -7.77, 0.69);
    for (let j = 0; j < 175; j++)
      orb(
        j % 4 ? 0xffe9d0 : 0x9defff,
        rng() * 30 - 15,
        0.45 + rng() * 12,
        -11,
        rng() * 0.039 + 0.014,
      );
    for (let i = 0; i < 36; i++) {
      const x = i - 18,
        z = -2.9 - rng() * 1.37,
        h = rng() * 2.96 + 2.22;
      if (Math.abs(x) < 3) {
        rock(0x304765, x, -0.7, -12, 1.24, 1.4 + rng() * 0.6, 1.19);
        continue;
      }
      log(0x633b42, x, h * 0.4, z, 0.17, h * 0.8);
      for (let j = 0; j < 3; j++)
        cone(
          [0x123643, 0x215452, 0x337066][j],
          x,
          h * (0.42 + 0.18 * j),
          z,
          h * (0.31 - j * 0.05),
          h * 0.58,
          h * 0.28,
        );
    }
    // Canvas tent, little A-frame posts, bedding and a line of warm bulbs.
    for (const s of [-1, 1]) {
      box(
        s === 1 ? 0xf8ae50 : 0xb85837,
        -1.83 + s * 0.51,
        0.984,
        -1.82,
        2.25,
        0.082,
        2.12,
        -s * 1.089,
      );
      rod(0xf5ca82, [-1.83 + 1.07 * s, 0, -0.71], [-1.83 - 0.119 * s, 2.21, -0.71], 0.049);
      rod(cream, [-1.83 + s, 0.44, -0.74], [-1.83 + 1.47 * s, 0.04, -0.32], 0.014);
      for (let i = 0; i < 4; i++)
        box(
          0xeb7538,
          -1.83 + s * (0.961 - i * 0.122),
          0.53 + i * 0.239,
          -0.78,
          0.406 - i * 0.055,
          0.97 - 0.157 * i,
          0.08,
          -s * 0.21,
        );
    }
    box(0x9e3f29, -1.83, 0.091, -1.49, 1.8, 0.18, 1.42);
    orb(cream, -2.21, 0.247, -1.28, 0.366, 0.187, 0.38);
    rod(oak, [3, 0, -1.38], [3, 2.93, -1.38], 0.062);
    const point = (t) => [
      -1.83 + 4.83 * t,
      2.11 + 0.78 * t - 0.39 * Math.sin(t * Math.PI),
      -0.78 - t * 0.6,
    ];
    for (let n = 1; n <= 18; n++) {
      const b = point(n / 18);
      rod(0x3e2833, point((n - 1) / 18), b, 0.017);
      if (n % 2) {
        log(oak, b[0], b[1] - 0.045, b[2], 0.04, 0.09);
        orb(n % 3 ? 0xffe881 : 0xff8a4f, b[0], b[1] - 0.14, b[2], 0.092, 0.119, 0.092);
      }
    }
    for (let k = 0; k < 185; k++) {
      const a = rng() * 6.28,
        r = 3.4 + rng() * 6.9,
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      if (z < -4.44) continue;
      if (k % 3 === 0) rock(0x406962, x, 0.02, z, 0.37, 0.19, 0.31);
      else {
        cone(k % 2 ? 0x397452 : 0x488966, x, 0.122, z, 0.104, 0.36, 0.08, rng() - 0.5);
        orb(k % 2 ? 0xffad6a : 0xffb5bf, x, 0.325, z, 0.067);
      }
    }
    for (const s of [-1, 1]) {
      const center = 1.74 * s;
      box(0xe8b482, center, 0.022, 0.57, 1.92, 0.04, 1.56);
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 5; j++)
          box(
            [0x99373d, 0xe86b47, 0xffde95][(i % 2) + (j % 2)],
            center + (i - 3) * 0.257,
            0.052,
            0.57 + (j - 2) * 0.29,
            0.257,
            0.02,
            0.29,
          );
    }
    for (let k = 0; k < 14; k++) {
      const a = k * 0.449;
      rock(
        k % 3 ? 0x8a726d : 0x635363,
        0.67 * Math.cos(a),
        0.084,
        0.83 + 0.63 * Math.sin(a),
        0.19,
        0.15 + rng() * 0.09,
        0.174,
      );
    }
    for (const d of [-1, 1])
      rod(0x804126, [-0.53, 0.22, 0.83 + d * 0.38], [0.53, 0.22, 0.83 - d * 0.38], 0.123);
    // Low table for the mixing bowl, biscuits and two matching enamel cups.
    box(oak, 0, 0.173, 1.983, 2.08, 0.21, 0.7);
    box(0xe49650, 0, 0.282, 1.983, 2.14, 0.052, 0.74);
    for (const s of [-1, 1]) {
      log(0x347d83, s * 0.843, 0.45, 2, 0.134, 0.267);
      log(cream, s * 0.843, 0.588, 2, 0.144, 0.03);
      log(0x583337, s * 0.843, 0.61, 2, 0.112, 0.026);
      orb(0x347d83, s * 0.987, 0.46, 2, 0.07, 0.081, 0.044);
    }
    log(0xffd486, 0, 0.323, 1.99, 0.675, 0.046, 0.317);
  });
}
export function campfire(part) {
  const scene = new Scene(),
    camera = new OrthographicCamera(-5, 5, 4, -4, 0.1, 70);
  scene.background = new Color(0x1c284d);
  camera.position.set(0, 6.45, 20);
  camera.lookAt(0, 0.94, 0);
  const sky = new DirectionalLight(0xa4caff, 1.57),
    fire = new PointLight(0xff9433, 6, 6, 1.7);
  sky.position.set(-5, 8, 6);
  fire.name = 'firelight';
  fire.position.set(0, 1.24, 1.21);
  scene.add(sky, new HemisphereLight(0xfff1eb, 0xd58b83, 1.54), fire);
  lakeside(scene, part);
  const flames = part(
    scene,
    null,
    ({ orb, cone }) => {
      for (const s of [-1, 0, 1]) {
        const height = s === 0 ? 1.09 : 0.72;
        cone(0xff6223, s * 0.249, height * 0.52, 0, 0.271, height, 0.253, s * 0.19);
        orb(amber, s * 0.211, 0.22, 0.112, 0.241, 0.298, 0.257);
        cone(0xffeb76, s * 0.137, 0.26, 0.304, 0.121, height * 0.58, 0.123, -s * 0.22);
      }
    },
    0,
    0.23,
    0.83,
  );
  const sparks = part(scene, null, ({ orb }) => {
    const rng = random(181);
    for (let i = 0; i < 52; i++)
      orb(0xffd776, rng() * 7 - 3.5, 0.24 + rng() * 3.3, rng() * 2.6 - 1, 0.014 + rng() * 0.015);
  });
  const tray = new Group();
  tray.name = 'tray';
  scene.add(tray);
  for (let k = -1; k <= 1; k++)
    part(
      tray,
      null,
      ({ log, cone, orb }) => {
        log(0xbe6634, 0, 0, 0, 0.135, 0.085);
        log(0xffb947, 0, 0.04, 0, 0.122, 0.037);
        for (let j = 0; j < 5; j++) {
          const a = (j * 2 * Math.PI) / 5;
          cone(0xf6a334, 0.141 * Math.sin(a), 0.141 * Math.cos(a), 0, 0.077, 0.137, 0.041, -a);
        }
        orb(0xffe193, 0, 0, 0, 0.121, 0.12, 0.061);
        orb(0xcf6439, 0, 0, 0.061, 0.033);
      },
      k * 0.415,
      0.46,
      2.02,
    );
  let actors, key;
  function sync(state) {
    const { home, peer, linked, oven } = state;
    const together = !!(linked && peer);
    const next = [
      home.pet,
      wearsCharm(home),
      together,
      together && peer.pet,
      together && wearsCharm(peer),
    ].join(':');
    const treats =
      oven && !oven.end
        ? oven.dough.length
        : oven?.end === 'won'
          ? 3
          : Math.min(3, home.camp.biscuits);
    tray.children.forEach((node, i) => (node.visible = i < treats));
    if (key === next) return;
    if (actors) discard(actors);
    key = next;
    actors = new Group();
    scene.add(actors);
    function add(kind, x, z, name, scale, who) {
      const figure = critter(actors, part, kind);
      figure.name = name;
      figure.position.set(x, 0.075, z);
      figure.rotation.y = -x * 0.215;
      figure.scale.setScalar(scale);
      if (who) charm(figure, part, who);
    }
    add('kit', -1.48, 0.66, 'traveler', 1.34);
    if (together) {
      add('neighbor', 1.48, 0.66, 'visitor', 1.34);
      if (home.pet) add(home.pet, -2.44, 1.02, 'friend', 0.84, home);
      if (peer.pet) add(peer.pet, 2.44, 1.02, 'guest-friend', 0.84, peer);
    } else
      add(home.pet || home.place, 1.51, 0.66, 'friend', home.pet === 'hollow' ? 1.04 : 1.33, home);
  }
  function frame(width, height, rect, t) {
    frameAt(camera, width, height, rect, Math.max(6.78, (3.81 * rect.width) / rect.height));
    const pulse = Math.sin(6.3 * t) * 0.08 + Math.sin(10 * t) * 0.068;
    fire.intensity = 6 + 5 * pulse;
    flames.scale.y = 1 + pulse;
    flames.rotation.z = 0.076 * Math.sin(t * 4);
    sparks.position.set(Math.sin(t * 0.64) * 0.25, Math.sin(t) * 0.19, 0);
    actors.children.forEach((o, i) => {
      o.rotation.z = 0.046 * Math.sin(t * 1.9 + i * 2);
      o.position.y = 0.087 + 0.014 * Math.sin(t * 3 + i);
    });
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
