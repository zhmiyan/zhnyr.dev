import { Scene, Group, Color, DirectionalLight, HemisphereLight, OrthographicCamera } from 'three';
import { fields } from '../../content/scouts.js';
import { discard, random } from './shapes.js';
import { hatchling } from './hatchling.js';
import { circuit, finishLine } from './grandstand.js';
const pitch = 0.685,
  scale = 0.515,
  gold = 0xffc227,
  cream = 0xfff4cf;
const palettes = { you: [0xdb321f, 0xff8153], them: [0x114ba3, 0x4cceeb] };
function contestant(scene, part, side, id) {
  const root = new Group();
  scene.add(root);
  root.name = 'lane:' + side;
  root.position.z = side === 'you' ? 1.8 : -1.8;
  const [scarf, tip] = palettes[side];
  part(root, null, ({ orb }) => {
    orb(0xb07744, 0, 0.065, 0, 0.935, 0.035, 0.47);
    orb(0x845438, 0, 0.089, 0, 0.787, 0.028, 0.335);
  });
  const kid = hatchling(root, part, id);
  kid.scale.setScalar(1.57);
  kid.rotation.x = -0.295;
  kid.position.y = 0.183;
  part(kid, null, ({ orb, rod }) => {
    orb(scarf, 0.247, 0.251, 0.122, 0.223, 0.052, 0.176);
    rod(scarf, [0.128, 0.239, 0.263], [0.323, 0.243, 0.254], 0.046);
    orb(tip, 0.14, 0.262, 0.269, 0.081, 0.059, 0.06);
    orb(cream, 0.15, 0.267, 0.317, 0.03);
  });
  const tail = part(
    kid,
    null,
    ({ box, rod, orb }) => {
      let last = [0, 0, 0];
      for (let j = 1; j <= 14; j++) {
        const p = [-j * 0.063, 0.052 * (1 - Math.cos(j * 0.61)) + j * 0.011, -j * 0.002];
        rod(j === 12 ? cream : j > 10 ? tip : scarf, last, p, 0.041);
        last = p;
      }
      orb(tip, -0.886, 0.235, -0.03, 0.111, 0.026, 0.031, 0.18);
      box(scarf, -0.913, 0.181, -0.03, 0.151, 0.042, 0.042, 0.26);
    },
    0.139,
    0.248,
    0.268,
  );
  const crown = part(
    kid,
    null,
    ({ log, orb, cone }) => {
      log(gold, 0, 0, 0, 0.164, 0.078);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257,
          x = Math.sin(a) * 0.12,
          z = Math.cos(a) * 0.12;
        cone(gold, x, 0.097, z, 0.079, 0.165, 0.074);
        orb(cream, x, 0.179, z, 0.033);
      }
      orb(scarf, 0, 0.018, 0.157, 0.044);
    },
    -0.165,
    0.77,
    -0.021,
  );
  const dust = part(root, null, ({ orb }) => {
    for (let i = 0; i < 12; i++)
      orb(
        i % 3 ? cream : tip,
        -0.85 - 0.078 * i,
        0.153 + 0.172 * Math.sin(i * 1.3),
        Math.cos(2.1 * i) * 0.22,
        0.075 - i * 0.004,
      );
  });
  return {
    root,
    pose(x, t, active, win) {
      root.position.x = x;
      tail.rotation.z = 0.066 * Math.sin(t * (active ? 24 : 4));
      kid.position.y =
        0.19 + (active ? 0.126 * Math.abs(Math.sin(t * 16)) : 0.014 * Math.sin(t * 2.4 + x));
      kid.rotation.z = active ? -0.045 + Math.cos(t * 13) * 0.072 : 0.015 * Math.sin(t * 2.38);
      kid.rotation.y = 0.083 * Math.cos(t * 2.1);
      dust.visible = active;
      crown.visible = win;
    },
  };
}
export function speedway(part, course) {
  const scene = new Scene(),
    camera = new OrthographicCamera(-5, 5, 4, -4, 0.1, 105);
  camera.position.set(0, 0.75 + 45 * Math.sin(pitch), 45 * Math.cos(pitch));
  camera.lookAt(0, 0.75, 0);
  const f = fields[course];
  const night = course === 'peak' || course === 'hollow';
  scene.background = new Color(night ? 0x273858 : f.water);
  const sun = new DirectionalLight(f.sky, night ? 1.4 : 1.93);
  sun.position.set(-4, 8, 7);
  scene.add(sun, new HemisphereLight(night ? 0xc9d7ff : 0xfff8e4, 0xf9bba1, 1.93));
  const scenery = circuit(scene, part, course),
    finish = finishLine(scene, part);
  const rnd = random(254);
  const confetti = part(scene, null, ({ box }) => {
    for (let j = 0; j < 85; j++) {
      const c = [0xff5847, 0x4bd5cf, gold, cream, 0xff71ab][j % 5];
      box(
        c,
        (rnd() - 0.5) * 15,
        0.81 + rnd() * 1.67,
        (rnd() - 0.7) * 9,
        0.054,
        0.126,
        0.041,
        rnd() * 4,
        0.42,
      );
    }
  });
  confetti.name = 'confetti';
  let lens,
    team = [],
    from = [0, 0],
    now = [0, 0],
    target = [0, 0],
    progress = 1;
  function sync(next) {
    if (next.id !== lens?.id) {
      for (const a of team) discard(a.root);
      team = [
        contestant(scene, part, 'you', next.you.racer),
        contestant(scene, part, 'them', next.them.racer),
      ];
      now = target = [next.you.meters, next.them.meters];
      from = now;
      progress = 1;
    } else if (next.leg !== lens.leg) {
      from = now;
      target = [next.you.meters, next.them.meters];
      progress = 0;
    }
    lens = next;
  }
  function frame(w, h, rect, t, dt) {
    progress = Math.min(1, progress + dt / 0.61);
    const eased = progress * progress * (3 - 2 * progress);
    now = progress === 1 ? target : target.map((n, i) => from[i] + (n - from[i]) * eased);
    const ended = lens.finish && progress === 1;
    team.forEach((a, i) =>
      a.pose(now[i] * scale, t, progress < 1 && target[i] > from[i], ended && now[i] >= now[1 - i]),
    );
    const lead = Math.max(...now) * scale,
      center = (now[0] + now[1]) * 0.5 * scale;
    finish.position.x = lead + 1.23;
    finish.visible = ended;
    confetti.visible = ended;
    confetti.position.set(center + 0.14 * Math.cos(t * 3), 0.22 * Math.sin(t * 3.93), 0);
    scenery(t);
    // Track the midpoint rather than either racer. A long lead increases the field of view.
    const pixels = Math.min(
      rect.width / (Math.abs(now[1] - now[0]) * scale + 5.6),
      rect.height / 4.65,
      168,
    );
    const cx = rect.left + rect.width / 2,
      cy = rect.top + rect.height / 2;
    camera.position.x = center + 0.08;
    camera.left = -cx / pixels;
    camera.right = (w - cx) / pixels;
    camera.top = cy / pixels;
    camera.bottom = (cy - h) / pixels;
    camera.updateProjectionMatrix();
    scene.userData.leg = `${course}:${lens.leg}`;
    scene.userData.progress = now.map((x) => x.toFixed(2)).join(':');
  }
  return {
    sync,
    scene,
    camera,
    frame,
    dispose() {
      discard(scene);
    },
  };
}
