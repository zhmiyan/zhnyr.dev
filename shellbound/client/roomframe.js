// In world units, going clockwise. Same projection for the camera, tap targets and photo.
export const stations = [
  [-2.74, -1.97],
  [0, -1.86],
  [2.69, -2.02],
  [2.98, 2.29],
  [0.32, 2.742],
  [-2.6, 2.22],
];
export const yaw = 0.25,
  pitch = 0.57,
  roomWidth = 12.76,
  aim = 2.17,
  aspect = 0.76;
export function pin(i) {
  const [x, z] = stations[i],
    side = x * Math.cos(yaw) - z * Math.sin(yaw),
    depth = x * Math.sin(yaw) + z * Math.cos(yaw);
  return {
    x: 0.5 + side / roomWidth,
    y: 0.5 + (depth * Math.sin(pitch) - (0.48 - aim) * Math.cos(pitch)) / (roomWidth * aspect),
  };
}
