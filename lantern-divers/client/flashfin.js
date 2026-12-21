import * as T from "./vendor/three.module.js";

const { sin, cos, PI } = Math;
const ink = "#16172e",
  pearl = "#fffae0",
  gold = "#ffd570";
const skin = new T.MeshLambertMaterial({
  vertexColors: true,
  emissive: "#211929",
});
const light = new T.MeshBasicMaterial({ vertexColors: true });

function joint(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// One indexed, vertex-painted mesh per moving part. Both pearls and curved
// strokes are built from elliptical rings, with a single vertex at each pole.
function paint(parent, material = skin) {
  const xyz = [],
    colors = [],
    faces = [];
  function surface(color, tip, n, sides, section) {
    const start = new T.Color(color),
      end = new T.Color(tip),
      tint = new T.Color();
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        [x, y, z, rx, ry, depth] = section(t);
      tint.lerpColors(start, end, t);
      const base = xyz.length / 3;
      const count = i === 0 || i === n ? 1 : sides;
      for (let j = 0; j < count; j++) {
        const a = (j * 2 * PI) / sides;
        xyz.push(x + cos(a) * rx, y + cos(a) * ry, z + sin(a) * depth);
        colors.push(tint.r, tint.g, tint.b);
      }
      if (!i) continue;
      for (let j = 0; j < sides; j++) {
        const p = base + j,
          q = base + ((j + 1) % sides);
        if (i === 1) faces.push(base - 1, p, q);
        else if (i === n) faces.push(p - sides, base, q - sides);
        else faces.push(p - sides, p, q - sides, q - sides, p, q);
      }
    }
  }
  function oval(c, x, y, z, w, h = w, d = w, top = c) {
    const n = w > 0.25 ? 12 : w > 0.08 ? 7 : 5;
    surface(c, top, n, 2 * n, (t) => [
      x,
      y - h * cos(PI * t),
      z,
      w * sin(PI * t),
      0,
      d * sin(PI * t),
    ]);
  }
  // Each knot is [x, y, radius]; squeeze the depth to draw a leaf-like fin.
  function stroke(c, knots, z = 0, depth = 1, tip = c) {
    const curve = new T.CatmullRomCurve3(knots.map((p) => new T.Vector3(...p)));
    surface(c, tip, (knots.length - 1) * 3, 10, (t) => {
      const { x, y, z: r } = curve.getPoint(t),
        tangent = curve.getTangent(t);
      const s = r / Math.hypot(tangent.x, tangent.y);
      return [x, y, z, s * tangent.y, -s * tangent.x, r * depth];
    });
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(faces);
    if (material === skin) g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, material);
    parent.add(mesh);
    return mesh;
  }
  return { oval, stroke, finish };
}

function eye(parent, x, y, z, r, yaw) {
  const socket = joint(parent, x, y, z);
  socket.rotation.y = yaw;
  const b = paint(socket, light);
  b.oval(pearl, 0, 0, 0, r, r * 1.09, r * 0.49);
  b.oval("#5e426d", 0, 0, 0.2 * r, 0.87 * r, 0.95 * r, 0.49 * r, ink);
  b.oval("#0e142a", 0, 0.11 * r, 0.43 * r, 0.74 * r, 0.75 * r, 0.32 * r);
  b.oval("#ffffff", -0.28 * r, 0.41 * r, 0.715 * r, 0.23 * r);
  b.oval("#a2fffd", 0.36 * r, -0.23 * r, 0.68 * r, 0.105 * r);
  return b.finish();
}

function star(b, x, y, z, r, c = pearl) {
  b.stroke(
    c,
    [
      [x - r * 0.76, y, 0],
      [x, y, 0.2 * r],
      [x + r * 0.76, y, 0],
    ],
    z,
  );
  b.stroke(
    c,
    [
      [x, y - r, 0],
      [x, y, 0.21 * r],
      [x, y + r, 0],
    ],
    z,
  );
}

