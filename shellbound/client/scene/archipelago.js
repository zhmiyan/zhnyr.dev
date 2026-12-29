import { Scene, Color, DirectionalLight, HemisphereLight, OrthographicCamera } from 'three';
import { islands, ports } from '../../content/sky.js';
import { elevation } from '../helm.js';
import { frameAt } from './clearing.js';
import { random, discard } from './shapes.js';
import { waypoint } from '../../core/airspace.js';
import { landmark, hoops, airMail } from './landmarks.js';
import { flyer } from './ship.js';
import { whale, hatchlingDragon } from './dragons.js';
const skies = {
  day: [0x73c5e9, 0xfff2cf, 0xe5f8ff, 0xfec59b, 1.91, 1.93],
  dusk: [0xe98068, 0xffcf75, 0xffc6ce, 0xaf6eae, 1.98, 1.73],
  night: [0x102447, 0xffefb4, 0xb6c6ff, 0x6c78ef, 1.43, 1.39],
  auroraLight: [0x194464, 0xe4fcff, 0x97ffdc, 0xfda6fc, 1.71, 1.69],
};
function lighting(scene) {
  const sun = new DirectionalLight(),
    bounce = new HemisphereLight();
  scene.add(sun, bounce);
  sun.position.set(-6, 9, 6);
  let last;
  return (mode) => {
    if (last === mode) return;
    last = mode;
    const [back, warm, sky, ground, direct, ambient] = skies[mode];
    scene.background = new Color(back);
    sun.color.setHex(warm);
    sun.intensity = direct;
    bounce.color.setHex(sky);
    bounce.groundColor.setHex(ground);
    bounce.intensity = ambient;
  };
}
function clouds(scene, part) {
  const rnd = random(2384);
  const puff = part(scene, null, ({ rock, orb }) => {
    for (let j = 0; j < 116; j++) {
      const x = rnd() * 72 - 36,
        y = -5 - rnd() * 6,
        z = rnd() * 72 - 44;
      const size = 0.53 + rnd() * 1.43;
      for (let i = -2; i <= 2; i++)
        orb(
          i % 2 === 0 ? 0xf1f9fa : 0xd3ecfb,
          x + i * size * 0.832,
          y - 0.167 * i * i,
          z + rnd() * 0.58,
          1.18 * size,
          size * (0.93 - 0.14 * Math.abs(i)),
          size * 0.91,
        );
      if (j % 3 === 1) rock(0x6ca5bf, x, y - 0.99, z, 0.903, 1.79, 0.786);
    }
  });
  const sparks = part(scene, null, ({ orb }) => {
    for (let j = 0; j < 670; j++) {
      const x = rnd() * 55 - 27.5,
        y = rnd() * 4 - 3.4,
        z = rnd() * 54 - 29;
      orb(j % 2 ? 0xffe99a : 0xbffffa, x, y, z, 0.014 + 0.044 * rnd());
      if (j % 7 === 0) {
        orb(0xfff9d0, x, y, z, 0.024, 0.187, 0.022);
        orb(0xfff1af, x, y, z, 0.139, 0.019, 0.02);
      }
    }
  });
  const arc = part(scene, null, ({ orb }) => {
    for (let n = -3; n <= 3; n++)
      for (let j = 0; j < 35; j++) {
        const x = j * 1.66 - 28,
          z = 7 * n + 2 * Math.sin(j * 0.38 + n);
        orb(
          j % 3 === 0 ? 0x3fcba8 : 0x7d74e4,
          x,
          -6.81,
          z,
          1.189,
          0.25,
          0.364,
          0.24,
          0,
          -0.32 * Math.cos(j * 0.38 + n),
        );
      }
  });
  return (t, mode) => {
    puff.position.x = 1.21 * Math.sin(t * 0.196);
    puff.visible = mode !== 'night' && mode !== 'auroraLight';
    sparks.position.set(0.183 * Math.sin(t * 0.607), 0.24 * Math.sin(t * 1.36), 0);
    arc.visible = mode === 'auroraLight';
  };
}
function setup(pitch) {
  const scene = new Scene(),
    camera = new OrthographicCamera(-8, 8, 6, -6, 0.1, 135);
  camera.position.set(0, 55 * Math.sin(pitch), 55 * Math.cos(pitch));
  camera.lookAt(0, 0, 0);
  return { scene, camera, light: lighting(scene), dispose: () => discard(scene) };
}
export function archipelago(part) {
  const { scene, camera, light, dispose } = setup(elevation);
  const sky = clouds(scene, part),
    drawHoops = hoops(scene, part),
    mail = airMail(scene, part);
  const places = [...ports, 'spire'].map((key) => [key, landmark(scene, part, key)]);
  const pilot = flyer(scene, part, false),
    neighbor = flyer(scene, part, true);
  const morrow = whale(scene, part);
  morrow.scale.setScalar(1.627);
  function frame(width, height, { cam, me, state, peer, wide, theme, target }, t, dt) {
    const { cx, cy, scale } = cam,
      a = state.home.air;
    camera.left = -cx / scale;
    camera.right = (width - cx) / scale;
    camera.top = cy / scale;
    camera.bottom = (cy - height) / scale;
    camera.updateProjectionMatrix();
    light(theme);
    sky(t, theme);
    drawHoops(t, a, waypoint(a, target).slot, wide);
    mail(t, a, wide);
    for (const [key, draw] of places) draw(t, !!a.lit[key]);
    morrow.visible = !!a.lit.spire;
    if (morrow.visible) {
      morrow.position.set(
        -4.9 * Math.cos(t * 0.28),
        1.025 + 0.4 * Math.cos(t * 1.87),
        -4.87 * Math.sin(t * 0.28) - 2.5,
      );
      morrow.rotation.set(-0.233, -Math.PI / 2 - t * 0.28, 0.085 * Math.cos(t * 2));
    }
    const near = peer && Math.hypot(peer.x - me.x, peer.z - me.z) < 2.5;
    pilot(state.home, me, t, dt, wide, near ? -1.86 : 0);
    neighbor(state.peer, peer, t, dt, wide, near ? 1.86 : 0);
    scene.userData.key = `${target}:${wide ? 'chart' : theme}`;
  }
  return { scene, camera, frame, dispose };
}
function egg(scene, part, key) {
  const v = islands[key];
  return part(scene, null, ({ orb, cone, log, rod }) => {
    for (let j = 0; j < 15; j++) {
      const t = (j * Math.PI * 2) / 15,
        x = 0.684 * Math.sin(t),
        z = 0.684 * Math.cos(t);
      orb(j % 2 ? 0x985525 : 0xca7e37, x, -0.666, z, 0.359, 0.153, 0.133, 0, 0.131, t);
    }
    orb(v.trim, 0, 0, 0, 0.682, 0.902, 0.675);
    orb(v.gem, 0, -0.281, 0, 0.694, 0.628, 0.691);
    for (let j = 0; j < 12; j++) {
      const t = (j * Math.PI) / 6,
        x = Math.sin(t) * 0.638,
        z = Math.cos(t) * 0.638;
      cone(v.gem, x, 0.148, z, 0.181, 0.414, 0.18);
      orb(0xffd57e, x * 0.943, 0.375, z * 0.943, 0.059);
    }
    for (let i = 0; i < 5; i++) {
      const t = i * Math.PI * 0.4;
      cone(
        0xffb225,
        0.173 * Math.sin(t),
        -0.165 + 0.173 * Math.cos(t),
        0.684,
        0.129,
        0.37,
        0.098,
        -t,
      );
    }
    orb(0xffdf66, 0, -0.165, 0.678, 0.208, 0.21, 0.114);
  });
}
// Portraits reuse the flight canvas and the very same dragon rig.
export function encounter(part, { key, stage, theme, beacon }) {
  const { scene, camera, light, dispose } = setup(0.25),
    v = islands[key],
    rnd = random(326);
  light(theme);
  const finale = key === 'spire' && !beacon;
  const silk = part(scene, null, ({ orb, rock, cone, log, box }) => {
    for (let j = 0; j < 72; j++) {
      const x = rnd() * 36 - 18,
        z = -4 - rnd() * 6,
        y = rnd() * 6 - 5.6;
      const c = theme === 'night' || finale ? 0x465488 : 0xfff6ed;
      orb(c, x, y, z, 1.285, 0.668, 1.1);
      orb(c, x + 0.587, y + 0.23, z, 1.15, 0.817, 1.08);
    }
    for (let j = 0; j < 148; j++)
      orb(
        j % 2 ? 0xffe28f : 0xfff8de,
        rnd() * 17 - 8.5,
        rnd() * 10 - 5,
        -2.1,
        0.019 + rnd() * 0.044,
      );
  });
  if (!finale)
    part(scene, null, ({ log, orb, rock, cone }) => {
      log(0x8e523b, 0, -1.083, 0, 1.684, 0.342, 1.294);
      log(0xf9bd53, 0, -0.891, 0, 1.719, 0.093, 1.335);
      log(v.land, 0, -0.806, 0, 1.746, 0.107, 1.36);
      for (let j = 0; j < 34; j++) {
        const x = Math.sin(j * 0.185) * 1.514,
          z = Math.cos(j * 0.185) * 1.012;
        orb(j % 2 ? 0x5aab55 : 0x96cb5c, x, -0.728, z, 0.195, 0.122, 0.186);
        if (j % 2) orb(j % 3 ? v.gem : 0xfff6bd, x, -0.614, z, 0.066);
      }
      for (const s of [-1, 1]) {
        const x = s * 1.286;
        rock(0x426582, x, -0.411, -0.151, 0.238, 0.744, 0.216);
        log(0xffba4a, x, -0.032, -0.141, 0.174, 0.093);
        cone(v.gem, x, 0.3, -0.141, 0.213, 0.612, 0.211);
        cone(v.trim, x, 0.735, -0.141, 0.142, 0.327, 0.134);
      }
    });
  const hatch = beacon || finale ? null : hatchlingDragon(scene, part, key, stage);
  const hero = beacon ? egg(scene, part, key) : finale ? whale(scene, part) : hatch.root;
  hero.scale.setScalar(finale ? 1.257 : beacon ? 0.88 : 1.14);
  let birth = 0;
  function frame(w, h, rect, t, dt) {
    frameAt(
      camera,
      w,
      h,
      rect,
      Math.max(finale ? 5.72 : 4.11, (3.32 * rect.width) / Math.max(1, rect.height)),
    );
    birth = Math.min(1, birth + dt * 1.7);
    silk.position.x = 0.138 * Math.cos(t * 0.82);
    hero.position.y = (finale ? -0.109 : 0.027) + 0.116 * Math.sin(t * 2.15) - 0.35 * (1 - birth);
    hero.rotation.set(
      -0.073,
      finale ? 0.429 + 0.133 * Math.cos(t) : 0.39 * Math.sin(t * 1.1),
      0.067 * Math.cos(t * 2.68),
    );
    hatch?.flap(t);
  }
  return { scene, camera, frame, dispose };
}
