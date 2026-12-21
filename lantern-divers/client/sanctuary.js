import * as T from "./vendor/three.module.js";
import { builder, piece } from "./models.js";
import { glowMap } from "./reef.js";
import { instruments, well, coats } from "./content/soundings.js";
import { lineOpen } from "./shared/world.js";

const flat = [Math.PI / 2, 0, 0],
  gold = "#ffda82",
  milk = "#eaffdf";
// Cross-sections down the spine: x, height of centre, side radius, belly radius.
// The narrowing tail stock and the independently moving flukes give the two
// singers the same silhouette, even when Pip is only a few pixels tall.
const spine = [
  [-3.6, 0.12, 0.04, 0.03],
  [-3.48, 0.07, 0.53, 0.54],
  [-3.16, 0.02, 0.86, 0.88],
  [-2.64, 0, 1.06, 1.12],
  [-1.86, 0, 1.21, 1.24],
  [-1, 0.04, 1.23, 1.25],
  [0.04, 0.05, 1.1, 1.15],
  [1, 0.1, 0.85, 0.88],
  [1.87, 0.17, 0.57, 0.58],
  [2.64, 0.32, 0.34, 0.36],
  [3.16, 0.46, 0.19, 0.23],
  [3.64, 0.51, 0.2, 0.13],
];
function bodyGeometry() {
  const xyz = [],
    colors = [],
    faces = [],
    sides = 24;
  for (const [i, [x, y, w, h]] of spine.entries())
    for (let j = 0; j < sides; j++) {
      const a = (j * 2 * Math.PI) / sides,
        v = Math.cos(a);
      xyz.push(x, y + v * h, Math.sin(a) * w);
      const belly = v < -0.28 - 0.055 * x;
      const color = new T.Color(
        belly
          ? i < 6 && j % 2
            ? "#96c9d1"
            : "#d0f4e9"
          : v < 0.1
            ? "#356699"
            : v < 0.6
              ? "#274577"
              : "#20335e",
      );
      colors.push(...color.toArray());
      if (i) {
        const p = i * sides + j,
          q = i * sides + ((j + 1) % sides);
        faces.push(p - sides, q - sides, p, p, q - sides, q);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}
function singer(scene, geometry, small) {
  const root = new T.Group(),
    tail = new T.Group(),
    b = builder(root),
    fins = [];
  const skin = new T.MeshLambertMaterial({
    vertexColors: !small,
    color: small ? coats[0].back : "#ffffff",
    emissive: small ? "#142438" : "#0b1834",
  });
  root.add(new T.Mesh(geometry, skin));
  scene.add(root);
  tail.position.set(3.46, 0.5, 0);
  root.add(tail);
  const stars = new T.MeshBasicMaterial({
    color: small ? coats[0].spots : "#92f8ff",
  });
  for (const side of [-1, 1]) {
    const fluke = piece(
      tail,
      "ball",
      "#23618a",
      [0.45, 0.04, 0.76 * side],
      [0.57, 0.13, 1.13],
      [0, 0.55 * side, 0],
    );
    if (small) fluke.material = skin;
    piece(
      tail,
      "gem",
      gold,
      [0.99, 0.05, 1.57 * side],
      [0.24, 0.06, 0.24],
      undefined,
      true,
    ).material = stars;
    const fin = new T.Group();
    root.add(fin);
    fin.position.set(-1, -0.39, side * 0.91);
    const paddle = piece(
      fin,
      "ball",
      "#336696",
      [0.58, -0.17, side * 0.89],
      [0.43, 0.16, 1.37],
      [side * 0.18, side * 0.61, -0.14],
    );
    if (small) paddle.material = skin;
    fins.push(fin);
    piece(
      fin,
      "ball",
      milk,
      [0.96, -0.36, side * 1.49],
      [0.25, 0.09, 0.57],
      [side * 0.18, side * 0.61, -0.14],
      true,
    ).material = stars;
    b.add("ball", "#101529", [-2.52, 0.03, side * 1.06], [0.193, 0.2, 0.105]);
    b.add(
      "ball",
      gold,
      [-2.56, 0.055, side * 1.14],
      [0.108, 0.115, 0.043],
      undefined,
      true,
    );
    b.add(
      "ball",
      "#111b34",
      [-2.59, 0.075, side * 1.17],
      [0.058, 0.072, 0.034],
    );
    b.add(
      "ball",
      "#ffffff",
      [-2.62, 0.11, side * 1.19],
      [0.03, 0.03, 0.02],
      undefined,
      true,
    );
    let prior;
    for (let i = 0; i < 4; i++) {
      const [x, y, w, h] = spine[i],
        v = 0.04 - i * 0.133;
      const lip = [x, y + v * h, side * (w * Math.sqrt(1 - v * v) + 0.01)];
      if (prior) b.beam("#173456", prior, lip, 0.022);
      prior = lip;
    }
    for (let i = 2; i < 10; i++) {
      const [x, y, w, h] = spine[i];
      for (let j = 0; j < (small ? 1 : 4); j++) {
        const a = 0.34 + j * 0.3 + 0.14 * Math.sin(7 * i + 3 * j),
          k = j === 2 ? 0.073 : 0.038;
        const pt = [x, y + h * Math.cos(a), side * w * Math.sin(a)];
        b.add(
          "gem",
          j === 2 ? gold : "#86faff",
          pt,
          [k, k * (i % 3 === 0 ? 2.3 : 1), k],
          undefined,
          true,
        );
      }
    }
  }
  b.add("gem", "#2e5682", [0.83, 1.08, 0], [0.54, 0.5, 0.115], [0, 0, -0.59]);
  b.flush();
  return {
    root,
    tint(i) {
      skin.color.set(coats[i].back);
      stars.color.set(coats[i].spots);
    },
    swim(t) {
      tail.rotation.z = 0.36 * Math.sin(t);
      tail.rotation.x = 0.16 * Math.cos(t);
      fins.forEach(
        (fin, i) =>
          (fin.rotation.x = (i ? 1 : -1) * (0.08 + Math.sin(t + 0.5) * 0.29)),
      );
    },
  };
}

// All ornaments are porous reef growth. Nothing here blocks a route or
// changes the server's collision map. Each instrument has a clear centre.
function landmark(scene, site, map) {
  const g = new T.Group(),
    { add, beam, flush } = builder(g),
    color = site.color;
  g.position.fromArray(site.at);
  scene.add(g);
  const stage = site === well;
  const base = stage ? -1.65 : -1.34;
  const ring = (p, r, c = gold) => add("ring", c, p, [r, r, 0.42], flat, true);
  for (let i = 0; i < 19; i++) {
    const a = (i * Math.PI * 2) / 19,
      r = (stage ? 2.65 : 1.87) + 0.26 * Math.cos(7 * a),
      x = r * Math.cos(a),
      z = r * Math.sin(a);
    add(
      "stone",
      i % 2 ? "#264266" : "#1e606a",
      [x, base - 0.41, z],
      [0.62, 0.36 + 0.17 * Math.sin(i), 0.7],
      [0, a, 0.12],
    );
    if (i % 2 === 0)
      add(
        "gem",
        color,
        [x, base + 0.1, z],
        [0.089, 0.27, 0.089],
        [0, a, 0.19],
        true,
      );
    if (i % 3 === 0) {
      const h = 20.85 + site.at[1] + base;
      add(
        "twig",
        "#1c555f",
        [x, base - h / 2, z],
        [0.067, h, 0.065],
        [0, a, 0.085],
      );
      for (let k = 0; k < 6; k++)
        add(
          "gem",
          k % 2 ? "#379d85" : "#46b9a2",
          [x + 0.12 * Math.sin(k), base - 0.5 - k * 0.36, z],
          [0.1, 0.36, 0.16],
          [0.36, a, k % 2 ? 0.6 : -0.6],
        );
    }
  }
  ring([0, base, 0], stage ? 2.48 : 1.63, color);
  ring([0, base + 0.04, 0], stage ? 1.8 : 1.32);
  if (site.id === "organ") {
    g.rotation.y = -1.2;
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.397,
        z = -0.8 + 0.047 * i * i,
        h = 1.32 + 0.34 * Math.abs(i) + 0.48 * Math.sin(i * 2);
      add(
        "drum",
        i % 2 ? "#b34e4f" : "#db7752",
        [x, base + h / 2, z],
        [0.176, h, 0.176],
      );
      ring([x, base + h, z], 0.203);
      ring([x, base + h - 0.17, z], 0.18, color);
      add("drum", "#642e42", [x, base + h + 0.005, z], [0.147, 0.02, 0.147]);
      add(
        "ball",
        color,
        [x, base + h + 0.32, z],
        [0.063, 0.089, 0.063],
        undefined,
        true,
      );
    }
  } else if (site.id === "harp") {
    g.rotation.y = 1.07;
    for (let side of [-1, 1]) {
      const top = [side * 1.76, 1.7 + side * 0.38, -0.45];
      beam("#ab7a3e", [side * 0.9, base, -0.45], top, 0.145);
      add("ball", gold, top, [0.21, 0.21, 0.21], undefined, true);
      for (let j = 0; j < 7; j++)
        add(
          "gem",
          j % 2 ? "#58d5aa" : "#289c77",
          [side * (1.22 + j * 0.118), base + 0.29 + j * 0.4, -0.43],
          [0.24, 0.55, 0.12],
          [0.1, 0, -side * 0.8],
        );
    }
    beam("#eeae4b", [-1.76, 1.32, -0.45], [1.76, 2.08, -0.45], 0.095);
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.32;
      beam(
        j % 2 ? gold : color,
        [x * 0.54, base, -0.45],
        [x, 1.7 + x * 0.215, -0.45],
        0.018,
        true,
        "twig",
      );
      add(
        "gem",
        color,
        [x * 0.9, 0.9 + 0.28 * Math.cos(1.7 * j), -0.45],
        [0.085, 0.12, 0.085],
        undefined,
        true,
      );
    }
  } else if (!stage) {
    for (let j = 0; j < 13; j++) {
      const a = (j * Math.PI * 2) / 13,
        h = 1.26 + 0.65 * Math.sin(j * 3.84);
      const p = [1.56 * Math.cos(a), base + 0.46, 1.56 * Math.sin(a)];
      add(
        "gem",
        j % 2 ? "#754cce" : "#473e9a",
        p,
        [0.39, h, 0.44],
        [0.35, -a, 0],
      );
      add(
        "gem",
        j % 2 ? color : "#81f7ff",
        [p[0], p[1] + h * 0.81, p[2]],
        [0.15, 0.24, 0.15],
        undefined,
        true,
      );
    }
    for (let j = 0; j < 7; j++)
      add(
        "gem",
        "#e9bcff",
        [
          Math.sin(j * 0.898) * 0.91,
          0.94 + 0.36 * Math.cos(j * 0.898),
          Math.cos(j * 0.898) * 0.91,
        ],
        [0.09, 0.29, 0.09],
        undefined,
        true,
      );
  } else {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      beam(
        "#ffe7a2",
        [1.87 * Math.cos(a), base, 1.87 * Math.sin(a)],
        [2.42 * Math.cos(a), base, 2.42 * Math.sin(a)],
        0.035,
        true,
      );
      const x = Math.cos(a) * 5;
      add(
        "gem",
        i % 2 ? "#21628b" : "#484786",
        [x, -4.6, -5.9 + Math.sin(a) * 1.3],
        [0.53, 1.6 + (i % 4) * 0.73, 0.53],
        [0, a, 0.12],
      );
    }
  }
  flush();
  const jewel = piece(
    g,
    "gem",
    color,
    [0, 0, 0],
    [0.34, 0.57, 0.34],
    undefined,
    true,
  );
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  g.add(halo);
  const crown = piece(
    g,
    "ring",
    milk,
    [0, 0, 0],
    [0.65, 0.65, 0.46],
    undefined,
    true,
  );
  return (t, song, local, camera, concert) => {
    const pinned = song.pin === site,
      lit = stage
        ? song.records.size === instruments.length
        : song.records.has(site.id);
    g.visible =
      !concert && g.position.distanceToSquared(local) < (pinned ? 625 : 225);
    if (!g.visible) return;
    crown.visible = pinned || lit;
    crown.lookAt(camera.position);
    jewel.rotation.y = t;
    halo.scale.setScalar((lit ? 3.3 : 2.42) + 0.26 * Math.cos(t * 2));
    jewel.position.y =
      halo.position.y =
      crown.position.y =
        0.25 + 0.13 * Math.sin(t * 1.6);
    halo.material.opacity = pinned ? 0.96 : lit ? 0.8 : 0.48;
  };
}
export function sanctuary(scene, d) {
  const map = glowMap(),
    sites = [...instruments, well].map((a) => landmark(scene, a, map));
  const geometry = bodyGeometry(),
    mother = singer(scene, geometry, false),
    pip = singer(scene, geometry, true);
  const beside = new T.Vector3(),
    delta = new T.Vector3();
  const nursery = new T.Vector3(...well.at);
  let coat = -1;
  pip.root.scale.setScalar(0.135);
  return (t, local, right, camera, song, dt, concert) => {
    for (const site of sites) site(t, song, local, camera, concert);
    mother.root.visible =
      song.records.size === instruments.length &&
      local.distanceToSquared(nursery) < 225;
    if (mother.root.visible) {
      mother.root.position.set(
        0.66 + 0.67 * Math.sin(t * 0.44),
        -3.25 + 0.23 * Math.sin(t * 0.84),
        -25.35,
      );
      mother.root.rotation.set(
        -0.14,
        -0.24 + 0.15 * Math.sin(t * 0.35),
        -0.03 + 0.045 * Math.sin(t * 0.62),
      );
      mother.swim(t * 1.16);
    }
    if (song.coat < 0) {
      pip.root.visible = false;
      return;
    }
    if (coat !== song.coat) {
      coat = song.coat;
      pip.tint(coat);
    }
    if (concert) {
      pip.root.visible = true;
      pip.root.scale.setScalar(0.24);
      pip.root.position.copy(mother.root.position);
      pip.root.position.x -= 2.33;
      pip.root.position.y += -1.26 + 0.14 * Math.sin(t * 2);
      pip.root.position.z += 1.08;
      pip.root.rotation.set(0.05, Math.PI - 0.22, 0.18);
      pip.swim(t * 3);
      return;
    }
    pip.root.scale.setScalar(0.148);
    // A little lag on turns, but never drag the calf through a ceiling on recall.
    beside
      .copy(local)
      .addScaledVector(right, Math.min(1.38, camera.aspect * 1.52));
    beside.y = Math.min(-0.38, beside.y + 0.43 + 0.15 * Math.sin(t * 2.12));
    if (
      !lineOpen(d, local.toArray(), beside.toArray(), 0.2) ||
      camera.position.distanceTo(beside) < 1
    ) {
      pip.root.visible = false;
      return;
    }
    if (
      !pip.root.visible ||
      pip.root.position.distanceToSquared(beside) > 7 ||
      !t
    )
      pip.root.position.copy(beside);
    pip.root.visible = true;
    delta.subVectors(beside, pip.root.position);
    pip.root.position.lerp(beside, 1 - Math.exp(-dt * 6));
    pip.root.rotation.set(
      -0.1,
      Math.atan2(-right.z, right.x) - 0.4,
      0.08 * Math.cos(t * 1.65) - delta.y * 0.25,
    );
    pip.swim(t * 4);
  };
}