// A honey lantern. Its quills rise independently of the expanding belly.
function puffer(body, color) {
  const melon = joint(body),
    b = paint(melon),
    dots = paint(melon, light);
  const rays = paint(body),
    sparks = paint(body, light),
    eyes = [],
    fins = [];
  b.oval("#f38632", 0, 0, 0, 0.59, 0.49, 0.53, color);
  b.oval("#ffda8d", 0, -0.134, 0.04, 0.548, 0.38, 0.52, "#fff6c6");
  for (let i = 0; i < 15; i++) {
    const a = (i * 2 * PI) / 15,
      x = sin(a),
      y = cos(a);
    rays.stroke(
      "#ea7131",
      [
        [x * 0.36, y * 0.32, 0],
        [x * 0.53, y * 0.46, 0.083],
        [x * 0.687, y * 0.64, 0],
      ],
      0,
      0.9,
      gold,
    );
  }
  const quills = rays.finish();
  for (const s of [-1, 1]) {
    eyes.push(eye(melon, s * 0.255, 0.043, 0.48, 0.133, s * 0.47));
    dots.oval("#ff876a", s * 0.34, -0.09, 0.425, 0.085, 0.043, 0.04);
    for (let j = 0; j < 4; j++) {
      const x = 0.09 + j * 0.117,
        y = 0.34 - j * j * 0.02;
      const z = 0.53 * Math.sqrt(1 - (x / 0.59) ** 2 - (y / 0.49) ** 2);
      b.oval("#c4682e", s * x, y, z, 0.055, 0.05, 0.043);
      dots.oval(gold, s * x, y + 0.004, z + 0.027, 0.032);
    }
    const fin = joint(body, s * 0.45, -0.09, 0.04),
      fan = paint(fin);
    fan.stroke(
      "#d75333",
      [
        [0, 0, 0],
        [s * 0.21, 0.016, 0.115],
        [s * 0.435, 0.15, 0],
      ],
      0,
      0.42,
      color,
    );
    fan.stroke(
      "#df572d",
      [
        [0, 0, 0],
        [s * 0.22, -0.075, 0.084],
        [s * 0.362, -0.103, 0],
      ],
      0,
      0.48,
      gold,
    );
    fan.stroke(
      pearl,
      [
        [s * 0.12, 0.02, 0],
        [s * 0.23, 0.05, 0.015],
        [s * 0.39, 0.13, 0],
      ],
      0.04,
      0.7,
    );
    fan.finish();
    fins.push(fin);
    star(sparks, s * 0.585, 0.56, 0.08, 0.105);
    star(sparks, s * 0.73, 0.398, 0.09, 0.052, gold);
    star(sparks, s * 0.55, -0.572, 0.04, 0.071, color);
  }
  star(dots, 0, 0.226, 0.473, 0.084);
  dots.finish();
  b.finish();
  const lips = joint(melon, 0, -0.109, 0.558),
    mouth = paint(lips, light);
  mouth.oval("#f7794e", 0, 0, 0, 0.103, 0.083, 0.036);
  mouth.oval("#64223c", 0, 0, 0.028, 0.064, 0.062, 0.021);
  mouth.finish();
  const burst = sparks.finish();
  return (t, p, blink) => {
    body.rotation.set(
      -0.05 + 0.055 * sin(t * 2),
      -0.39 + 0.13 * sin(t * 1.13) + p * 0.2,
      0.07 * cos(t * 1.6),
    );
    const breath = 0.018 * sin(t * 3.2);
    melon.scale.set(1 + 0.19 * p + breath, 1 + 0.34 * p + breath, 1 + 0.16 * p);
    quills.scale.setScalar(0.93 + 0.42 * p + breath);
    lips.scale.y = 0.45 + 0.69 * p + 0.1 * sin(t * 5);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      eyes[i].scale.y = blink;
      fins[i].rotation.z = s * (0.24 * sin(6 * t) + 0.53 * p);
      fins[i].rotation.y = s * (0.22 * cos(6 * t) + 0.12);
    }
    burst.visible = p > 0;
    burst.scale.setScalar(0.89 + 0.13 * p + 0.047 * sin(t * 4));
  };
}

