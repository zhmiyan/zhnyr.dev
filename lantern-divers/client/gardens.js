import * as T from "./vendor/three.module.js";
import { builder } from "./models.js";
import { glowMap } from "./reef.js";
import { spring, beds } from "./shared/bloom.js";
import { lineOpen } from "./shared/world.js";

const tau = Math.PI * 2,
  cream = "#fff4c5";
const radial = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
function rootRing(scene, site, index) {
  const group = new T.Group();
  group.position.fromArray(site.at);
  scene.add(group);
  const { add, beam, flush } = builder(group);
  // A broken stone plinth and long tapered roots give each island a readable
  // silhouette from underneath, without adding any collision to the district.
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13,
      r = 1.06 + 0.16 * Math.sin(i * 2.53),
      size = 0.4 + 0.12 * Math.cos(i * 1.41);
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    add(
      "stone",
      i % 2 ? "#355e65" : "#28485e",
      [x, -1.59, z],
      [size, 0.24 + size * 0.4, 0.46],
      [a, a * 0.31, 0],
    );
    add(
      "twig",
      "#385361",
      [x * 0.84, -2.06, z * 0.84],
      [0.18, 0.96 + 0.69 * Math.cos(i), 0.18],
      [0, -a, -0.18],
    );
    add(
      "gem",
      site.color,
      [x, -1.17, z],
      [0.058, 0.109, 0.058],
      [0, a, 0],
      true,
    );
    if (i % 2 === 0) {
      beam("#389a91", [x, -1.42, z], [x * 1.15, -0.86, z * 1.15], 0.052);
      add(
        "gem",
        "#65c5a1",
        [x * 1.22, -0.73, z * 1.22],
        [0.155, 0.332, 0.08],
        [0, -a, -0.48],
      );
    }
  }
  add("stone", "#20465c", [0, -1.75, 0], [1.26, 0.77, 1.27]);
  add("drum", "#977153", [0, -1.28, 0], [1.09, 0.12, 1.09]);
  add(
    "ring",
    site.color,
    [0, -1.198, 0],
    [1, 1, 0.54],
    [Math.PI / 2, 0, 0],
    true,
  );
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7;
    add(
      "ball",
      index ? "#477487" : "#e78552",
      radial(a, 0.31, -0.84),
      [0.21, 0.54, 0.185],
      [0, -a, -0.55],
    );
  }
  add("gem", site.color, [0, -0.29, 0], [0.23, 0.5, 0.23], [0, 0.2, 0], true);
  flush();
  return group;
}
function gardenModel(scene, site, index, map) {
  const group = rootRing(scene, site, index),
    flower = new T.Group();
  group.add(flower);
  flower.position.y = -1.24;
  const { add, beam, flush } = builder(flower);
  const glow = (at, r) => add("ball", cream, at, [r, r, r], undefined, true);
  if (index === 0) {
    // The luminous seed source has two tiers of overlapping amber petals.
    for (let i = 0; i < 18; i++) {
      const a = (i * tau) / 9 + (i < 9 ? 0 : 0.35),
        high = i < 9;
      add(
        "ball",
        high ? "#ffcc59" : "#fc7140",
        radial(a, high ? 0.49 : 0.86, high ? 1.2 : 0.81),
        [0.3, 0.79, 0.143],
        [0, Math.PI / 2 - a, high ? -0.55 : -1.08],
      );
      glow(radial(a, high ? 0.77 : 1.47, high ? 1.89 : 1.13), 0.057);
    }
    add("ball", cream, [0, 1.48, 0], [0.4, 0.405, 0.4], undefined, true);
  } else if (index === 1) {
    // Antler fans form an open cup. Thin branches are batched, not per-frame meshes.
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8,
        h = 2.1 + 0.38 * Math.cos(i * 4.3);
      const fork = radial(a, 1.09, h * 0.56),
        end = radial(a, 1.46, h);
      beam("#b84a47", radial(a, 0.42, 0.08), fork, 0.115);
      beam("#ed674e", fork, end, 0.084);
      glow(end, 0.093);
      for (const side of [-1, 1]) {
        const mid = radial(a + side * 0.24, 1.69, h * 0.72),
          tip = radial(a + side * 0.27, 1.7, h * 0.96);
        beam("#ff7957", fork, mid, 0.064);
        beam(site.color, mid, tip, 0.044, true);
        glow(tip, 0.075);
      }
    }
  } else if (index === 2) {
    // Glass bells on arced stems, with luminous stamens hanging underneath.
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9,
        h = 2.05 + 0.92 * Math.sin(i * 3.6),
        r = 1.1 + 0.43 * Math.cos(i * 1.6);
      const tip = radial(a, r, h),
        neck = radial(a, 0.59, h + 0.29);
      beam("#705aa8", radial(a, 0.34, 0.18), neck, 0.049);
      beam("#b79bff", neck, tip, 0.034, true);
      add("ball", "#885dcc", tip, [0.34, 0.28, 0.34]);
      add(
        "drum",
        site.color,
        radial(a, r, h - 0.109),
        [0.35, 0.057, 0.35],
        undefined,
        true,
      );
      for (let j = -1; j <= 1; j++) {
        const dot = radial(a + 0.102 * j, r, h - 0.57 + 0.11 * Math.abs(j));
        beam("#ece3ff", tip, dot, 0.012, true);
        glow(dot, 0.055);
      }
    }
  } else {
    // A fluted sea fan, three large fronds curling toward the surface.
    for (let side = 0; side < 3; side++)
      for (let i = -6; i <= 6; i++) {
        const a = (side * tau) / 3 + i * 0.116,
          h = 2.7 - i * i * 0.037,
          r = 1.28 + Math.abs(i) * 0.086;
        const base = radial((side * tau) / 3, 0.43, 0.08),
          arc = radial(a, r, h * 0.67),
          tip = radial(a, r - 0.13, h);
        beam(i % 2 ? "#288487" : "#216e76", base, arc, 0.103);
        beam(i % 2 ? "#43eab7" : "#76f9c8", arc, tip, 0.088);
        glow(tip, i % 2 ? 0.044 : 0.072);
      }
  }
  flush();
  const aura = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color: site.color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  group.add(aura);
  aura.scale.setScalar(4.62);
  return { group, flower, site, aura, growth: -1 };
}
function swarm(scene, count) {
  const m = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial(),
    count,
  );
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return m;
}
export function gardens(scene, d, bloom) {
  const map = glowMap(),
    all = [spring, ...beds].map((a, i) => gardenModel(scene, a, i, map));
  const drift = swarm(scene, 21),
    sparks = swarm(scene, 39),
    school = swarm(scene, 11),
    dummy = new T.Object3D(),
    loc = new T.Vector3();
  const motes = [drift, sparks, school];
  let stamp = 0,
    burst = null,
    room = null,
    age = 0;
  function show(mesh, i, x, y, z, r, angle = 0) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0.4, angle, 0.45);
    dummy.scale.set(r * 0.68, r * 1.35, r * 0.73);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  function paint(mesh, palette) {
    const c = new T.Color();
    for (let i = 0; i < mesh.count; i++)
      mesh.setColorAt(i, c.set(palette[i % palette.length]));
    mesh.instanceColor.needsUpdate = true;
  }
  paint(
    school,
    beds.map((a) => a.color),
  );
  let pollen = null;
  return function tick(t, s, local, camera, right, dt, hidden, reduced) {
    if (room !== s.id) {
      room = s.id;
      burst = null;
      stamp = bloom.serial;
      for (const it of all) it.growth = -1;
    }
    if (stamp !== bloom.serial) {
      stamp = bloom.serial;
      burst = bloom.latest;
      age = 0;
      paint(sparks, [cream, burst.color, burst.color]);
    }
    age += dt;
    const active =
      !s.quest && bloom.pin ? bloom.cargo || bloom.pin.source : null;
    for (const it of all) {
      const { site, group, flower, aura } = it;
      const open = site === spring || bloom.opened.has(site.id);
      if (it.growth < 0 || reduced || !open) it.growth = Number(open);
      it.growth = Math.min(1, it.growth + dt * (open ? 0.93 : 0));
      flower.visible = it.growth > 0;
      const k = 1 - (1 - it.growth) ** 3;
      flower.scale.set(k, 0.01 + k * (0.99 + 0.03 * Math.sin(t * 1.31)), k);
      flower.rotation.y = 0.093 * Math.cos(t * 0.79);
      group.visible =
        camera.position.distanceToSquared(group.position) <
        (active === site ? 900 : 324);
      aura.material.opacity =
        active === site ? 0.64 + 0.14 * Math.cos(t * 3) : open ? 0.27 : 0.098;
    }
    for (const m of motes) m.visible = false;
    if (hidden) return;
    const courier = s.crew.find((p) => p.slot === bloom.courier);
    if (courier) {
      if (courier.slot === s.you) loc.copy(local);
      else loc.fromArray(courier.pos);
      if (pollen !== bloom.cargo) {
        pollen = bloom.cargo;
        paint(drift, [pollen.color, cream, "#ffd94e"]);
      }
      drift.visible = true;
      for (let i = 0; i < drift.count; i++) {
        const a = i * 2.4 + t * 2.6,
          r = 0.73 + 0.12 * Math.sin(t + i);
        show(
          drift,
          i,
          loc.x + Math.cos(a) * r,
          loc.y + 0.65 - i * 0.061 + 0.14 * Math.cos(a * 1.7),
          loc.z + Math.sin(a) * r,
          0.057 + (i % 4) * 0.012,
          a,
        );
      }
    }
    if (burst && age < 2.1 && !reduced) {
      sparks.visible = true;
      const [x, y, z] = burst.at;
      for (let i = 0; i < sparks.count; i++) {
        const a = i * 2.4,
          r = (1 - Math.exp(-age * 2)) * (1.12 + (i % 6) * 0.39);
        show(
          sparks,
          i,
          x + Math.cos(a) * r,
          y - 0.34 + age * (0.36 + (i % 7) * 0.24),
          z + Math.sin(a) * r,
          0.106 * (1 - age / 2.1),
          a,
        );
      }
    }
    if (bloom.lights && !courier) {
      school.visible = true;
      for (let i = 0; i < school.count; i++) {
        const a = t * 1.47 + i * 2.4,
          side = Math.min(1.32, camera.aspect * 1.52) * Math.cos(a);
        loc.copy(local).addScaledVector(right, side);
        loc.y += 0.8 + 0.18 * Math.sin(a * 2) + 0.21 * Math.cos(a);
        const valid =
          loc.y < -0.08 && lineOpen(d, local.toArray(), loc.toArray(), 0.09);
        show(school, i, loc.x, loc.y, loc.z, valid ? 0.069 : 0, a);
      }
    }
    for (const m of motes) if (m.visible) m.instanceMatrix.needsUpdate = true;
  };
}
