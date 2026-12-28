import * as T from "./vendor/three.module.js";
import { builder, piece } from "./models.js";
import { glowMap } from "./reef.js";
import { lineOpen } from "./shared/world.js";

// One rig per pup for its whole life: caught, gliding free, or a shoulder
// companion. Shared materials are never recolored when the player switches.
function pup(site, scene) {
  const root = new T.Group(),
    { add, flush } = builder(root),
    wings = [],
    tips = [],
    c = site.color;
  const eye = "#062538",
    cream = "#fff6db";
  add("ball", c, [0, 0, 0], [0.49, 0.272, 0.56]);
  add("ball", cream, [0, -0.1, 0.13], [0.444, 0.188, 0.465]);
  for (const sign of [-1, 1]) {
    add("ball", eye, [sign * 0.224, 0.066, 0.493], [0.069, 0.086, 0.075]);
    add(
      "ball",
      cream,
      [sign * 0.224 + 0.018, 0.096, 0.557],
      [0.021, 0.03, 0.02],
      undefined,
      true,
    );
    add("ball", "#fc8e84", [sign * 0.303, -0.021, 0.453], [0.064, 0.025, 0.03]);
    add(
      "ball",
      c,
      [sign * 0.13, -0.02, 0.54],
      [0.075, 0.068, 0.173],
      [0, sign * 0.4, 0],
    );
    const fin = new T.Group();
    root.add(fin);
    fin.position.x = sign * 0.21;
    wings.push(fin);
    const f = builder(fin);
    f.add(
      "gem",
      c,
      [sign * 0.46, 0.02, 0],
      [0.722, 0.112, 0.407],
      [0, -sign * 0.19, 0],
    );
    f.add(
      "gem",
      cream,
      [sign * 0.37, -0.026, 0.052],
      [0.546, 0.064, 0.39],
      [0, -sign * 0.23, 0],
    );
    for (let i = 0; i < 3; i++)
      f.add(
        "ball",
        cream,
        [sign * (0.36 + i * 0.165), 0.077, 0.135 + 0.025 * i],
        [0.043 - i * 0.007, 0.026, 0.045],
        undefined,
        true,
      );
    f.flush();
    tips.push(
      piece(
        fin,
        "gem",
        "#ffcd66",
        [sign * 1.024, 0.02, 0.109],
        [0.212, 0.074, 0.115],
        [0, -sign * 0.17, 0],
        true,
      ),
    );
  }
  for (let i = 0; i < 5; i++)
    add(
      "ball",
      i % 2 ? cream : c,
      [0, -i * 0.06, -0.44 - i * 0.174],
      [0.078 - i * 0.009, 0.069 - i * 0.009, 0.15],
    );
  add("gem", c, [0, -0.28, -1.265], [0.126, 0.109, 0.212], undefined, true);
  add("gem", cream, [0, 0.25, 0.18], [0.077, 0.034, 0.097], undefined, true);
  flush();
  scene.add(root);
  root.visible = false;
  return {
    root,
    site,
    flutter(t, gold) {
      for (let i = 0; i < wings.length; i++) {
        wings[i].rotation.z = (2 * i - 1) * (0.22 + 0.34 * Math.sin(t * 3.45));
        tips[i].visible = gold;
      }
    },
  };
}
function trap(scene) {
  const group = new T.Group(),
    { add, beam, flush } = builder(group);
  scene.add(group);
  // Knotted twisted cord, brass floats and loose trailing sinkers. Face the
  // diver, not world north; keep open space around the ray's eyes.
  for (let k = -2; k <= 2; k++) {
    const x = k * 0.492;
    beam("#efd9b1", [x - 0.26, 0.7, 0.02], [x + 0.26, -0.7, 0.02], 0.017);
    beam("#cf9676", [x + 0.26, 0.7, 0.02], [x - 0.26, -0.7, 0.02], 0.017);
    add(
      "ball",
      "#ffad4e",
      [x, 0.72, 0.02],
      [0.098, 0.121, 0.097],
      undefined,
      true,
    );
    add("gem", "#395678", [x, -0.71, 0.02], [0.067, 0.11, 0.067]);
  }
  for (const y of [-0.7, 0.7])
    beam("#c49256", [-1.25, y, 0], [1.25, y, 0], 0.033);
  flush();
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap(),
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
    }),
  );
  glow.scale.setScalar(4.8);
  glow.position.z = -0.25;
  group.add(glow);
  group.visible = false;
  return { group, glow };
}
export function kites(scene, d, nets) {
  const pups = nets.sites.map((a) => pup(a, scene)),
    net = trap(scene),
    dest = new T.Vector3(),
    center = new T.Vector3();
  let prev = null,
    released = null,
    at = 0;
  return function tick(t, s, local, right, camera, hidden, dt) {
    const pin = s.quest ? null : nets.pin;
    if (
      prev &&
      prev !== pin &&
      nets.freed.has(prev.id) &&
      nets.buddy === prev
    ) {
      released = prev;
      at = t;
    }
    prev = pin;
    if (!t || t - at > 3 || hidden || !s) released = null;
    net.group.visible = false;
    if (pin && !hidden) {
      // Float toward the viewing side on approach, not in the helmet. Only the
      // original, sheltered spring counts for rescue and sonar range.
      center.fromArray(pin.at);
      const approach = Math.max(
        0,
        Math.min(1, (4 - center.distanceTo(local)) / 2),
      );
      dest
        .copy(center)
        .addScaledVector(
          right,
          Math.min(1.35, camera.aspect * 1.65) * approach,
        );
      dest.y += 0.48 + approach * 0.34;
      if (lineOpen(d, pin.at, dest.toArray(), 0.23)) center.copy(dest);
      else center.y += 0.4;
      net.group.visible = center.distanceToSquared(camera.position) < 260;
      net.group.position.copy(center);
      net.group.quaternion.copy(camera.quaternion);
      net.glow.material.color.set(pin.color);
      net.group.rotation.z += 0.054 * Math.sin(t * 1.44);
    }
    for (const p of pups) {
      const { root, site } = p;
      if (hidden) {
        root.visible = false;
        continue;
      }
      const trapped = site === pin && !nets.freed.has(site.id);
      if (trapped && net.group.visible) {
        root.visible = true;
        root.position
          .copy(center)
          .addScaledVector(camera.getWorldDirection(dest), -0.34);
        root.position.y += 0.05 * Math.sin(t * 2);
        root.scale.setScalar(0.74);
        root.quaternion.copy(camera.quaternion);
        root.rotateX(0.37);
        p.flutter(t * 0.6, false);
        continue;
      }
      if (site !== nets.buddy) {
        root.visible = false;
        continue;
      }
      const escape = site === released ? Math.max(0, 1 - (t - at) / 3) : 0;
      const side = Math.min(camera.aspect * 1.37, 1.29);
      dest
        .copy(local)
        .addScaledVector(
          right,
          -side * (1 + 0.34 * Math.sin(escape * Math.PI * 2)),
        );
      dest.y = Math.min(
        -0.39,
        dest.y + 0.68 + 0.1 * Math.cos(t * 1.95) + escape * 0.53,
      );
      if (
        !lineOpen(d, local.toArray(), dest.toArray(), 0.21) ||
        dest.distanceTo(camera.position) < 0.78
      ) {
        root.visible = false;
        continue;
      }
      if (
        !root.visible ||
        !t ||
        root.position.distanceToSquared(dest) > 4 ||
        !lineOpen(d, local.toArray(), root.position.toArray(), 0.21)
      )
        root.position.copy(dest);
      else root.position.lerp(dest, 1 - Math.exp(-dt * 7));
      root.visible = true;
      root.scale.setScalar(0.407 + 0.18 * escape);
      root.quaternion.copy(camera.quaternion);
      root.rotateY(0.35 + escape * 2 * Math.PI);
      root.rotateX(0.35 + 0.16 * Math.cos(t * 2.3));
      p.flutter(t, nets.perfect);
    }
  };
}