// Silkfin opens its two long feeding arms like a conductor. Shorter pairs
// trail the beat and the ruffled mantle spreads into a pair of sails.
function cuttle(body, color) {
  const b = paint(body),
    freckles = paint(body, light),
    lace = paint(body, light);
  const frills = [],
    eyes = [],
    arms = [],
    feelers = [];
  b.oval("#b93975", 0, 0.24, -0.06, 0.403, 0.513, 0.345, color);
  b.oval("#ffc6a8", 0, 0, 0, 0.46, 0.282, 0.35, color);
  freckles.stroke(
    "#6f284b",
    [
      [-0.081, -0.064, 0],
      [0, -0.104, 0.016],
      [0.081, -0.064, 0],
    ],
    0.34,
  );
  for (const s of [-1, 1]) {
    eyes.push(eye(body, s * 0.251, 0.018, 0.297, 0.142, s * 0.5));
    freckles.oval("#ff7176", 0.307 * s, -0.11, 0.241, 0.058, 0.029, 0.027);
    for (let j = 0; j < 3; j++) {
      const x = 0.14 + j * 0.06,
        y = 0.62 - j * 0.106;
      const z =
        0.345 * Math.sqrt(1 - ((y - 0.24) / 0.513) ** 2 - (x / 0.403) ** 2) -
        0.06;
      freckles.oval(pearl, x * s, y, z, 0.024);
      lace.oval("#8effef", x * s, y, z, 0.042);
    }
    const sail = joint(body, 0.26 * s, 0.17, -0.1),
      f = paint(sail);
    f.stroke(
      "#ee406d",
      [
        [0, -0.16, 0],
        [0.15 * s, 0.02, 0.13],
        [0.223 * s, 0.21, 0.123],
        [0.164 * s, 0.377, 0.106],
        [-0.16 * s, 0.55, 0],
      ],
      0,
      0.55,
      "#ffab91",
    );
    f.stroke(
      "#ffdad2",
      [
        [0.09 * s, -0.127, 0],
        [0.293 * s, 0.061, 0.037],
        [0.35 * s, 0.226, 0.036],
        [0.248 * s, 0.45, 0.041],
        [0.025 * s, 0.536, 0],
      ],
      0,
      1,
      "#ffdc86",
    );
    f.finish();
    frills.push(sail);
    const arm = joint(body, s * 0.225, -0.136, 0.061),
      a = paint(arm);
    a.stroke(
      "#db376c",
      [
        [0, 0.064, 0],
        [s * 0.113, -0.137, 0.081],
        [s * 0.232, -0.37, 0.043],
        [s * 0.4, -0.41, 0.043],
        [s * 0.494, -0.313, 0.067],
        [s * 0.443, -0.219, 0],
      ],
      0,
      0.94,
      "#ffb892",
    );
    for (let k = 0; k < 3; k++)
      a.oval(
        pearl,
        s * (0.25 + 0.088 * k),
        -0.392 - 0.02 * sin((k * PI) / 2),
        0.042,
        0.018,
      );
    a.finish();
    arms.push(arm);
    const hand = joint(body, 0.08 * s, -0.156, 0.09),
      h = paint(hand);
    for (let j = 0; j < 3; j++) {
      const u = 0.091 * s * j,
        v = -0.58 + j * 0.092;
      h.stroke(
        color,
        [
          [u * 0.4, 0.04, 0],
          [u, -0.147, 0.064],
          [u * 0.9, v + 0.121, 0.05],
          [u + 0.046 * s, v, 0.032],
          [u + 0.125 * s, v + 0.057, 0],
        ],
        0.126 - 0.103 * j,
        1,
        "#ffd9bb",
      );
    }
    h.finish();
    feelers.push(hand);
    star(lace, 0.762 * s, -0.29, 0.22, 0.099, "#91fff5");
    star(lace, 0.625 * s, -0.425, 0.2, 0.066);
    star(lace, 0.414 * s, 0.619, 0.11, 0.079, gold);
  }
  star(freckles, 0, 0.41, 0.254, 0.091, gold);
  b.finish();
  freckles.finish();
  const flash = lace.finish();
  return (t, p, blink) => {
    body.rotation.set(
      0.09 * cos(t * 1.6),
      0.32 + 0.16 * sin(t) - 0.19 * p,
      0.065 * sin(t * 2.6),
    );
    body.scale.y = 1 + 0.034 * sin(t * 3.1) + 0.073 * p;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        wave = sin(t * 4 + s * 0.62);
      eyes[i].scale.y = blink;
      frills[i].rotation.set(
        0.22 * wave,
        s * (0.28 * cos(4 * t) + 0.14),
        -s * (0.13 * wave + 0.62 * p),
      );
      arms[i].rotation.z = s * (0.13 * wave + p * 0.83);
      feelers[i].rotation.set(
        0.19 * cos(t * 2.8 + s),
        0.23 * wave,
        s * (0.1 * sin(t * 3.5 + s) + 0.22 * p),
      );
    }
    flash.visible = p > 0;
    flash.rotation.y = 0.035 * sin(t * 4);
  };
}

