// Aim along the shelf-to-hunter line, slightly above and behind the tin.
// Keep the cap and the top of the disguise in shot without hitting a wall.
export function lookout(p, h) {
  const dx = p.x - h.x,
    dz = p.z - h.z,
    d = Math.hypot(dx, dz) || 0.001;
  const arm = Math.min(
    1.25,
    ((4.5 - Math.abs(p.x)) * d) / (Math.abs(dx) || 0.001),
    ((4.5 - Math.abs(p.z)) * d) / (Math.abs(dz) || 0.001),
  );
  const y = 2.24;
  const cap = Math.atan2(y - 1.6, d + arm),
    lid = Math.atan2(y - p.base - p.h, arm);
  const half = Math.max(
    0.34,
    Math.min(0.62, 0.34 + 1.15 / (d + arm)),
    (lid - cap) * 0.86,
  );
  return {
    x: p.x + (dx / d) * arm,
    y,
    z: p.z + (dz / d) * arm,
    yaw: Math.atan2(dx, dz),
    pitch: -(cap + (lid - cap) * 0.36),
    fov: (half * 360) / Math.PI,
  };
}
