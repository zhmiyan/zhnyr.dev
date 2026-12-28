import { warning, species } from "../game/bestiary.js";
import { hoop, mat, palette } from "./models.js";

// Leave the floor visible through the danger band, and the refuge completely open.
function drawBand(m, w) {
  if (!m.refuge) {
    m.refuge = hoop(palette.mint, 0.1);
    m.tell.add(m.refuge);
  }
  if (!m.band || m.inner !== w.inner || m.outer !== w.radius) {
    if (m.band) {
      m.tell.remove(m.band);
      m.band.geometry.dispose();
      m.band.material.dispose();
    }
    m.inner = w.inner;
    m.outer = w.radius;
    m.band = hoop(0xff553d, w.radius - w.inner, w.radius);
    m.band.material = m.band.material.clone();
    m.band.material.transparent = true;
    m.band.material.depthWrite = false;
    m.band.position.y = -0.012;
    m.tell.add(m.band);
  }
  m.refuge.scale.setScalar(w.inner);
  m.band.material.opacity = 0.32 + 0.24 * w.progress;
}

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
  m.mask.visible = !!e.masked;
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
  m.target.material = mat(w.tracking ? 0xff86cf : 0xff7155, true);
  m.target.scale.setScalar(w.radius);
  if (w.inner) drawBand(m, w);
  if (m.band) m.band.visible = m.refuge.visible = !!w.inner;
  // Sweep the clock around the outer rim instead of expanding through safe ground.
  const clock = m.timer.geometry;
  m.timer.position.y = w.inner ? 0.012 : 0;
  m.timer.scale.setScalar(
    w.inner ? w.radius : w.radius * (0.08 + 0.92 * w.progress),
  );
  clock.setDrawRange(
    0,
    w.inner
      ? 6 * Math.floor(clock.parameters.thetaSegments * w.progress)
      : Infinity,
  );
}