// The comet rears back to blow a star; the spiral swings like a pendulum.
function horse(body, color) {
  body.scale.setScalar(0.95); // Leave the upper corner of its portrait for the comet.
  const spine = paint(body),
    jewels = paint(body, light);
  spine.stroke(
    "#1ab29c",
    [
      [0.21, -0.369, 0],
      [-0.03, -0.28, 0.146],
      [-0.128, -0.094, 0.195],
      [0.025, 0.168, 0.144],
      [-0.014, 0.31, 0.157],
      [-0.116, 0.433, 0],
    ],
    0,
    0.94,
    color,
  );
  spine.oval("#ffd98a", -0.154, -0.091, 0, 0.177, 0.203, 0.179, "#fff5cb");
  for (let j = 0; j < 5; j++) {
    const x = 0.18 - 0.11 * sin(j * 0.6),
      y = 0.127 - 0.099 * j;
    spine.oval("#148a91", x - 0.021, y, 0, 0.053);
    jewels.oval(gold, x - 0.021, y, 0.034, 0.027);
  }
  spine.finish();
  jewels.finish();
  const head = joint(body, -0.139, 0.404, 0),
    face = paint(head),
    gleam = paint(head, light);
  face.oval("#21b8a3", 0, 0, 0, 0.259, 0.222, 0.218, color);
  face.stroke(
    "#46d5b8",
    [
      [-0.09, 0.017, 0],
      [-0.212, -0.05, 0.103],
      [-0.393, -0.131, 0.062],
      [-0.463, -0.142, 0.078],
      [-0.496, -0.157, 0],
    ],
    0,
    1,
    "#ffe19c",
  );
  face.oval("#ffc165", -0.465, -0.146, 0, 0.049, 0.084, 0.082);
  face.oval("#91414c", -0.494, -0.153, 0, 0.029, 0.051, 0.055);
  for (let j = 0; j < 3; j++) {
    const x = 0.08 * j;
    face.stroke(
      "#159b95",
      [
        [x - 0.08, 0.094, 0],
        [x, 0.24 - 0.028 * j, 0.058],
        [x + 0.135, 0.405 - 0.077 * j, 0],
      ],
      0,
      0.74,
      color,
    );
  }
  const iris = eye(head, -0.099, 0.021, 0.2, 0.111, -0.46);
  gleam.oval("#ffb07c", -0.045, -0.09, 0.193, 0.048, 0.021, 0.022);
  star(gleam, 0.121, 0.053, 0.189, 0.064, gold);
  gleam.oval(gold, 0.1, 0.366, 0, 0.033);
  face.finish();
  gleam.finish();
  const tail = joint(body, 0.058, -0.327),
    coil = paint(tail),
    tip = paint(tail, light);
  coil.stroke(
    "#1ab29c",
    [
      [-0.195, 0.096, 0],
      [-0.052, 0.034, 0.111],
      [0.163, -0.031, 0.085],
      [0.282, -0.225, 0.068],
      [0.153, -0.401, 0.059],
      [-0.059, -0.381, 0.056],
      [-0.113, -0.218, 0.049],
      [0.018, -0.147, 0.038],
      [0.106, -0.242, 0.033],
      [0.034, -0.293, 0],
    ],
    0,
    0.99,
    color,
  );
  star(tip, 0.036, -0.284, 0.023, 0.057, gold);
  coil.finish();
  tip.finish();
  const wing = joint(body, 0.101, 0.119, -0.038),
    sail = paint(wing);
  for (let j = 0; j < 3; j++) {
    const y = 0.173 - 0.164 * j,
      x = 0.305 - 0.038 * j;
    sail.stroke(
      "#198e9d",
      [
        [0, -0.039, 0],
        [x * 0.55, y * 0.39 - 0.077, 0.081],
        [x, y - 0.044, 0.069],
        [x + 0.169, y + 0.088, 0],
      ],
      -0.044 * j,
      0.43,
      j === 1 ? gold : color,
    );
  }
  sail.finish();
  const paddle = joint(body, -0.026, 0.058, 0.131),
    fan = paint(paddle);
  fan.stroke(
    "#24b1a7",
    [
      [0, 0, 0],
      [0.104, -0.095, 0.068],
      [0.228, -0.111, 0],
    ],
    0,
    0.63,
    color,
  );
  fan.finish();
  const comet = paint(head, light);
  star(comet, -0.65, -0.192, 0.018, 0.125, gold);
  star(comet, -0.593, -0.019, 0.04, 0.056);
  star(comet, -0.451, 0.137, 0.042, 0.041, color);
  comet.stroke(pearl, [
    [-0.634, -0.185, 0],
    [-0.518, 0.064, 0.011],
    [-0.315, 0.212, 0],
  ]);
  const wish = comet.finish();
  return (t, p, blink) => {
    body.rotation.set(
      -0.047 * cos(t * 2),
      0.39 + 0.134 * cos(t * 1.2),
      0.055 * sin(t * 1.7) - 0.18 * p,
    );
    head.rotation.set(0, 0.13, -0.39 * p + 0.075 * sin(t * 2.42));
    iris.scale.y = blink;
    tail.rotation.z = 0.2 * sin(t * 2.35) + 0.57 * p;
    wing.rotation.set(0.35 * cos(t * 6), 0.23 * sin(t * 6), -0.28 + 0.78 * p);
    wing.scale.setScalar(1 + 0.174 * p);
    paddle.rotation.z = 0.28 * sin(t * 6.2) + 0.38 * p;
    wish.visible = p > 0;
    wish.scale.setScalar(0.811 + 0.114 * p + 0.012 * cos(t * 4));
  };
}

