import { Group } from "three";
import { mat, part, hoop } from "./models.js";
import { lightView, fieldRadius, fires } from "./fireflies.js";
import { lampRadius } from "../game/fireflies.js";
// Reused between stations; each lantern swaps references, never shared colors.
export function makeFestival(scene) {
  const lanterns = [0, 1].map((i) => {
    const g = new Group(),
      rim = hoop(0xe4beff, 0.07, lampRadius);
    g.add(rim);
    rim.position.y = 0.073;
    part(g, "drum", 0x321f40, 0, 0.12, 0, 0.68, 0.24, 0.68);
    part(g, "drum", 0xca8352, 0, 0.33, 0, 0.14, 0.53, 0.14);
    const glass = part(g, "orb", 0xe5acff, 0, 0.82, 0, 0.68, 0.79, 0.68, true);
    glass.name = "lamp" + i;
    for (const y of [0.5, 1.13])
      part(g, "drum", 0x543453, 0, y, 0, 0.58, 0.09, 0.58);
    part(g, "cone", 0x733a60, 0, 1.27, 0, 0.86, 0.33, 0.86);
    part(g, "gem", 0xffca75, 0, 1.48, 0, 0.14, 0.19, 0.14, true);
    scene.add(g);
    return { g, rim, glass };
  });
  const pools = Array.from({ length: 4 }, (_, i) => {
    const g = new Group();
    g.name = "pool" + i;
    scene.add(g);
    g.add(hoop(0xd6fa79, 0.055, fieldRadius));
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5;
      part(
        g,
        "gem",
        0xdeff85,
        Math.cos(a) * fieldRadius,
        0.11,
        Math.sin(a) * fieldRadius,
        0.14,
        0.28,
        0.14,
        true,
      );
    }
    part(g, "gem", 0xe8fc66, 0, 0.38, 0, 0.36, 0.78, 0.36, true);
    return g;
  });
  const line = new Group();
  scene.add(line);
  const bugs = Array.from({ length: 13 }, (_, i) =>
    part(
      line,
      "gem",
      i % 2 ? 0xf9ff8c : 0xffdfa3,
      0,
      0,
      0,
      0.12,
      0.17,
      0.12,
      true,
    ),
  );
  return (s, still) => {
    const v = lightView(s),
      fields = fires(s),
      t = still ? 0 : s.clock;
    for (const [i, { g, rim, glass }] of lanterns.entries()) {
      const p = v?.lights[i];
      g.visible = !!p;
      if (!p) continue;
      g.position.set(p.x, 0, p.z);
      glass.material = mat(p.on ? 0xffff86 : 0xe5acff, true);
      rim.material = mat(p.on ? 0xffde72 : 0xe4beff, true);
      rim.visible = v.mode !== "linked";
    }
    for (const [i, g] of pools.entries()) {
      const p = fields[i];
      g.visible = !!p;
      if (!p) continue;
      g.position.set(p.x, 0.068, p.z);
      g.rotation.y = 0.32 * t;
    }
    line.visible = v?.mode === "linked" || v?.mode === "racing";
    if (!line.visible) return;
    const a = v.lights[s.lamps.first],
      b = v.lights[1 - s.lamps.first],
      linked = v.mode === "linked";
    for (const [i, o] of bugs.entries()) {
      const f = (i + 0.5 + ((t * 0.94) % 1)) / bugs.length;
      o.position.set(
        a.x + (b.x - a.x) * f,
        0.2 +
          (linked ? 0.58 : 0.08) * Math.sin(f * Math.PI) +
          0.07 * Math.cos(t * 3 + i),
        a.z + (b.z - a.z) * f + 0.16 * Math.sin(i + t * 2),
      );
    }
  };
}
