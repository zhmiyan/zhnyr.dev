import * as T from "./vendor/three.module.js";
import { builder } from "./models.js";
import { glowMap } from "./reef.js";
import { bridges } from "./shared/twins.js";

const gold = "#ffc06e",
  ice = "#85edff",
  pearl = "#fff4d5",
  brass = "#b76c32",
  tau = 2 * Math.PI;
const v = (x, y, z) => new T.Vector3(x, y, z);
function halo(parent, map, color, scale) {
  const light = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      opacity: 0.47,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  light.scale.set(scale, scale, 1);
  parent.add(light);
  return light;
}
function shapes(parent, path, color, z) {
  const m = new T.Mesh(
    new T.ShapeGeometry(path, 14),
    new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
  );
  m.position.z = z;
  parent.add(m);
}
// A pair of articulated, long-tailed luna wings, with a translucent-looking
// mint inset, gilded veins and oceli. Made once, never rebuilt per frame.
function moth(scene, map) {
  const body = new T.Group(),
    wings = [];
  scene.add(body);
  const spine = builder(body);
  spine.add("gem", pearl, [0, 0, 0], [0.072, 0.38, 0.075], undefined, true);
  spine.add(
    "ball",
    "#f5b978",
    [0, 0.21, 0.01],
    [0.093, 0.1, 0.086],
    undefined,
    true,
  );
  for (const side of [-1, 1]) {
    spine.beam(pearl, [0, 0.24, 0], [side * 0.18, 0.43, 0.03], 0.012, true);
    spine.add(
      "ball",
      ice,
      [side * 0.18, 0.43, 0.03],
      [0.025, 0.025, 0.025],
      undefined,
      true,
    );
    const wing = new T.Group();
    body.add(wing);
    wing.scale.x = side;
    wings.push(wing);
    const outline = new T.Shape();
    outline.moveTo(0, 0.17);
    outline.bezierCurveTo(0.23, 0.58, 0.7, 0.82, 1.09, 0.71);
    outline.bezierCurveTo(0.9, 0.51, 1.09, 0.1, 0.56, -0.04);
    outline.bezierCurveTo(0.96, -0.15, 0.58, -0.52, 0.32, -0.8);
    outline.quadraticCurveTo(0.46, -0.46, 0.19, -0.4);
    outline.quadraticCurveTo(0.04, -0.35, 0, 0.17);
    shapes(wing, outline, "#2f8eac", 0);
    const upper = new T.Shape();
    upper.moveTo(0.045, 0.13);
    upper.quadraticCurveTo(0.45, 0.76, 1.01, 0.68);
    upper.bezierCurveTo(0.84, 0.48, 0.91, 0.14, 0.53, 0.04);
    upper.lineTo(0.045, 0.13);
    shapes(wing, upper, "#99f0d8", 0.012);
    const lower = new T.Shape();
    lower.moveTo(0.075, 0.04);
    lower.bezierCurveTo(0.74, 0.08, 0.81, -0.19, 0.42, -0.53);
    lower.bezierCurveTo(0.37, -0.22, 0.11, -0.46, 0.075, 0.04);
    shapes(wing, lower, "#b2afff", 0.015);
    const b = builder(wing);
    for (const [x, y] of [
      [0.97, 0.68],
      [0.85, 0.37],
      [0.62, 0.09],
      [0.42, -0.4],
      [0.58, -0.2],
    ])
      b.beam("#fff2b5", [0.03, 0.1, 0.035], [x, y, 0.035], 0.009, true);
    for (const [x, y, r] of [
      [0.62, 0.38, 0.107],
      [0.37, -0.18, 0.079],
    ]) {
      b.add("ball", "#095478", [x, y, 0.055], [r, r, 0.017], undefined, true);
      b.add("ring", gold, [x, y, 0.067], [r, r, r], undefined, true);
      b.add(
        "gem",
        pearl,
        [x, y, 0.082],
        [r * 0.45, r * 0.72, 0.018],
        undefined,
        true,
      );
    }
    for (let i = 0; i < 6; i++)
      b.add(
        "gem",
        pearl,
        [0.91 - i * 0.053, 0.54 - i * 0.082, 0.045],
        [0.019, 0.035, 0.019],
        undefined,
        true,
      );
    b.flush();
  }
  spine.flush();
  halo(body, map, ice, 3).material.opacity = 0.17;
  return {
    body,
    fly(time) {
      wings.forEach((w, i) => {
        w.rotation.y = (i ? 1 : -1) * (0.24 + 0.51 * Math.sin(time * 4.9));
      });
    },
  };
}
function lantern(parent, moon, map) {
  const rig = new T.Group(),
    light = new T.Group(),
    color = moon ? ice : gold;
  parent.add(rig);
  rig.add(light);
  const fixed = builder(rig),
    hot = builder(light);
  for (const y of [-0.94, 0.94]) {
    fixed.add("drum", brass, [0, y, 0], [0.43, 0.13, 0.43]);
    fixed.add(
      "drum",
      color,
      [0, y * 0.89, 0],
      [0.38, 0.053, 0.38],
      undefined,
      true,
    );
    fixed.add(
      "gem",
      pearl,
      [0, y * 1.26, 0],
      [0.13, 0.24, 0.13],
      undefined,
      true,
    );
  }
  for (const side of [-1, 1]) {
    fixed.beam(brass, [side * 0.27, -0.9, 0], [side * 0.84, 0, 0], 0.045);
    fixed.beam(brass, [side * 0.84, 0, 0], [side * 0.27, 0.9, 0], 0.045);
    fixed.add(
      "gem",
      color,
      [side * 0.84, 0, 0],
      [0.067, 0.17, 0.08],
      undefined,
      true,
    );
  }
  fixed.add("ring", color, [0, 0, 0], [0.66, 0.66, 0.66], undefined, true);
  if (moon) {
    const crescent = new T.Shape();
    crescent.moveTo(0.27, 0.46);
    crescent.bezierCurveTo(-0.68, 0.64, -0.69, -0.68, 0.27, -0.46);
    crescent.bezierCurveTo(-0.19, -0.23, -0.19, 0.23, 0.27, 0.46);
    shapes(rig, crescent, ice, 0.035);
    fixed.add(
      "gem",
      pearl,
      [0.25, 0.04, 0.075],
      [0.09, 0.17, 0.06],
      undefined,
      true,
    );
  } else {
    fixed.add(
      "ball",
      "#ffe286",
      [0, 0, 0],
      [0.29, 0.29, 0.22],
      undefined,
      true,
    );
    for (let j = 0; j < 10; j++) {
      const q = (j * tau) / 10;
      fixed.add(
        "gem",
        gold,
        [Math.sin(q) * 0.45, Math.cos(q) * 0.45, 0],
        [0.046, 0.127, 0.04],
        [0, 0, -q],
        true,
      );
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    hot.add(
      "gem",
      pearl,
      [Math.sin(a) * 1.13, Math.cos(a) * 1.13, 0],
      [0.032, 0.11, 0.043],
      [0, 0, -a],
      true,
    );
  }
  fixed.flush();
  hot.flush();
  const glow = halo(rig, map, color, 3.6);
  return { rig, light, glow };
}
function span(b, parent, map) {
  const group = new T.Group(),
    arch = new T.Group();
  parent.add(group);
  arch.position.fromArray(b.at);
  group.add(arch);
  const detail = builder(arch);
  for (const [r, col] of [
    [1.69, b.tint],
    [1.93, "#745043"],
  ])
    detail.add("ring", col, [0, 0, 0], [r, r, r * 0.45], undefined, true);
  for (let j = 0; j < 28; j++) {
    const a = (tau * j) / 28;
    detail.add(
      "gem",
      j % 7 ? b.tint : pearl,
      [1.92 * Math.sin(a), 1.92 * Math.cos(a), 0.08],
      [j % 7 ? 0.057 : 0.13, j % 7 ? 0.14 : 0.34, 0.08],
      [0, 0, -a],
      true,
    );
  }
  detail.flush();
  const glow = halo(arch, map, b.tint, 6.4);
  const cords = b.posts.map((post, side) => {
    const points = [],
      start = v(...post),
      end = v(...b.at);
    end.y += 1.65;
    for (let i = 0; i <= 48; i++) {
      const f = i / 48,
        at = start.clone().lerp(end, f);
      at.y += Math.sin(Math.PI * f) * 1.05;
      points.push(at);
    }
    const geometry = new T.BufferGeometry().setFromPoints(points),
      color = side ? ice : gold;
    const thread = new T.Line(
      geometry,
      new T.LineBasicMaterial({ color, transparent: true, opacity: 0.8 }),
    );
    thread.add(
      new T.Points(
        geometry,
        new T.PointsMaterial({
          color,
          size: 0.091,
          map,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
    );
    group.add(thread);
    return thread;
  });
  return { group, arch, glow, cords };
}
export function skyloom(scene, t) {
  const world = new T.Group(),
    forward = v(0, 0, 0),
    to = v(0, 0, 0);
  scene.add(world);
  let lamps,
    spans,
    pet,
    map,
    wasDone = false,
    reveal = 0;
  return (s, local, right, camera, time, hidden, reduced, dt) => {
    const active = t.pinned && !s.quest && !hidden;
    world.visible = active;
    if (!t.done) wasDone = false;
    if (active && !lamps) {
      map ??= glowMap();
      lamps = [lantern(world, false, map), lantern(world, true, map)];
      spans = bridges.map((b) => span(b, world, map));
    }
    if (active) {
      lamps.forEach(({ rig, light, glow }, i) => {
        rig.visible = !t.done;
        if (t.done) return;
        rig.position.fromArray(t.current.posts[i]);
        rig.position.y += 0.07 * Math.sin(1.5 * time + i);
        rig.scale.setScalar(t.open ? 0.42 : 1);
        rig.quaternion.copy(camera.quaternion);
        light.visible = t.lit[i] != null;
        light.rotation.z = time * 0.47;
        glow.material.opacity = light.visible
          ? 0.79
          : 0.13 + 0.05 * Math.sin(time * 2);
      });
      spans.forEach(({ group, arch, glow, cords }, i) => {
        const past = i < t.step;
        group.visible = past || i === t.step;
        if (!group.visible) return;
        arch.visible = !t.done && (past || t.open);
        arch.quaternion.copy(camera.quaternion);
        arch.rotateZ(0.1 * time);
        glow.material.opacity = past
          ? 0.12
          : 0.29 + 0.09 * Math.sin(time * 2.8);
        cords.forEach((thread, j) => {
          thread.visible = past || t.lit[j] != null;
          thread.material.opacity = past ? 0.34 : 0.94;
        });
      });
    }
    if (active && t.done && !wasDone) {
      wasDone = true;
      reveal = reduced ? 0 : 5.5;
    }
    if (!active) reveal = 0;
    const show = !hidden && (t.worn || reveal > 0);
    if (!show) {
      if (pet) pet.body.visible = false;
      return;
    }
    map ??= glowMap();
    pet ??= moth(scene, map);
    pet.body.visible = true;
    reveal = Math.max(0, reveal - dt);
    const bloom = Math.min(1, reveal / 1.8);
    camera.getWorldDirection(forward);
    to.copy(local)
      .addScaledVector(
        right,
        Math.min(1, camera.aspect * 1.42) *
          (0.98 + 0.18 * Math.cos(time * 1.12) + 0.62 * bloom),
      )
      .addScaledVector(forward, 0.46 + 1.16 * bloom);
    to.y += 0.72 + 0.19 * Math.sin(time * 1.8) + 0.63 * bloom;
    pet.body.position.copy(to);
    pet.body.quaternion.copy(camera.quaternion);
    pet.body.rotateZ(0.09 * Math.cos(time * 1.8));
    pet.body.scale.setScalar(
      (0.33 + 1.14 * bloom) * Math.min(1, camera.aspect * 1.5),
    );
    pet.fly(time);
  };
}
