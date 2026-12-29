import { Group } from "three";
import { part, hoop, palette as C } from "./models.js";
import { postPose } from "./post.js";

// Reuse all meshes across local and crew connections. A mark belongs to the local keeper.
export function makePost(scene) {
  const letter = new Group(),
    box = new Group(),
    mark = new Group(),
    sky = 0x88e3fe,
    blue = 0x1876a3,
    red = 0xcf3d58;
  const spot = hoop(sky, 0.065, 1.04),
    slot = hoop(sky, 0.072, 1.15);
  scene.add(letter, box, mark, spot);
  box.add(slot);
  slot.position.y = 0.08;
  part(box, "box", C.coal, 0, 0.11, 0, 0.86, 0.21, 0.83);
  part(box, "box", blue, 0, 0.66, 0, 0.81, 1.12, 0.71);
  part(box, "box", C.cream, 0, 0.52, 0, 0.85, 0.23, 0.74, true);
  for (let i = -1; i <= 1; i++)
    part(
      box,
      "box",
      red,
      i * 0.26,
      0.52,
      0.387,
      0.14,
      0.23,
      0.04,
      true,
    ).rotation.z = -0.28;
  part(box, "box", C.coal, 0, 0.95, 0.37, 0.62, 0.17, 0.035);
  part(box, "box", sky, 0, 1.23, 0, 0.92, 0.15, 0.82, true);
  part(box, "box", C.cream, 0, 1.37, 0, 0.58, 0.12, 0.15);
  part(letter, "box", C.coal, 0, 0, 0, 1.08, 0.75, 0.1);
  part(letter, "box", sky, 0, 0, 0.055, 1, 0.67, 0.07, true);
  for (const side of [-1, 1])
    part(
      letter,
      "box",
      C.cream,
      side * 0.22,
      0.15,
      0.1,
      0.55,
      0.075,
      0.045,
      true,
    ).rotation.z = side * 0.57;
  part(letter, "gem", red, 0, -0.01, 0.14, 0.22, 0.24, 0.1, true);
  letter.rotation.x = -0.55;
  for (let i = 0; i < 4; i++) {
    const corner = hoop(sky, 0.085, 0.77, 1.15);
    corner.rotation.z = (i * Math.PI) / 2 + 0.17;
    mark.add(corner);
  }
  part(mark, "gem", sky, 0, 0.18, 0, 0.31, 0.37, 0.31, true);
  function draw(s, reduced) {
    mark.visible = !!s.p.anchor && s.phase === "play";
    if (mark.visible) mark.position.set(s.p.anchor.x, 0.14, s.p.anchor.z);
    const pose = postPose(s);
    box.visible = letter.visible = !!pose;
    spot.visible = pose?.state === "ready";
    if (!pose) return;
    const { at } = pose;
    box.position.set(pose.box.x, 0, pose.box.z);
    spot.position.set(at.x, 0.12, at.z);
    letter.scale.setScalar(spot.visible ? 1 : 0.63);
    letter.position.set(
      at.x + (spot.visible ? 0 : -0.69),
      spot.visible ? 0.66 + (reduced ? 0 : 0.1 * Math.cos(s.clock * 4)) : 1.47,
      at.z + 0.04,
    );
  }
  return { draw, letter, box, mark };
}
