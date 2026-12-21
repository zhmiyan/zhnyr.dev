import { warning, species } from "../game/bestiary.js";
import { mat } from "./models.js";

// A pooled moth may represent another species on the next frame.
export function drawMoth(m, e, t, reduced) {
  m.g.visible = !!e;
  if (!e) return;
  const kind = species[e.kind],
    w = warning(e);
  m.g.position.set(e.x, 0.06, e.z);
  m.body.position.y = 0.59 + (reduced ? 0 : 0.1 * Math.sin(t * 6 + e.id));
  m.body.rotation.y = Math.atan2(e.aimX, e.aimZ);
  m.body.scale.setScalar(kind.scale);
  m.crown.visible = !!e.boss;
  m.wings.forEach((wing, j) => {
    wing.children[0].material = mat(kind.color);
    wing.scale.set(...(kind.wing ?? [1, 1, 1]));
    wing.rotation.z =
      (j ? 1 : -1) *
      (0.28 + (reduced ? 0 : 0.57 * Math.sin(t * (w ? 19 : 12) + e.id)));
  });
  m.tell.visible = !!w;
  if (!w) return;
  const lane = w.shape === "lane",
    length = lane ? Math.hypot(w.dx, w.dz) : 0;
  m.tell.position.set(w.x - e.x, 0.125, w.z - e.z);
  m.tell.rotation.y = lane ? Math.atan2(w.dx, w.dz) : 0;
  m.rails.forEach((rail, i) => {
    rail.visible = lane;
    rail.position.set((i ? 1 : -1) * w.radius, 0, length / 2);
    rail.scale.z = length;
  });
  for (const ring of [m.target, m.timer]) ring.position.z = length;
  m.target.scale.setScalar(w.radius);
  m.timer.scale.setScalar(w.radius * (0.08 + 0.92 * w.progress));
}
