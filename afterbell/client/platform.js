import * as T from "three";
import { batch, palette as C, part, hoop, label, mat } from "./models.js";
import { stationFor } from "../game/station.js";
export function station(scene, level = stationFor()) {
  const { route } = level;
  const B = batch(scene),
    a = B.add,
    box = (...q) => a("box", ...q);
  box(0x233f4d, 0, -2.0, -1, 120, 0.16, 95);
  for (let n = 0; n < 93; n++) {
    const x = ((n * 37) % 105) - 52,
      z = ((n * 23) % 65) - 37;
    box(
      n % 3 === 0 ? 0x52747c : 0x365964,
      x,
      -1.9,
      z,
      0.28 + (n % 6) * 0.41,
      0.012,
      0.035,
      0,
      true,
    );
  }
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 25; i++) {
      const x = i * 3.05 - 35.5,
        z = -13 - row * 6 - ((i * 17) % 9) * 0.26,
        h = 2.8 + ((i * 17 + row * 3) % 11) * 0.62,
        c = row ? 0x39505f : i % 3 === 0 ? 0x3a5863 : 0x465767;
      box(c, x, h / 2 - 1.7, z, 2.45, h, 2.7);
      box(row ? 0x374857 : 0x536777, x, h - 1.6, z, 2.6, 0.18, 2.8);
      if (i % 3 === 0) box(c, x + 0.45, h - 1.14, z, 0.67, 0.98, 0.75);
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < Math.floor(h / 0.93); k++) {
          if ((i * 9 + j * 3 + k * 7 + row) % 7 > 2) continue;
          box(
            k % 3 === 0 ? 0xffc382 : 0xb6d4b6,
            x - 0.76 + j * 0.74,
            -1 + k * 0.91,
            z + 1.366,
            0.27,
            0.36,
            0.035,
            0,
            true,
          );
        }
    }
  for (const x of [-16, -9, -4, 3, 9, 16])
    box(C.deep, x, -1.05, 0, 0.8, 2.2, 8);
  box(C.coal, 0, -0.63, 0, 19, 0.92, 10.8);
  box(0x8b694e, 0, -0.23, 0, 19, 0.12, 10.8);
  box(level.floor, 0, -0.09, 0, 19, 0.18, 10.8);
  for (let z = -5; z <= 5; z += 1.05) {
    box(0x364e55, 0, 0.012, z, 18.95, 0.012, 0.024);
    for (let x = -9 + (Math.round((z + 5) * 10) % 2) * 0.8; x < 9; x += 1.8)
      box(0x39535b, x, 0.012, z + 0.51, 0.026, 0.012, 1);
  }
  for (const z of [-4.98, 5]) {
    box(C.amber, 0, 0.025, z, 18.9, 0.03, 0.28);
    for (let x = -9.2; x < 9.4; x += 0.49)
      box(C.cream, x, 0.05, z, 0.27, 0.014, 0.08);
  }
  for (let x = -34; x < 35; x += 0.72)
    box(0x526160, x, -0.64, -6.37, 0.29, 0.28, 2.25);
  for (const z of [-7.04, -5.7]) box(0xb3b6a2, 0, -0.44, z, 75, 0.18, 0.1);
  for (let x = -29; x <= 29; x += 6) {
    box(C.deep, x, -1.3, -6.4, 0.85, 1.7, 2.8);
  }
  for (const x of [-9.15, 9.15]) {
    for (const z of [-4.65, 0.12, 4.55]) {
      box(C.coal, x, 0.65, z, 0.105, 1.3, 0.11);
      a("orb", C.gold, x, 1.32, z, 0.16, 0.16, 0.16, 0, true);
    }
    box(C.deep, x, 0.84, 0, 0.075, 0.055, 9.3);
    box(C.deep, x, 0.46, 0, 0.05, 0.04, 9.3);
  }
  for (const x of [-8.35, 8.35]) {
    box(C.deep, x, 1.65, -4.62, 0.16, 3.3, 0.2);
    box(C.cream, x, 3.23, -4.62, 1.0, 0.12, 0.15);
    for (const j of [-0.38, 0.38])
      a("orb", C.gold, x + j, 3.02, -4.62, 0.26, 0.35, 0.29, 0, true);
  }
  for (const x of [-6, 6]) {
    box(C.deep, x, 2.3, -8.1, 0.23, 5.0, 0.26);
    box(0x8d9479, x, 4.46, -7.08, 0.15, 0.12, 2.3);
  }
  box(0x697774, 0, 4.46, -6.3, 45, 0.045, 0.035);
  // Station furniture sits beyond the playable rail line, not in the keeper's path.
  for (const x of [-7.1, 6.45]) {
    box(C.coal, x, 0.29, -7.9, 2.7, 0.14, 0.62);
    box(0x986d4f, x, 0.67, -8.18, 2.7, 0.46, 0.12);
    for (const j of [-0.88, 0.88])
      box(C.deep, x + j, 0, -7.88, 0.12, 0.56, 0.45);
  }
  box(C.deep, -3.75, 2.1, -8.28, 0.15, 4.05, 0.16);
  box(C.deep, -0.6, 2.1, -8.28, 0.15, 4.05, 0.16);
  box(C.teal, -2.17, 3.7, -8.28, 3.68, 1.0, 0.25);
  label(scene, level.sign, -2.17, 3.7, -8.13, 3.5, 0.78);
  const lamps = [];
  for (const [i, b] of route.entries()) {
    const { x, z } = b;
    a("drum", C.coal, x, 0.075, z, 1.8, 0.15, 1.8);
    a("drum", C.amber, x, 0.16, z, 1.48, 0.1, 1.48);
    for (const side of [-1, 1])
      box(C.deep, x + side * 0.48, 0.66, z, 0.095, 1.01, 0.13);
    box(C.deep, x, 1.16, z, 1.12, 0.12, 0.16);
    a("bell", C.amber, x, 0.77, z, 0.57, 0.58, 0.57);
    a("orb", C.cream, x, 0.46, z, 0.15, 0.17, 0.15);
    label(scene, b.mark, x, 1.3, z + 0.1, 0.46, 0.3);
    const lamp = part(scene, "gem", C.gold, x, 1.58, z, 0.29, 0.38, 0.29, true),
      circle = hoop(C.gold, 0.063);
    circle.position.set(x, 0.23, z);
    scene.add(circle);
    lamps.push({ lamp, circle });
  }
  const clocks = level.sources.map(({ x, z }) => {
    const clock = new T.Group();
    clock.position.set(x, 0, z);
    scene.add(clock);
    a("drum", C.deep, x, 0.11, z, 1.78, 0.22, 1.78);
    a("drum", C.teal, x, 0.29, z, 1.38, 0.18, 1.38);
    a("bell", C.amber, x, 0.68, z, 1.1, 0.82, 1.1);
    part(clock, "gem", C.gold, 0, 1.28, 0, 0.4, 0.55, 0.4, true);
    const halo = hoop(C.gold, 0.055, 0.75);
    halo.position.set(x, 0.27, z);
    scene.add(halo);
    return { clock, halo };
  });
  if (level.scenery === "hall") {
    for (const x of [-5, 5]) {
      box(C.deep, x, 1.6, -8.5, 0.22, 3.2, 0.22);
      box(0xb87b6d, x, 3.1, -8.3, 3.4, 0.22, 1.5);
      label(scene, "TICKET HALL", x, 2.75, -7.9, 2.8, 0.44);
    }
  }
  if (level.scenery === "garden") {
    for (let x = -8; x < 9; x += 2) {
      for (const side of [-1, 1]) {
        box(C.teal, x, 1.15, -8.5 + side * 0.9, 0.09, 2.3, 0.09);
        a("cone", 0x66a782, x + 0.4, 1, -8.6, 0.82, 1.7, 0.82);
      }
      box(C.cream, x, 2.38, -8.5, 0.11, 0.1, 2.2);
    }
    box(C.teal, 0, 2.52, -8.5, 17, 0.13, 0.11);
  }
  if (level.scenery === "lanterns") {
    // Festival lantern strings along the waterfront and mooring posts along the apron.
    for (const side of [-1, 1]) {
      for (const x of [1.25, 8.7]) {
        box(0x632f47, side * x, 1.62, -7.52, 0.21, 3.8, 0.23);
        box(C.gold, side * x, 3.55, -7.52, 0.34, 0.11, 0.34);
      }
      for (let i = 0; i <= 12; i++) {
        const angle = (Math.PI * i) / 12,
          x = side * (1.25 + i * 0.62),
          y = 3.3 - 0.78 * Math.sin(angle);
        box(
          C.coal,
          x,
          y,
          -7.52,
          0.67,
          0.055,
          0.06,
          -side * 0.31 * Math.cos(angle),
        );
        if (i % 2 === 1) {
          a(
            "orb",
            i % 4 === 1 ? 0xff8170 : 0xffcf7a,
            x,
            y - 0.35,
            -7.52,
            0.45,
            0.62,
            0.45,
            0,
            true,
          );
          for (const end of [0.08, 0.61])
            a("drum", C.coal, x, y - end, -7.52, 0.25, 0.07, 0.25);
          box(C.gold, x, y - 0.78, -7.52, 0.045, 0.29, 0.04, 0, true);
        }
      }
      for (const x of [2, 5.6, 8.65]) {
        a("drum", 0x673c4e, side * x, -0.6, 5.45, 0.34, 1.95, 0.34);
        a("drum", C.amber, side * x, 0.37, 5.45, 0.5, 0.12, 0.5);
        a("orb", 0xff846c, side * x, 0.65, 5.45, 0.41, 0.51, 0.41, 0, true);
        a("drum", C.coal, side * x, 0.93, 5.45, 0.34, 0.08, 0.34);
        for (let j = 0; j < 9; j++)
          box(
            j % 2 ? 0xe77862 : 0x9a5557,
            side * x + 0.12 * Math.sin(j * 2),
            -1.87,
            5.4 + 0.42 * j,
            0.3 + 0.35 * Math.cos(j) ** 2,
            0.015,
            0.075,
            0,
            true,
          );
      }
    }
  }
  if (level.scenery === "cafe") {
    // A bakery cart on each side of the track. Low-contrast paw tiles leave the gold rings legible.
    const jam = 0xba5156,
      custard = 0xffe1a0,
      wood = 0x693c3e;
    for (const sign of [-1, 1]) {
      const cx = sign * 5.6;
      for (const edge of [-1, 1]) {
        box(wood, cx + edge * 1.86, 1.1, -7.75, 0.16, 2.5, 0.18);
        a(
          "orb",
          custard,
          cx + edge * 1.86,
          1.8,
          -7.54,
          0.22,
          0.32,
          0.22,
          0,
          true,
        );
      }
      box(wood, cx, 0.36, -7.9, 4.05, 1.05, 1.05);
      box(custard, cx, 0.93, -7.86, 4.13, 0.16, 1.1);
      for (let i = -4; i <= 4; i++) {
        const x = cx + 0.48 * i,
          paint = i % 2 === 0 ? jam : custard;
        box(paint, x, 2.22, -7.8, 0.48, 0.16, 1.46);
        a("orb", paint, x, 2.08, -7.1, 0.52, 0.55, 0.22);
        a(
          "orb",
          i % 3 === 0 ? 0xff9153 : 0xe7ac67,
          x,
          1.16,
          -7.65,
          0.4,
          0.34,
          0.46,
        );
        a(
          "orb",
          i % 3 === 0 ? C.mint : custard,
          x + 0.06,
          1.3,
          -7.66,
          0.13,
          0.08,
          0.22,
        );
      }
      for (let i = -4; i <= 4; i++) {
        const x = i * 1.93,
          z = sign * 4.41;
        a("drum", 0x976b69, x, 0.03, z, 0.83, 0.014, 0.39);
      }
    }
    for (const x of [-4.9, 0, 4.9]) {
      a("drum", 0x966765, x, 0.028, 0.55, 1.35, 0.012, 1.06);
      for (const side of [-1, 1])
        for (const outer of [true, false])
          a(
            "drum",
            0x966765,
            x + side * (outer ? 0.78 : 0.29),
            0.028,
            outer ? -0.05 : -0.52,
            0.42,
            0.012,
            0.51,
          );
    }
  }
  if (level.scenery === "moon") {
    // The visible camera band is the platform, so the moon is inlaid in the floor below the playable rings.
    part(scene, "drum", 0x7884ae, 0.4, 0.03, 0.2, 7.6, 0.02, 7.6);
    part(scene, "drum", level.floor, 2.1, 0.038, 0.0, 6.7, 0.02, 6.7);
    for (let n = 0; n < 46; n++) {
      const x = ((n * 37) % 170) / 10 - 8.5,
        z = ((n * 23) % 92) / 10 - 4.6,
        r = 0.09 + (n % 4) * 0.025;
      a("gem", n % 5 ? 0xdbe7ff : 0xffd9a0, x, 0.07, z, r, 0.05, r, 0, true);
    }
    for (const side of [-1, 1]) {
      a("drum", C.coal, side * 8.95, 0.12, -4.95, 0.62, 0.24, 0.62);
      a("orb", 0xdbe7ff, side * 8.95, 0.5, -4.95, 0.36, 0.36, 0.36, 0, true);
      a("drum", C.gold, side * 8.95, 0.5, -4.95, 0.7, 0.025, 0.7, 0, true);
    }
  }
  B.finish();
  return { lamps, clocks };
}