// Crown sea dragon: a violet pennant with a branched, living tiara.
function dragon(body, color) {
  const b = paint(body),
    spots = paint(body, light);
  b.stroke(
    color,
    [
      [-0.405, 0.343, 0],
      [-0.275, 0.186, 0.129],
      [-0.287, -0.062, 0.145],
      [-0.14, -0.219, 0.148],
      [0.089, -0.136, 0.142],
      [0.277, -0.095, 0.103],
      [0.43, -0.194, 0],
    ],
    0,
    0.99,
    "#8453c7",
  );
  b.stroke(
    "#ffdeb4",
    [
      [-0.4, 0.191, 0],
      [-0.386, -0.08, 0.056],
      [-0.218, -0.298, 0.061],
      [-0.044, -0.31, 0.043],
      [0.146, -0.174, 0],
    ],
    0.024,
    0.93,
    gold,
  );
  for (let j = 0; j < 6; j++) {
    const x = -0.246 + 0.106 * j,
      y = -0.116 - 0.081 * cos(j * 1.004 - 0.75);
    spots.oval(j % 2 ? pearl : gold, x, y, 0.116 - j * 0.005, 0.025);
  }
  b.finish();
  spots.finish();
  const head = joint(body, -0.363, 0.235),
    face = paint(head),
    details = paint(head, light);
  face.oval("#a770e6", 0, 0, 0, 0.24, 0.205, 0.189, color);
  face.oval("#ffcfaf", -0.182, -0.069, 0, 0.202, 0.095, 0.134, "#ecadf7");
  face.stroke(
    "#9454c8",
    [
      [0.068, 0.019, 0],
      [0.192, 0.107, 0.072],
      [0.356, 0.161, 0],
    ],
    0.03,
    0.83,
    color,
  );
  face.oval(ink, -0.329, -0.042, 0.089, 0.018);
  const iris = eye(head, -0.057, 0.023, 0.186, 0.098, -0.305);
  details.stroke(
    ink,
    [
      [-0.359, -0.091, 0],
      [-0.249, -0.112, 0.011],
      [-0.159, -0.079, 0],
    ],
    0.115,
  );
  details.oval("#ff9eae", -0.002, -0.082, 0.166, 0.048, 0.021, 0.022);
  star(details, 0.104, 0.055, 0.166, 0.042, gold);
  const crown = joint(head, 0, 0.125),
    antlers = paint(crown),
    tips = paint(crown, light);
  for (const s of [-1, 1]) {
    antlers.stroke(
      "#db6b65",
      [
        [0.037 * s, -0.029, 0],
        [0.083 * s, 0.063, 0.038],
        [0.118 * s, 0.166, 0.022],
        [0.2 * s, 0.228, 0],
      ],
      -0.018,
      0.85,
      gold,
    );
    antlers.stroke(
      "#ffac52",
      [
        [0.11 * s, 0.138, 0],
        [0.076 * s, 0.201, 0.018],
        [0.077 * s, 0.265, 0],
      ],
      -0.018,
      0.97,
      gold,
    );
    tips.oval(gold, 0.192 * s, 0.225, -0.018, 0.032);
    tips.oval(pearl, 0.077 * s, 0.26, -0.018, 0.023);
  }
  star(tips, 0, 0.179, 0.068, 0.088);
  antlers.finish();
  tips.finish();
  face.finish();
  details.finish();
  const beard = joint(head, -0.221, -0.079, 0.095),
    whisker = paint(beard);
  whisker.stroke(
    gold,
    [
      [0, 0.014, 0],
      [-0.158, -0.051, 0.022],
      [-0.26, -0.216, 0.012],
      [-0.196, -0.322, 0],
    ],
    0,
    1,
    color,
  );
  whisker.stroke(
    color,
    [
      [-0.012, 0, 0],
      [-0.074, -0.147, 0.034],
      [-0.161, -0.227, 0],
    ],
    0,
    0.67,
    "#ffc778",
  );
  whisker.finish();
  const tail = joint(body, 0.29, -0.115),
    ribbon = paint(tail),
    scale = paint(tail, light);
  ribbon.stroke(
    "#8453c7",
    [
      [-0.107, 0.014, 0],
      [0.044, -0.012, 0.097],
      [0.215, -0.211, 0.08],
      [0.441, -0.214, 0.061],
      [0.526, -0.042, 0.048],
      [0.43, 0.047, 0.032],
      [0.333, -0.046, 0],
    ],
    0,
    0.9,
    color,
  );
  for (let j = 0; j < 3; j++) {
    const x = 0.195 + 0.138 * j;
    ribbon.stroke(
      "#aa50bd",
      [
        [x, -0.195, 0],
        [x + 0.054, -0.34, 0.063],
        [x + 0.039 * j, -0.554 + j * 0.089, 0],
      ],
      -0.008,
      0.58,
      j === 1 ? gold : color,
    );
  }
  star(scale, 0.351, -0.033, 0.019, 0.064, gold);
  ribbon.finish();
  scale.finish();
  const plumes = [];
  for (let j = 0; j < 3; j++) {
    const g = joint(body, -0.135 + 0.17 * j, -0.17 + 0.055 * j, -0.026),
      leaf = paint(g);
    const h = 0.65 - j * 0.065;
    leaf.stroke(
      "#7a49bd",
      [
        [0, 0, 0],
        [0.038, 0.19, 0.073],
        [0.022, 0.39, 0.12],
        [0.081, h - 0.11, 0.063],
        [0.183, h, 0],
      ],
      0,
      0.51,
      j === 1 ? "#ffaca7" : color,
    );
    leaf.stroke(
      gold,
      [
        [0.018, 0.09, 0],
        [0.038, 0.322, 0.015],
        [0.072, h - 0.128, 0],
      ],
      0.053,
    );
    leaf.finish();
    plumes.push(g);
  }
  const sky = paint(body, light);
  for (let j = 0; j < 7; j++) {
    const a = j * 0.324 - 0.83;
    star(
      sky,
      0.856 * sin(a),
      0.834 * cos(a),
      0.049,
      j === 2 ? 0.113 : j % 2 ? 0.045 : 0.071,
      j % 2 ? color : gold,
    );
  }
  const diadem = sky.finish();
  return (t, p, blink) => {
    body.rotation.set(
      0.064 * cos(t * 1.8),
      0.31 + 0.116 * sin(t),
      0.056 * sin(t * 2) - 0.099 * p,
    );
    head.rotation.set(0, 0.254, 0.107 * cos(t * 1.72) - 0.27 * p);
    iris.scale.y = blink;
    crown.scale.set(1 + 0.32 * p, 1 + 0.19 * p, 1);
    beard.rotation.z = 0.206 * sin(t * 2.4) + 0.25 * p;
    tail.rotation.z = 0.252 * cos(t * 2.2) + 0.59 * p;
    for (let j = 0; j < plumes.length; j++) {
      plumes[j].rotation.set(
        0.19 * sin(t * 3 - j),
        0.14 * cos(t * 2 - j),
        -0.7 - 0.21 * j + 0.08 * cos(t * 3 - j) + p * (0.68 - 0.08 * j),
      );
    }
    diadem.visible = p > 0;
    diadem.rotation.z = 0.054 * sin(t * 2);
    diadem.scale.setScalar(0.907 + 0.035 * p + 0.019 * sin(t * 3));
  };
}

