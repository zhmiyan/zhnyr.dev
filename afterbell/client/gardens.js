// Botanical borders outside the play area. The same flower inlay is printed on the 3D tiles.
export const garden = (id) => id === "lotus" || id === "wisteria";
const tau = 2 * Math.PI;
function petal(g, x, z, w, h, col, angle = 0) {
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, z, w, h, angle, 0, tau);
  g.fill();
}
function flower(g, x, z, r, ink, heart) {
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7;
    petal(
      g,
      x + Math.cos(a) * r * 0.56,
      z + Math.sin(a) * r * 0.56,
      r * 0.47,
      r * 0.24,
      ink,
      a,
    );
  }
  petal(g, x, z, r * 0.25, r * 0.25, heart);
}
export function gardenTiles(g, id) {
  const pond = id === "lotus";
  g.save();
  g.globalAlpha = 0.62;
  const jade = pond ? "#679786" : "#a17db3",
    dark = pond ? "#244d56" : "#473557";
  for (const side of [-1, 1]) {
    g.strokeStyle = dark;
    g.lineWidth = 0.09;
    g.beginPath();
    g.moveTo(-9, side * 3.75);
    g.bezierCurveTo(-3, side * 5.1, 3, side * 2.6, 9, side * 3.75);
    g.stroke();
    for (let n = 0; n <= 16; n++) {
      const x = n - 8,
        z = side * (3.77 - 0.36 * Math.sin(x * 0.36));
      if (n % 4 === 0) flower(g, x, z, 0.43, jade, dark);
      else petal(g, x, z, 0.39, 0.115, jade, side * (n % 2 ? 0.5 : -0.55));
    }
    for (const z of [-2, 0, 2]) {
      const x = side * (8.12 - Math.abs(z) * 0.08);
      if (pond) {
        petal(g, x, z, 0.61, 0.47, "#3c7161");
        flower(g, x, z, 0.37, "#ad9391", "#d8be80");
      } else
        for (let i = 0; i < 5; i++)
          petal(
            g,
            x + side * (i % 2 ? -0.14 : 0.14),
            z + i * 0.29,
            0.14,
            0.28,
            jade,
            i % 2 ? -0.42 : 0.42,
          );
    }
  }
  flower(g, 0, 0, 1.55, pond ? "#416f67" : "#634d74", dark);
  g.restore();
}
// Illustrated border in platform units. Leave clear sight lines over both approaches to the door.
export function drawGardens(g, id) {
  const pond = id === "lotus";
  g.save();
  for (const side of [-1, 1]) {
    if (pond) {
      for (let i = 0; i < 10; i++) {
        const x = side * (0.55 + i),
          z = 6.6 + Math.sin(i * 2.1) * 0.55;
        petal(g, x, z + 0.1, 0.68, 0.44, "#103747");
        petal(g, x, z, 0.6, 0.39, i % 2 ? "#377b64" : "#65a185");
        if (i % 3 === 0) flower(g, x, z - 0.19, 0.4, "#f4afbd", "#ffee91");
        petal(g, x, -7.7 + Math.cos(i) * 0.33, 0.37, 0.06, "#55878a");
      }
      for (let n = 0; n < 12; n++) {
        const x = side * (8.95 + 0.17 * n),
          z = -5.77 - 0.53 * (n % 4);
        petal(g, x, z, 0.089, 1.4, "#73bc82", side * 0.12);
        petal(
          g,
          x + side * 0.13,
          z - 1.11,
          0.13,
          0.4,
          n % 2 ? "#ecac69" : "#c78258",
        );
      }
    } else {
      for (let i = 0; i < 16; i++) {
        const x = side * (2.6 + i * 0.51),
          len = 2 + ((i * 7) % 5);
        petal(g, x, -8.4, 0.88, 0.62, i % 2 ? "#476857" : "#365049");
        for (let j = 0; j < len; j++)
          petal(
            g,
            x + (j % 2 ? -0.09 : 0.09),
            -8 + j * 0.38,
            0.17,
            0.34,
            j === len - 1 ? "#e4b1f3" : j % 2 ? "#905fa5" : "#bd8fe2",
            j % 2 ? -0.25 : 0.25,
          );
        petal(g, x, 6.47 + Math.sin(i) * 0.25, 0.78, 0.7, "#344d54");
        if (i % 2) flower(g, x, 6.32, 0.39, "#c099df", "#ffe597");
      }
    }
    for (let i = 0; i < 14; i++) {
      const x = side * (0.6 + i * 0.7),
        z = (i % 2 ? 1 : -1) * (5.65 + ((i * 13) % 9) / 4);
      petal(g, x, z, 0.058, 0.084, "#fff198");
    }
  }
  g.restore();
}
export function plantGarden(add, id) {
  const pond = id === "lotus";
  const shape = (kind, c, x, y, z, w, h, d, tilt = 0, light = false) =>
    add(kind, c, x, y, z, w, h, d, tilt, light);
  const sphere = (c, ...v) => shape("orb", c, ...v);
  for (const side of [-1, 1]) {
    if (pond) {
      for (let i = 0; i < 14; i++) {
        const x = side * (0.85 + i * 0.85),
          z = 6.4 + Math.sin(i * 2.45) * 0.61;
        shape(
          "drum",
          i % 2 ? 0x519571 : 0x377767,
          x,
          -0.72,
          z,
          1.27,
          0.11,
          1.14,
        );
        if (i % 3 === 0) {
          for (let j = 0; j < 7; j++) {
            const a = (j * tau) / 7;
            sphere(
              j % 2 ? 0xffbdd0 : 0xea839e,
              x + 0.22 * Math.sin(a),
              -0.49,
              z + 0.21 * Math.cos(a),
              0.26,
              0.58,
              0.27,
              -Math.sin(a) * 0.75,
            );
          }
          sphere(0xffdf76, x, -0.36, z, 0.21, 0.21, 0.21, 0, true);
        }
      }
      for (let i = 0; i < 22; i++) {
        const x = side * (9.7 + (i % 6) * 0.25),
          z = -5.4 + (i % 11) * 0.94,
          h = 1.1 + ((i * 3) % 5) * 0.44;
        shape("drum", 0x6caa71, x, h / 2 - 1, z, 0.09, h, 0.09);
        if (i % 3 !== 0) shape("drum", 0xbf714c, x, h - 1, z, 0.19, 0.51, 0.19);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const x = side * (3.6 + i * 3.35);
        shape("drum", 0x473043, x, 1.25, -8.8, 0.51, 5.1, 0.62);
        shape("box", 0x703c55, x, 3.42, -8.8, 3.87, 0.27, 0.58);
        for (let j = 0; j < 4; j++)
          sphere(
            j % 2 ? 0x4f815b : 0x355346,
            x - 1.44 + j,
            3.82,
            -8.7,
            2.06,
            1.19 + (j % 2) * 0.5,
            2.12,
          );
        for (let j = 0; j < 7; j++)
          for (let k = 0; k < 2 + ((j * 3 + i) % 5); k++) {
            sphere(
              k > 3 ? 0xefabfd : k % 2 ? 0xae70cc : 0x8255a2,
              x - 1.47 + j * 0.49 + (k % 2 ? 0.07 : -0.07),
              3.38 - k * 0.37,
              -7.86,
              0.44 - 0.024 * k,
              0.62,
              0.47,
            );
          }
      }
      for (let i = 0; i < 18; i++) {
        const x = side * (1.25 + i * 0.55),
          z = 6.48 + 0.38 * Math.sin(i * 3.61);
        sphere(0x34514b, x, -0.43, z, 1.18, 0.96, 1.06);
        if (i % 2) sphere(0xb788cc, x, 0.038, z, 0.37, 0.27, 0.4);
      }
    }
    for (let i = 0; i < 30; i++) {
      const x = side * (0.4 + ((i * 17) % 35) * 0.32),
        y = 0.1 + ((i * 3) % 11) * 0.145,
        z = (i % 2 ? 1 : -1) * (6.7 + ((i * 7) % 11) * 0.19);
      shape(
        "gem",
        i % 3 ? 0xffe890 : 0xdeffa5,
        x,
        y,
        z,
        0.125,
        0.16,
        0.125,
        0,
        true,
      );
    }
  }
}
