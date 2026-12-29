import * as T from "./vendor/three.module.js";
import { builder } from "./models.js";
import { glowMap } from "./reef.js";
import { windowAt, foxFrame } from "./shared/foxfire.js";

const gold = "#ffda70",
  ivory = "#fff2ce",
  ink = "#342c47",
  red = "#df492a",
  copper = "#f89b48";
const tau = Math.PI * 2;
function haze(parent, map, tint, radius) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color: tint,
      blending: T.AdditiveBlending,
      opacity: 0.47,
      transparent: true,
      depthWrite: false,
    }),
  );
  s.scale.set(radius, radius, 1);
  parent.add(s);
  return s;
}
// One batched shrine moves between successive stops. Don't allocate a new
// set of buffers per leg, and don't build it for a diver on another course.
function create(scene) {
  const gate = new T.Group(),
    animal = new T.Group(),
    root = new T.Group(),
    mist = glowMap();
  root.add(gate, animal);
  scene.add(root);
  const { add, beam, flush } = builder(gate);
  for (const side of [-1, 1]) {
    const x = 1.59 * side;
    add("drum", red, [x, 0, 0], [0.122, 3.64, 0.122], undefined, true);
    for (const y of [-1.59, -1.1, 1.12, 1.55]) {
      add("drum", ink, [x, y, 0], [0.161, 0.15, 0.161], undefined, true);
      add(
        "drum",
        gold,
        [x, y + 0.09, 0],
        [0.158, 0.035, 0.158],
        undefined,
        true,
      );
    }
    add("stone", "#285265", [x, -1.77, 0], [0.53, 0.4, 0.5]);
    add("drum", "#35535c", [x, -1.47, 0], [0.32, 0.14, 0.34]);
    beam(copper, [0, 1.73, 0], [side * 2.33, 1.92, 0], 0.097, true, "box");
    beam(ink, [0, 1.91, 0], [side * 2.45, 2.11, 0], 0.162, true, "box");
    const lx = side * 2;
    add("drum", gold, [lx, 1.47, 0], [0.018, 0.67, 0.018], undefined, true);
    add("ball", "#ff863f", [lx, 1, 0], [0.215, 0.31, 0.215], undefined, true);
    for (const top of [-1, 1]) {
      add(
        "drum",
        ink,
        [lx, 1 + 0.28 * top, 0],
        [0.14, 0.085, 0.14],
        undefined,
        true,
      );
      add(
        "drum",
        ivory,
        [lx, 1 + 0.12 * top, 0],
        [0.206, 0.023, 0.206],
        undefined,
        true,
      );
    }
    add("twig", red, [lx, 0.54, 0], [0.061, 0.31, 0.061], undefined, true);
    const fire = haze(gate, mist, copper, 1.9);
    fire.position.set(lx, 1, 0.13);
    for (let n = 0; n < 4; n++) {
      const u = n * 0.38,
        v = (n + 1) * 0.38,
        y = (x) => 0.68 + 0.14 * x * x;
      beam(gold, [u * side, y(u), 0.11], [v * side, y(v), 0.11], 0.021, true);
      if (n)
        add(
          "box",
          ivory,
          [u * side, y(u) - 0.12, 0.11],
          [0.093, 0.23, 0.026],
          [0, 0, -0.15 * side],
          true,
        );
    }
  }
  add("box", red, [0, 1.24, 0], [3.98, 0.15, 0.17], undefined, true);
  add("box", gold, [0, 1.53, 0], [0.51, 0.67, 0.15], undefined, true);
  add("box", ink, [0, 1.53, 0.06], [0.44, 0.59, 0.13], undefined, true);
  add("gem", ivory, [0, 1.53, 0.15], [0.16, 0.23, 0.08], undefined, true);
  flush();
  const ring = new T.Mesh(
    new T.TorusGeometry(0.87, 0.026, 6, 54),
    new T.MeshBasicMaterial({ color: gold }),
  );
  ring.position.y = -0.27;
  gate.add(ring);
  const lamp = new T.Mesh(
    new T.OctahedronGeometry(0.21),
    new T.MeshBasicMaterial({ color: ivory }),
  );
  lamp.position.y = -0.27;
  lamp.scale.y = 1.4;
  gate.add(lamp);
  const glow = haze(gate, mist, gold, 2.68);
  glow.position.copy(lamp.position);
  const point = new T.Mesh(new T.OctahedronGeometry(0.1), lamp.material);
  gate.add(point);
  const coat = new T.TextureLoader().load(
    new URL("./nori.webp", import.meta.url).href,
  );
  coat.colorSpace = T.SRGBColorSpace;
  coat.repeat.set(0.5, 1);
  const fox = new T.Sprite(
    new T.SpriteMaterial({
      map: coat,
      transparent: true,
      alphaTest: 0.08,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  fox.renderOrder = 2;
  animal.add(fox);
  const warm = haze(animal, mist, "#ff9b40", 2.55);
  warm.material.opacity = 0.4;
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: gold }),
    28,
  );
  sparks.frustumCulled = false;
  root.add(sparks);
  return { root, gate, animal, fox, coat, glow, point, lamp, ring, sparks };
}
export function foxShrines(scene, f) {
  const forward = new T.Vector3(),
    aim = new T.Vector3(),
    dummy = new T.Object3D();
  let rig,
    was = false,
    step = -1,
    leader = null,
    celebrate = 0;
  return (s, local, right, camera, t, hidden, reduced, dt) => {
    if (!f.pinned || s.quest || hidden) {
      if (rig) rig.root.visible = false;
      was = false;
      return;
    }
    rig ??= create(scene);
    const { root, gate, animal, fox, coat, glow, point, lamp, ring, sparks } =
      rig;
    root.visible = true;
    const current = f.current,
      clock = windowAt(s.now),
      golden = clock.bright && f.leader != null;
    if (step !== f.step || leader !== f.leader) {
      celebrate = was && step < f.step && !reduced ? 1.55 : 0;
      step = f.step;
      leader = f.leader;
    }
    celebrate = Math.max(0, celebrate - dt);
    const burst = Math.sin((celebrate / 1.55) * Math.PI),
      near = f.leader == null;
    gate.position.fromArray(current.at);
    gate.visible = !near;
    if (gate.visible) gate.position.y += 0.48;
    const center = gate.position;
    if (gate.visible) {
      gate.rotation.y = Math.atan2(
        camera.position.x - center.x,
        camera.position.z - center.z,
      );
      ring.material.color.set(golden ? gold : current.color);
      glow.material.color.copy(ring.material.color);
      glow.material.opacity = golden ? 0.77 : 0.33;
      lamp.rotation.y = t * 1.8;
      const theta = (reduced ? 0 : clock.phase * tau) + Math.PI * 0.5;
      point.position.set(
        Math.cos(theta) * 0.87,
        Math.sin(theta) * 0.87 - 0.27,
        0,
      );
      point.scale.setScalar(golden ? 1.6 : 1);
    }
    const holder =
      f.leader == null ? null : s.crew.find((m) => m.slot === f.leader);
    const { side, size } = foxFrame(
      camera.aspect,
      !!holder,
      f.done,
      center.distanceTo(local),
    );
    camera.getWorldDirection(forward);
    if (!holder) {
      aim.copy(center).addScaledVector(right, side);
      aim.y += 0.54;
    } else {
      if (holder.slot === s.you) aim.copy(local);
      else aim.fromArray(holder.pos);
      aim
        .addScaledVector(right, side * (1 + 0.048 * Math.cos(t * 1.5)))
        .addScaledVector(forward, 0.56);
      aim.y += 0.17 + burst * 0.44;
    }
    aim.y += Math.sin(t * 2.7) * 0.13;
    if (!was || reduced || animal.position.distanceToSquared(aim) > 36)
      animal.position.copy(aim);
    else animal.position.lerp(aim, 1 - Math.exp(-dt * 5.8));
    const happy = f.done || celebrate > 0.12;
    coat.offset.x = happy ? 0.5 : 0;
    fox.material.rotation = 0.1 * Math.cos(2 * t);
    fox.scale.set(
      size * (1 + burst * 0.22),
      size * (1 + burst * 0.22 + 0.025 * Math.sin(t * 5)),
      1,
    );
    for (let i = 0; i < sparks.count; i++) {
      const u = i / 28,
        angle = i * 2.399 + t * 0.61,
        r = (0.64 + 0.63 * u + burst * 1.06) * (near ? 1.5 : 0.74);
      dummy.position
        .copy(animal.position)
        .addScaledVector(right, r * Math.cos(angle))
        .addScaledVector(forward, r * Math.sin(angle));
      dummy.position.y +=
        r * Math.sin(3 * angle + u) + 0.31 * Math.sin(angle * 0.7);
      dummy.scale.setScalar(
        (0.017 + 0.011 * Math.sin(3 * t + i)) * (1 + burst),
      );
      dummy.scale.y *= 1.85;
      dummy.updateMatrix();
      sparks.setMatrixAt(i, dummy.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
    was = true;
  };
}
