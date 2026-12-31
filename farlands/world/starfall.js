// The same oval determines the slope, exposed rock, cart road and atlas relief.
export const basin = { x: -7.7, z: 34.5, w: 9.7, d: 10.9 };
export function radiusAt(x, z) {
  if (z < 19 || z > 50 || x < -22 || x > 7) return 2;
  return Math.hypot((x - basin.x) / basin.w, (z - basin.z) / basin.d);
}
export function bedrock(x, z, y) {
  const t = Math.max(0, Math.min(1, (radiusAt(x, z) - 0.8) / 0.53));
  return -4.85 + (y + 4.85) * t * t * (3 - 2 * t);
}
// Rock pillars, the timbered drift and a stationary cart share collision with the artwork.
export const walls = [
  [-15.8, 28.8, 1.48, 3.7],
  [-16.6, 32, 1.05, 2.9],
  [-16.2, 35, 1.54, 4.2],
  [-14.9, 38.1, 1.31, 2.5],
  [-12.8, 42, 1.06, 2.35],
  [-13.2, 27, 1.37, 3],
  [-7.45, 25.95, 1.62, 3.65],
  [-6.95, 29.1, 0.87, 1.12],
];
export function obstructed(x, z) {
  return (
    x < -4 &&
    x > -20 &&
    z > 23 &&
    z < 45 &&
    walls.some(([u, v, r]) => (x - u) ** 2 + (z - v) ** 2 < (r + 0.25) ** 2)
  );
}
