import { Group } from "three";
import { hoop, part } from "./models.js";
import { hourglass } from "./overtime.js";
import { sandRadius } from "../game/overtime.js";
// One reusable brass frame and two glass cones, not a new model on every change of stop.
export function makeGlass(scene) {
  const root = new Group(),
    glass = new Group();
  scene.add(root);
  root.add(glass);
  const rim = hoop(0xffe8ad, 0.064, sandRadius);
  rim.position.y = 0.078;
  root.add(rim);
  for (const sign of [-1, 1]) {
    part(glass, "drum", 0xa85329, 0, sign * 0.51, 0, 0.85, 0.095, 0.84);
    part(glass, "drum", 0xffce73, 0, sign * 0.45, 0, 0.76, 0.072, 0.76, true);
    const cone = part(
      glass,
      "cone",
      sign === 1 ? 0xffecbd : 0xffb24b,
      0,
      sign * 0.21,
      0,
      0.56,
      0.48,
      0.56,
      true,
    );
    if (sign === 1) cone.rotation.z = Math.PI;
    part(glass, "drum", 0xb76d38, 0.34 * sign, 0, 0, 0.076, 1, 0.076);
  }
  return (s, still) => {
    const p = hourglass(s);
    root.visible = !!p;
    if (!p) return;
    root.position.set(p.x, 0, p.z);
    glass.position.y = 0.81 + (still ? 0 : 0.09 * Math.sin(s.clock * 4));
    glass.rotation.z = still ? 0 : 0.12 * Math.sin(s.clock * 2);
  };
}
