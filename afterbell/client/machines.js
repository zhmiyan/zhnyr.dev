import { Group, Vector3 } from "three";
import { hoop, part } from "./models.js";
import { poses } from "./workshop.js";
// Each of four seats has a reusable model pair and a short-lived spark between two real world points.
export function makeMachines(scene) {
  const up = new Vector3(0, 1, 0),
    direction = new Vector3();
  const pool = Array.from({ length: 4 }, (_, i) => {
    const turret = new Group(),
      decoy = new Group(),
      head = new Group();
    turret.name = "turret" + i;
    decoy.name = "decoy" + i;
    scene.add(turret, decoy);
    turret.add(head);
    const brass = 0xffac41,
      coal = 0x382836,
      light = 0xa1f5ff,
      lilac = 0xdba1ff;
    part(turret, "drum", coal, 0, 0.13, 0, 0.91, 0.26, 0.91);
    part(turret, "drum", brass, 0, 0.29, 0, 0.72, 0.11, 0.72, true);
    part(turret, "drum", coal, 0, 0.44, 0, 0.46, 0.27, 0.46);
    part(head, "box", 0xc55b23, 0, 0.73, 0, 0.77, 0.48, 0.64);
    part(head, "box", coal, 0, 0.73, 0.28, 0.63, 0.24, 0.2);
    part(head, "gem", light, 0, 0.73, 0.41, 0.25, 0.25, 0.15, true);
    part(head, "drum", brass, 0, 0.98, 0, 0.71, 0.11, 0.7, true);
    part(head, "gem", brass, 0, 1.15, 0, 0.16, 0.32, 0.16, true);
    const beam = part(turret, "drum", 0xfff6b2, 0, 0, 0, 0.07, 1, 0.07, true);
    const tRing = hoop(brass, 0.055, 0.68),
      eRing = hoop(lilac, 0.055, 0.74);
    turret.add(tRing);
    decoy.add(eRing);
    tRing.position.y = eRing.position.y = 0.07;
    const ghost = new Group();
    decoy.add(ghost);
    part(ghost, "cone", 0x884dce, 0, 0.65, 0, 0.86, 0.95, 0.7);
    part(ghost, "orb", lilac, 0, 1.04, 0.03, 0.95, 0.78, 0.73, true);
    part(ghost, "gem", light, 0, 0.6, 0.26, 0.22, 0.37, 0.15, true);
    for (const sign of [-1, 1]) {
      part(head, "cone", coal, 0.28 * sign, 1.07, 0, 0.24, 0.32, 0.24);
      part(
        ghost,
        "cone",
        lilac,
        0.29 * sign,
        1.43,
        0,
        0.29,
        0.39,
        0.24,
        true,
      ).rotation.z = -sign * 0.24;
      part(
        ghost,
        "orb",
        coal,
        0.17 * sign,
        1.1,
        0.365,
        0.105,
        0.15,
        0.08,
        true,
      );
      part(
        ghost,
        "orb",
        0x9959dd,
        0.44 * sign,
        0.6,
        -0.08,
        0.21,
        0.16,
        0.64,
        true,
      );
    }
    const motes = Array.from({ length: 5 }, (_, j) =>
      part(decoy, "gem", j % 2 ? light : lilac, 0, 0, 0, 0.11, 0.2, 0.11, true),
    );
    return { turret, decoy, head, beam, ghost, motes };
  });
  return (s, still) => {
    const list = poses(s),
      t = still ? 0 : s.clock;
    pool.forEach(({ turret, decoy, head, beam, ghost, motes }, i) => {
      const d = list[i];
      turret.visible = d?.kind === "sentry";
      decoy.visible = d?.kind === "double";
      if (!d) return;
      if (turret.visible) {
        turret.position.set(d.x, 0, d.z);
        beam.visible = !!d.beam;
        head.rotation.y = d.trace
          ? Math.atan2(d.trace.x - d.x, d.trace.z - d.z)
          : Math.sin(t * 2) * 0.6;
        if (d.beam) {
          direction.set(d.beam.x - d.x, 0.12, d.beam.z - d.z);
          beam.scale.y = direction.length();
          beam.position.copy(direction).multiplyScalar(0.5);
          beam.position.y += 0.73;
          beam.quaternion.setFromUnitVectors(up, direction.normalize());
        }
      } else {
        decoy.position.set(d.x, 0, d.z);
        ghost.position.y = 0.12 + 0.08 * Math.sin(t * 3);
        motes.forEach((m, j) => {
          const a = t * 2 + j * Math.PI * 0.4;
          m.position.set(
            0.73 * Math.cos(a),
            0.64 + 0.28 * Math.sin(a * 2),
            0.73 * Math.sin(a),
          );
        });
      }
    });
  };
}
