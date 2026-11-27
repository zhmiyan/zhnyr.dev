// Distances are measured from the emitter. Sweep the band between samples rather than requiring frame-perfect overlap.
export function catchBand(
  oldDistance,
  newDistance,
  oldRadius,
  newRadius,
  dashing,
) {
  const a = oldDistance - oldRadius,
    b = newDistance - newRadius;
  return Boolean(dashing && Math.min(a, b) <= 0.46 && Math.max(a, b) >= -0.46);
}
