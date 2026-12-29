import * as T from '../vendor/three.module.js';
import { height } from '../world/terrain.js';
// Reuse one small instanced mesh. Footsteps are rendered along the checked
// segments, never through doors or across the water as a direct compass line.
export function waylights(scene) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0, -0.18, -0.21, 0, 0.08, 0, 0, 0.004, 0, 0, -0.18, 0, 0, 0.004, 0.21, 0, 0.08, -0.21, 0,
        0.08, -0.18, 0, 0.15, 0, 0, 0.004, 0.21, 0, 0.08, 0, 0, 0.004, 0.18, 0, 0.15,
      ],
      3,
    ),
  );
  const gold = new T.MeshBasicMaterial({
    color: '#fff1a0',
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  });
  const lights = new T.InstancedMesh(geometry, gold, 28),
    transform = new T.Object3D();
  lights.frustumCulled = false;
  lights.count = 0;
  scene.add(lights);
  return (points) => {
    lights.visible = points.length > 1;
    if (!lights.visible) return;
    let total = 0,
      count = 0;
    for (let i = 1; i < points.length && total < 24; i++) {
      const a = points[i - 1],
        b = points[i],
        dx = b.x - a.x,
        dz = b.z - a.z,
        len = Math.hypot(dx, dz);
      if (!len) continue;
      transform.rotation.y = Math.atan2(-dx, -dz);
      // Anchor to the next bend instead of constantly scrolling under the traveler.
      let d = len - Math.floor(len / 1.08) * 1.08;
      for (; d < len && d + total < 24 && count < 28; d += 1.08) {
        if (d + total < 1.16 || len - d < 0.15) continue;
        const x = a.x + (dx * d) / len,
          z = a.z + (dz * d) / len;
        transform.position.set(x, height(x, z) + 0.138, z);
        transform.updateMatrix();
        lights.setMatrixAt(count++, transform.matrix);
      }
      total += len;
    }
    lights.count = count;
    lights.instanceMatrix.needsUpdate = true;
  };
}
