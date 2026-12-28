import { Color, DirectionalLight, HemisphereLight, OrthographicCamera, Scene } from 'three';
import { fields } from '../../content/scouts.js';
import { incline } from '../ranging.js';
import { critter } from './puddle.js';
import { hatchling } from './hatchling.js';
import { discard } from './shapes.js';
import { wilds } from './wilds.js';

// Retain a short breadcrumb trail measured by distance, not frame count: the little
// ones round the corner their guide actually took, even on a slow display.
function footprints() {
  let points = [];
  return {
    reset() {
      points = [];
    },
    step(x, z) {
      if (!points.length || Math.hypot(x - points[0].x, z - points[0].z) >= 0.08) {
        points.unshift({ x, z });
        if (points.length > 55) points.pop();
      }
    },
    behind(m) {
      let a = points[0];
      for (let i = 1; i < points.length; i++) {
        const b = points[i],
          d = Math.hypot(b.x - a.x, b.z - a.z);
        if (m <= d) return { x: a.x + ((b.x - a.x) * m) / d, z: a.z + ((b.z - a.z) * m) / d };
        m -= d;
        a = b;
      }
      return { x: a.x - m * 0.73, z: a.z + m * 0.4 };
    },
  };
}
function guide(scene, part, guest) {
  const model = critter(scene, part, guest ? 'neighbor' : 'kit');
  model.name = guest ? 'friend' : 'scout';
  model.scale.setScalar(1.38);
  model.visible = false;
  const halo = part(scene, null, ({ log }) => {
    log(guest ? 0x875ccc : 0x235c50, 0, 0, 0, 0.577, 0.021, 0.453);
    log(guest ? 0xe2bcff : 0xffbf32, 0, 0.014, 0, 0.476, 0.02, 0.364);
  });
  const path = footprints();
  let heading = 0;
  function move(p, t, dt) {
    if (!p) {
      model.visible = halo.visible = false;
      path.reset();
      return;
    }
    const pos = model.position;
    const dx = p.x - pos.x,
      dz = p.z - pos.z,
      moving = model.visible && Math.hypot(dx, dz) > 0.012;
    // Only the neighbor is eased. The local cat and its camera use the same predicted point.
    const a = guest && model.visible && dt < 1 ? 1 - Math.exp(-dt * 17) : 1;
    pos.x += dx * a;
    pos.z += dz * a;
    if (moving) heading = Math.atan2(dx, dz);
    const d = heading - model.rotation.y;
    model.rotation.y +=
      Math.atan2(Math.sin(d), Math.cos(d)) * (dt >= 1 ? 1 : 1 - Math.exp(-dt * 22));
    model.rotation.x = -0.29;
    model.rotation.z = moving ? Math.sin(t * 18) * 0.07 : 0;
    pos.y = 0.122 + (moving ? 0.085 * Math.abs(Math.sin(t * 15)) : 0.014 * Math.sin(t * 2));
    model.visible = halo.visible = true;
    halo.position.set(pos.x, 0.094, pos.z);
    path.step(pos.x, pos.z);
  }
  return { move, path };
}
export function habitat(part, place) {
  const f = fields[place],
    scene = new Scene(),
    camera = new OrthographicCamera(-6, 6, 5, -5, 0.1, 96);
  camera.position.set(0, 38 * Math.sin(incline), 38 * Math.cos(incline));
  camera.lookAt(0, 0, 0);
  scene.background = new Color(f.water);
  const sun = new DirectionalLight(f.sky, 1.92);
  sun.position.set(-5, 11, 6);
  scene.add(sun, new HemisphereLight(0xfffbe7, 0xf8ceb4, 1.83));
  const breathe = wilds(scene, part, place),
    scouts = [guide(scene, part, false), guide(scene, part, true)];
  const family = f.babies.map((b) => {
    const small = hatchling(scene, part, b.id);
    small.position.set(b.x, 0.045, b.z);
    small.rotation.x = -0.22;
    const shade = part(scene, null, ({ log }) => log(0x746245, 0, 0, 0, 0.41, 0.024, 0.228));
    return { small, shade };
  });
  function frame(width, height, { cam, me, w, i, wide }, t, dt) {
    const { scale, cx, cy } = cam;
    camera.left = -cx / scale;
    camera.right = (width - cx) / scale;
    camera.top = cy / scale;
    camera.bottom = (cy - height) / scale;
    camera.updateProjectionMatrix();
    breathe(t);
    scouts[0].move(me, t, dt);
    scouts[1].move(w.players[1 - i], t, dt);
    for (const [k, { small, shade }] of family.entries()) {
      const bank = w.safe.indexOf(k),
        leader = w.players.findIndex((p) => p?.trail.includes(k));
      let pt = f.babies[k];
      if (bank >= 0) pt = { x: (bank - 1) * 0.81, z: 0.84 };
      else if (leader >= 0) {
        const at = w.players[leader].trail.indexOf(k);
        pt = scouts[Number(leader !== i)].path.behind(1.04 + at * 0.91);
      }
      small.position.set(pt.x, 0.115 + Math.sin(t * 2.65 + k) * 0.022, pt.z);
      small.rotation.y = 0.14 + 0.14 * Math.sin(t * 2.4 + k);
      small.scale.setScalar(bank >= 0 ? 0.67 : leader >= 0 ? 0.82 : wide ? 1.09 : 1);
      shade.position.set(pt.x, 0.095, pt.z);
      shade.scale.setScalar(small.scale.x);
    }
  }
  return {
    scene,
    camera,
    frame,
    dispose() {
      discard(scene);
    },
  };
}
