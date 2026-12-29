import * as T from "./vendor/three.module.js";
import { SHOP } from "./shop.js";
import { tileFloor, sign } from "./surfaces.js";

const ink = "#142938",
  cream = "#fff1cd",
  vermilion = "#d3482d";
const accents = { A: vermilion, B: "#087a91", C: "#16776e" };
const halfTurn = Math.PI,
  quarter = Math.PI / 2;

// A gondola can contain hundreds of packages. Submit one draw per shape/material,
// not one per item. All dimensions and sight lines are in the shared shop's metres.
export function fitStore(scene, art, shop) {
  const { stands: STANDS, fixtures: FIXTURES, props: PROPS } = shop;
  const lane = shop.id === "lantern",
    ice = shop.id === "polar";
  const jade = lane ? "#992f28" : ice ? "#155384" : "#16776e";
  const brand = shop.id === "mart" ? "NITE ✳ MART" : shop.name.toUpperCase();
  const cube = new T.BoxGeometry(),
    face = new T.PlaneGeometry(),
    fruit = new T.IcosahedronGeometry(0.5, 1),
    can = new T.CylinderGeometry(0.5, 0.5, 1, 10),
    paint = new T.MeshLambertMaterial(),
    light = new T.MeshBasicMaterial();
  const batches = new Map();
  const pose = new T.Object3D();
  function place(
    geometry,
    material,
    x,
    y,
    z,
    w,
    h,
    d,
    color = "#ffffff",
    yaw = 0,
    tilt = 0,
  ) {
    const key = geometry.uuid + material.uuid;
    if (!batches.has(key)) batches.set(key, { geometry, material, items: [] });
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(tilt, yaw, 0, "YXZ");
    pose.updateMatrix();
    batches.get(key).items.push([pose.matrix.clone(), new T.Color(color)]);
  }
  const box = (x, y, z, w, h, d, col, lit = false) =>
    place(cube, lit ? light : paint, x, y, z, w, h, d, col);
  const panel = (x, y, z, w, h, material, yaw = 0, tilt = 0) =>
    place(face, material, x, y, z, w, h, 1, "#ffffff", yaw, tilt);
  const fixture = (id) => FIXTURES.find((s) => s.id === id);
  const width = 2 * SHOP.half;
  panel(0, 0, 0, width, width, tileFloor(shop), 0, -quarter);
  box(0, 4, 0, width, 0.08, width, "#c5c6bb");
  for (let i = -4; i <= 4; i++) {
    box(i * 1.05, 3.945, 0, 0.018, 0.03, width, "#8b989b");
    box(0, 3.945, i * 1.05, width, 0.03, 0.018, "#8b989b");
  }
  for (const x of [-3.1, -1.05, 1.05, 3.1])
    for (const z of [-3.2, 0, 3.2]) {
      box(x, 3.86, z, 0.34, 0.15, 2.58, "#80959b");
      for (const dx of [-0.073, 0.073])
        box(x + dx, 3.777, z, 0.093, 0.04, 2.45, "#fffdeb", true);
    }
  for (const side of [-1, 1]) {
    box(5.25 * side, 2, 0, 0.1, 4, width, "#e5d7bd");
    box(5.16 * side, 3.24, 0, 0.12, 0.85, width, jade);
    box(5.07 * side, 3.52, 0, 0.06, 0.09, width, "#ffb44d", true);
    box(0, 2, 5.26 * side, width, 4, 0.1, "#263445");
  }

  if (lane) {
    // Paper lanterns, brass hoops and scalloped banners over the two paths.
    for (const x of [-1.64, 1.64]) {
      box(x, 3.71, 0, 0.044, 0.04, 9.9, ink);
      for (let i = -3; i <= 3; i++) {
        const z = i * 1.34,
          y = 3.22 + 0.08 * (i % 2);
        box(x, 3.57, z, 0.023, 0.38, 0.023, ink);
        place(
          fruit,
          light,
          x,
          y,
          z,
          0.4,
          0.52,
          0.4,
          i % 2 ? "#ffc662" : "#ff6340",
        );
        for (const j of [-1, 0, 1])
          place(
            can,
            paint,
            x,
            y + j * 0.18,
            z,
            j ? 0.3 : 0.405,
            0.024,
            j ? 0.3 : 0.405,
            "#b53d24",
          );
        for (const j of [-1, 1])
          place(can, paint, x, y + j * 0.25, z, 0.21, 0.07, 0.21, ink);
        box(x, y - 0.356, z, 0.032, 0.14, 0.032, "#ffd06c", true);
      }
    }
    for (const s of STANDS) {
      box(s.x, 3.55, s.z, 1.53, 0.13, s.d, "#8b3325");
      for (let j = -6; j <= 6; j++) {
        const hue = j % 2 ? "#e94f32" : "#ffe4a9";
        box(s.x, 3.49, s.z + j * 0.326, 1.62, 0.1, 0.322, hue);
        for (const side of [-1, 1])
          box(s.x + side * 0.79, 3.41, s.z + j * 0.326, 0.05, 0.19, 0.322, hue);
      }
    }
  } else if (ice) {
    // Frost-blue roof trusses, chilled pipes and painted loading lines.
    for (const z of [-3.25, -0.5, 1.86, 4.6]) {
      box(0, 3.66, z, 10, 0.21, 0.14, "#254566");
      box(0, 3.53, z, 9.9, 0.045, 0.13, "#94ffff", true);
      for (const x of [-4, 4]) box(x, 3.32, z, 0.52, 0.49, 0.17, "#ef8331");
    }
    for (const x of [-3.34, 3.34]) {
      for (const dx of [-0.13, 0.13])
        box(x + dx, 3.48, 0, 0.107, 0.1, 10, "#4d8fc9");
      for (let j = -7; j <= 7; j++)
        box(x, 0.006, j * 0.62, 0.088, 0.009, 0.35, "#ffd646");
    }
  }

  // Long snack aisles. Projecting shelf lips, lit dividers and end posters add parallax.
  for (const side of [-1, 1]) {
    const s = fixture(side < 0 ? "west" : "east"),
      yaw = -side * quarter;
    const x = s.x - (side * s.w) / 2;
    box(s.x, 1.3, 0, s.w - 0.12, 2.6, s.d, ink);
    for (const z of [-2.42, 2.42]) {
      panel(x + side * 0.045, 1.36, z, 4.82, 2.2, art.snacks, yaw);
      for (const y of [0.24, 0.78, 1.33, 1.9, 2.46]) {
        box(x, y, z, 0.085, 0.042, 4.84, cream);
        box(x - side * 0.018, y - 0.032, z, 0.05, 0.02, 4.83, "#a9562d");
      }
    }
    for (let i = -4; i <= 4; i++)
      box(x, 1.35, i * 1.21, 0.08, 2.32, 0.03, "#46525b");
    box(x, 2.63, 0, 0.14, 0.27, 9.8, jade);
    box(x, 2.48, 0, 0.15, 0.04, 9.79, "#fff2ae", true);
    for (let i = 0; i < 3; i++) {
      panel(
        x - side * 0.08,
        2.65,
        (i - 1) * 3.16,
        2.58,
        0.29,
        sign(
          ["PANTRY   /   SNACKS", "BISCUITS   /   CANDY", "QUICK   MEALS"][i],
          jade,
        ),
        yaw,
      );
      panel(
        x - side * 0.09,
        3.25,
        (i - 1) * 3.16,
        1.0,
        0.84,
        art.posters[(i + (side > 0 ? 1 : 0)) % 3],
        yaw,
      );
    }
  }

  // Back wall: eight cold doors in two light boxes, with recessed stock and glass.
  const fridge = fixture("coolers"),
    front = fridge.z + fridge.d / 2;
  box(0, 1.9, -5.15, 9.76, 3.8, 0.1, "#183045");
  const pane = new T.MeshBasicMaterial({
    color: 0xacecff,
    transparent: true,
    opacity: 0.095,
    depthWrite: false,
  });
  for (const x of [-2.4, 2.4]) {
    panel(x, 1.39, front - 0.17, 4.79, 2.2, art.drinks);
    for (const y of [0.27, 0.83, 1.38, 1.94, 2.49]) {
      box(x, y, front - 0.104, 4.8, 0.048, 0.1, ink);
      box(x, y + 0.028, front - 0.044, 4.8, 0.017, 0.027, "#d6ffff", true);
    }
  }
  for (let i = 0; i <= 8; i++) {
    const x = (i - 4) * 1.2;
    box(x, 1.4, front, 0.078, 2.47, 0.13, "#263a47");
    box(x - 0.018, 1.4, front + 0.067, 0.012, 2.34, 0.016, "#8adfdc", true);
    if (i === 8) continue;
    panel(x + 0.6, 1.38, front + 0.008, 1.13, 2.18, pane);
    box(x + 0.13, 1.26, front + 0.083, 0.042, 0.65, 0.052, "#182635");
    box(x + 0.14, 1.26, front + 0.116, 0.013, 0.63, 0.012, cream);
  }
  box(0, 0.135, front - 0.05, 9.65, 0.27, 0.28, ink);
  box(0, 2.68, front, 9.7, 0.32, 0.19, "#135466");
  box(0, 2.5, front + 0.09, 9.7, 0.045, 0.08, "#bdffff", true);
  box(0, 3.33, -5, 9.75, 1, 0.3, jade);
  panel(0, 3.31, -4.83, 4.4, 0.69, sign(brand, jade, "#fff3b9"));
  for (const side of [-1, 1]) {
    panel(side * 3.36, 3.28, -4.82, 1.24, 0.88, art.posters[side < 0 ? 1 : 2]);
    panel(
      side * 3.25,
      2.69,
      front + 0.1,
      2.6,
      0.26,
      sign(side < 0 ? "JUICE   /   MILK" : "SODA   /   TEA", "#135466"),
    );
  }

  // Outside the automatic doors the wet pavement catches the shop lights.
  panel(0, 1.84, 5.17, 10.32, 4.68, art.night, halfTurn);
  for (const x of [-4.91, -3.42, -1.35, 0, 1.35, 3.42, 4.91]) {
    box(x, 1.56, 5.09, 0.085, 3.12, 0.13, ink);
    box(x - 0.021, 1.56, 5.016, 0.018, 3.08, 0.018, "#6c8493");
  }
  for (const y of [0.1, 3.11]) box(0, y, 5.09, 10.35, 0.17, 0.14, ink);
  for (const [y, h, color] of [
    [1.04, 0.13, jade],
    [1.14, 0.044, cream],
    [1.19, 0.054, vermilion],
  ])
    box(0, y, 5.06, 10.38, h, 0.04, color);
  box(0, 3.55, 5.1, width, 0.82, 0.23, "#12293b");
  panel(
    0,
    3.46,
    4.97,
    3.64,
    0.48,
    sign("THANK YOU  /  OPEN 24H", ink, cream, 920),
    halfTurn,
  );
  panel(
    0,
    0.009,
    4.27,
    2.62,
    0.94,
    sign(brand, ink, cream, 520),
    halfTurn,
    -quarter,
  );
  for (const side of [-1, 1])
    panel(
      4.15 * side,
      2.02,
      4.98,
      0.95,
      1.5,
      art.posters[side > 0 ? 1 : 0],
      halfTurn,
    );

  // Pickable stock sits on lit gold pads above real rows of smaller packaged goods.
  const prices = { noodles: 68, milk: 52, soda: 35, tea: 49 };
  for (const s of STANDS) {
    const horizontal = s.w > s.d,
      accent = accents[s.letter];
    const along = (a, y, b, w, h, d, col, lit = false) =>
      horizontal
        ? box(s.x + a, y, s.z + b, w, h, d, col, lit)
        : box(s.x + b, y, s.z + a, d, h, w, col, lit);
    along(0, 0.5, 0, 4.24, 0.96, 0.67, ink);
    along(0, 0.083, 0, 4.22, 0.16, 1.11, ink);
    for (const y of [0.18, 0.53, 0.89]) {
      along(0, y, 0, 4.24, 0.055, 1.14, cream);
      along(0, y - 0.022, 0, 4.25, 0.031, 1.15, accent);
    }
    along(0, 0.953, 0, 4.25, 0.09, 1.15, ink);
    along(0, 1.009, 0, 4.25, 0.042, 1.15, "#fff1c4");
    for (const side of [-1, 1]) {
      const yaw = horizontal ? (side < 0 ? halfTurn : 0) : side * quarter;
      const material = horizontal ? art.drinks : art.snacks;
      for (const offset of [-1.05, 1.05]) {
        const x = horizontal ? s.x + offset : s.x + side * 0.36,
          z = horizontal ? s.z + side * 0.36 : s.z + offset;
        panel(x, 0.53, z, 2.1, 0.75, material, yaw);
      }
      for (let i = 0; i < 18; i++)
        for (let j = 0; j < 2; j++) {
          const k = (Math.floor(i / 3) + j + (s.letter === "C" ? 1 : 0)) % 4;
          const mat = (i % 6 < 3 ? art.labels : art.flavors)[
            ["tea", "soda", "milk", "noodles"][k]
          ];
          const a = i * 0.228 - 1.94,
            b = side * 0.46;
          const x = s.x + (horizontal ? a : b),
            z = s.z + (horizontal ? b : a);
          const h = 0.248 + 0.018 * ((i + j) % 4);
          place(
            k === 2 ? cube : can,
            mat,
            x,
            0.21 + j * 0.35 + h / 2,
            z,
            0.179,
            h,
            0.179,
            "#fff8e3",
            yaw,
          );
          if (i % 3 === 1)
            along(
              a,
              0.157 + j * 0.35,
              side * 0.58,
              0.23,
              0.082,
              0.015,
              "#ffcd59",
            );
        }
      const x = s.x + (horizontal ? side * 2.126 : 0),
        z = s.z + (horizontal ? 0 : side * 2.126);
      panel(
        x,
        0.55,
        z,
        1.05,
        0.85,
        art.posters["ABC".indexOf(s.letter)],
        horizontal ? side * quarter : side < 0 ? halfTurn : 0,
      );
    }
    for (const p of PROPS.filter((p) => p.zone === s.name)) {
      place(can, light, p.x, 1.04, p.z, 0.72, 0.024, 0.72, "#ffbb36");
      place(can, paint, p.x, 1.052, p.z, 0.614, 0.012, 0.614, "#8e5527");
      const ticket = sign(`${p.id}   ₱${prices[p.kind]}`, "#ffd263", ink, 410);
      for (const dir of [-1, 1])
        panel(
          p.x + (horizontal ? 0 : dir * 0.586),
          0.928,
          p.z + (horizontal ? dir * 0.586 : 0),
          0.59,
          0.175,
          ticket,
          horizontal ? (dir > 0 ? 0 : halfTurn) : dir * quarter,
        );
    }
    // Suspended aisle blades are double-sided. No overhead sign blocks a tag.
    const angled = horizontal ? 0 : (s.x < 0 ? 1 : -1) * 0.38;
    const z = horizontal ? s.z : s.z + 0.46;
    const x = horizontal ? s.x : s.x * (lane ? 0.95 : 0.8);
    const height = horizontal && !ice ? 2.56 : 2.89;
    const label = sign(
      `${s.letter}   /   ${s.name.toUpperCase()}`,
      accent,
      cream,
      736,
    );
    for (const i of [-1, 1])
      box(
        x + i * 0.7 * Math.cos(angled),
        (height + 3.96) / 2,
        z - i * 0.7 * Math.sin(angled),
        0.022,
        3.96 - height,
        0.022,
        ink,
      );
    place(cube, paint, x, height, z, 2.45, 0.58, 0.105, ink, angled);
    for (const d of [1, -1])
      panel(
        x + d * 0.055 * Math.sin(angled),
        height,
        z + d * 0.055 * Math.cos(angled),
        2.39,
        0.5,
        label,
        angled + (d === 1 ? 0 : halfTurn),
      );
  }

  // Split the high part of cover into its own batch so the prop camera can
  // cut it away. It stays full-height in both first-person views and all rays.
  const upper = new T.MeshLambertMaterial();
  for (const s of FIXTURES.filter((f) => f.stack)) {
    const { x, z, w, d, h } = s;
    for (let i = 0; i < 4; i++) {
      const y = (h * (i + 0.5)) / 4,
        material = i >= 2 ? upper : paint;
      const crate = (a, b, c, u, v, l, color) =>
        place(cube, material, x + a, y + b, z + c, u, v, l, color);
      crate(
        0,
        0,
        0,
        w - 0.028,
        h / 4 - 0.04,
        d - 0.028,
        ice ? (i % 2 ? "#3888ac" : "#d1f0fb") : i % 2 ? "#9e4d2c" : "#c4783d",
      );
      crate(0, h / 8 - 0.026, 0, w, 0.052, d, ice ? "#253e5f" : "#532925");
      for (const dir of [-1, 1]) {
        crate(
          dir * w * 0.32,
          0,
          0,
          0.05,
          h / 4,
          d,
          ice ? "#6489c9" : "#edaa5e",
        );
        crate(
          0,
          0,
          dir * d * 0.32,
          w,
          h / 4,
          0.06,
          ice ? "#6489c9" : "#edaa5e",
        );
        crate(
          0,
          0,
          dir * (d / 2 - 0.008),
          w * 0.34,
          0.115,
          0.024,
          ice ? "#ffc349" : "#fff0b1",
        );
        crate(0, 0.022, (dir * d) / 2, w * 0.22, 0.021, 0.022, ink);
      }
    }
  }

  // Produce bins in the foreground, individual apples, citrus and limes.
  for (const id of ["apples", "citrus"]) {
    const { x, z, w, d } = fixture(id);
    box(x, 0.36, z, w - 0.08, 0.72, d - 0.06, "#70402d");
    for (let i = 0; i < 5; i++)
      box(x, 0.13 + 0.145 * i, z, w, 0.123, d, i % 2 ? "#ba7742" : "#cf9152");
    for (const side of [-1, 1]) {
      box(x + side * 0.51, 0.79, z, 0.055, 0.21, d, "#ebba75");
      box(x, 0.79, z + side * 0.55, w, 0.21, 0.05, "#e2a966");
    }
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) {
        const color = (
          j < 2
            ? ["#7fa532", "#abcd40"]
            : id === "apples"
              ? ["#ee4125", "#b61c23"]
              : ["#ffd453", "#ff9122"]
        )[(i + j) % 2];
        const px = x + (i - 2) * 0.191,
          pz = z + (j - 2) * 0.206,
          py = 0.854 + Math.sin(i + j) * 0.022;
        place(fruit, paint, px, py, pz, 0.193, 0.181, 0.196, color);
        place(
          fruit,
          paint,
          px + 0.024,
          py + 0.09,
          pz,
          0.085,
          0.02,
          0.038,
          "#426527",
          i * 2,
        );
      }
    panel(
      x,
      0.64,
      z + d / 2 + 0.009,
      0.85,
      0.25,
      sign(
        id === "apples" ? "APPLE   ₱29" : "CITRUS   ₱24",
        "#ffedb3",
        ink,
        490,
      ),
    );
  }

  const till = fixture("register"),
    { x, z } = till;
  box(x, 0.49, z, till.w, 0.98, till.d, jade);
  box(x, 1, z, till.w, 0.055, till.d, cream);
  box(x + 0.42, 1.037, z, 1.14, 0.022, 0.82, "#202833");
  box(x - 0.53, 1.12, z, 0.18, 0.21, 0.18, ink);
  box(x - 0.53, 1.39, z, 0.75, 0.4, 0.096, ink);
  panel(
    x - 0.53,
    1.39,
    z - 0.051,
    0.68,
    0.3,
    sign("₱  0.00", ink, "#5cf3be", 350),
    halfTurn,
  );
  box(x - 0.51, 1.054, z - 0.33, 0.51, 0.062, 0.18, ink);
  box(x - 0.51, 1.088, z - 0.33, 0.4, 0.008, 0.026, "#ff5630", true);
  panel(
    x,
    0.62,
    z - 0.566,
    1.72,
    0.33,
    sign(
      ice ? "03  /  DISPATCH" : lane ? "02  /  CASHIER" : "01  /  CASHIER",
      jade,
    ),
    halfTurn,
  );
  const bin = fixture("baskets");
  box(bin.x, 0.09, bin.z, bin.w, 0.18, bin.d, ink);
  for (let i = 0; i < 7; i++) {
    box(bin.x, 0.204 + i * 0.09, bin.z, 1.06, 0.09, 0.74, "#8c2620");
    box(bin.x, 0.24 + i * 0.09, bin.z, 1.12, 0.04, 0.8, "#ee4e2b");
  }
  box(bin.x, 0.805, bin.z, 0.98, 0.02, 0.64, "#6e222b");
  for (const dx of [-0.37, 0.37])
    box(bin.x + dx, 0.824, bin.z, 0.046, 0.047, 0.79, ink);
  for (const { geometry, material, items } of batches.values()) {
    const group = new T.InstancedMesh(geometry, material, items.length);
    items.forEach(([matrix, color], i) => {
      group.setMatrixAt(i, matrix);
      group.setColorAt(i, color);
    });
    group.userData.highCover = material === upper;
    scene.add(group);
  }
}