const rigs = { puffer, cuttle, horse, dragon };
export function flashfin(scene, subjects) {
  const animals = subjects.map(({ id, at, color, radius, name }) => {
    const root = joint(scene, ...at),
      body = joint(root);
    root.name = name;
    root.visible = false;
    root.scale.setScalar(radius);
    const pose = rigs[id](body, color);
    // The whole animal shares a tint; eyes and highlights stay unshaded.
    const coat = skin.clone(),
      glow = new T.Color(color).multiplyScalar(0.23);
    body.traverse((part) => {
      if (part.material === skin) part.material = coat;
    });
    return { id, root, body, pose, coat, glow, power: 0 };
  });
  const facing = new T.Matrix4(),
    up = new T.Vector3();
  let last = -1;
  return function tick(t, camera, litId, rareUnlocked, reduced) {
    // Use the photographer's up vector even when looking straight down.
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const step = reduced || !t || t < last ? 1 : Math.min(1, 5 * (t - last));
    last = t;
    if (reduced) t = 0;
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i],
        { id, root, body } = a;
      root.visible =
        (id !== "dragon" || !!rareUnlocked) &&
        root.position.distanceToSquared(camera.position) <= 169;
      if (!root.visible) {
        a.power = 0;
        continue;
      }
      facing.lookAt(camera.position, root.position, up);
      root.quaternion.setFromRotationMatrix(facing);
      body.position.y = 0.037 * sin(1.85 * t + i);
      // A shutter on the very first lit frame still catches a response.
      a.power =
        id === litId
          ? Math.min(1, Math.max(0.42, a.power + step))
          : Math.max(0, a.power - step);
      const p = a.power * a.power * (3 - 2 * a.power);
      const blink =
        1 -
        (1 - p) * 0.93 * Math.max(0, 1 - Math.abs(((t + i) % 5.3) - 2.6) * 8);
      a.coat.emissive.lerpColors(
        skin.emissive,
        a.glow,
        p * (0.87 + 0.13 * cos(t * 3)),
      );
      a.pose(t, p, blink);
    }
  };
}
