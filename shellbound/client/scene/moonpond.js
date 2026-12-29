import { Scene, OrthographicCamera, Color, HemisphereLight, DirectionalLight, Group } from 'three';
import { lakes, side } from '../../content/moon.js';
import { pitch, anchor, waterline } from './waterline.js';
import { origami } from './origami.js';
import { spirit } from './sky.js';
import { frameAt } from './clearing.js';
import { discard } from './shapes.js';

export function moonpond(part, id) {
  const p = lakes[id],
    scene = new Scene(),
    camera = new OrthographicCamera(-4, 4, 4, -4, 0.1, 90);
  camera.position.set(0, 25 * Math.sin(pitch), 25 * Math.cos(pitch));
  camera.lookAt(0, 0, 0);
  scene.background = new Color(0x0e2640);
  const key = new DirectionalLight(0xffeacf, 2.13);
  key.position.set(-4, 8, 5);
  scene.add(key, new HemisphereLight(0xdbedff, 0x91a6ed, 1.909));
  const animate = waterline(scene, part, p),
    skiff = origami(scene, part),
    { boat } = skiff;
  const reward = new Group();
  reward.name = 'celebrate';
  scene.add(reward);
  const friend = spirit(reward, part, { id: p.spirit, crown: false });
  friend.rotation.x = -pitch;
  let prev,
    points = [],
    tween = 1,
    seconds = 0.4;
  function sync(next) {
    skiff.seat(next.pair);
    if (prev?.path === next.path) return;
    const { pos, path } = next;
    const advance = prev && path.length === prev.path.length + 1 && path.startsWith(prev.path);
    // The rules supply every intermediate square. Never draw a straight line across a warp.
    points = advance ? [prev.pos.at, ...pos.trail] : [pos.at];
    seconds = Math.min(0.76, 0.18 + points.length * 0.073);
    tween = advance ? 0 : 1;
    prev = next;
  }
  function frame(w, h, rect, t, dt) {
    frameAt(camera, w, h, rect, side);
    tween = Math.min(1, tween + dt / seconds);
    const along = (points.length - 1) * tween * tween * (3 - 2 * tween),
      n = Math.floor(along),
      frac = along - n;
    const a = points[n],
      b = points[n + 1] ?? a,
      from = anchor(a),
      to = anchor(b);
    const jump = a !== b && p.gates.includes(a) && p.gates.includes(b);
    boat.position.lerpVectors(from, to, jump ? Number(frac >= 0.5) : frac);
    boat.scale.setScalar(jump ? Math.abs(frac * 2 - 1) : 1);
    skiff.bob(t, tween < 1, Math.atan2(from.x - to.x, from.z - to.z));
    // Center the kitten within the projected square rather than above its northern edge.
    boat.position.z += 0.167;
    animate(t, prev.pos.stars);
    reward.visible = prev.pos.done && tween === 1;
    if (reward.visible)
      reward.position.set(to.x + 0.826, 0.61 + 0.074 * Math.cos(t * 2), to.z - 0.404);
    scene.userData.pond = `${id}:${tween === 1 ? prev.pos.at : 'gliding'}`;
    scene.userData.drift = `${boat.position.x.toFixed(3)}:${boat.position.z.toFixed(3)}`;
  }
  return { sync, frame, anchor, camera, scene, dispose: () => discard(scene) };
}
