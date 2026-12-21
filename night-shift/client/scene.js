import * as T from "./vendor/three.module.js";
import { SHOP, GOODS, STANDS, PROPS } from "./shop.js";

// Procedural, locally drawn packaging: no asset server or GLTF pipeline needed.
function texture(width, height, paint) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  paint(c.getContext("2d"), width, height);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
function lettering(text, bg, fg) {
  return texture(512, 96, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 57px monospace";
    g.fillText(text, w / 2, h / 2, w - 24);
  });
}
function wrapper(kind) {
  const { ink, paper, print } = GOODS[kind];
  return texture(384, 256, (g, w, h) => {
    g.fillStyle = paper;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ink;
    g.fillRect(0, 36, w, 143);
    g.fillRect(0, 193, w, 7);
    g.fillStyle = paper;
    g.textAlign = "center";
    g.font = "italic bold 53px Georgia";
    for (const x of [w * 0.25, w * 0.75]) {
      g.fillText(print, x, 127, w * 0.43);
      g.font = "bold 20px monospace";
      g.fillText("NITE MART", x, 78);
      g.font = "italic bold 53px Georgia";
    }
    g.fillStyle = ink;
    for (let x = 20; x < 90; x += 5) g.fillRect(x, 215, (x % 3) + 1, 24);
  });
}
export function shopScene(stage) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.background = new T.Color("#273d3d");
  scene.fog = new T.Fog("#869d90", 8, 23);
  const camera = new T.PerspectiveCamera(66, 1, 0.06, 35);
  camera.rotation.order = "YXZ";
  stage.prepend(renderer.domElement);
  const unit = new T.BoxGeometry(1, 1, 1),
    colors = new Map();
  const mat = (c) => {
    if (!colors.has(c)) colors.set(c, new T.MeshLambertMaterial({ color: c }));
    return colors.get(c);
  };
  const mesh = (g, m, x, y, z, parent = scene) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const block = (x, y, z, w, h, d, color, parent = scene) => {
    const o = mesh(
      unit,
      typeof color === "string" ? mat(color) : color,
      x,
      y,
      z,
      parent,
    );
    o.scale.set(w, h, d);
    return o;
  };
  const sign = (text, bg, fg, x, y, z, w, h, angle = 0) => {
    const label = new T.MeshBasicMaterial({ map: lettering(text, bg, fg) });
    const o = mesh(new T.PlaneGeometry(w, h), label, x, y, z);
    o.rotation.y = angle;
  };
  scene.add(new T.HemisphereLight("#fff5d4", "#b0bfa5", 1.9));
  const sun = new T.DirectionalLight("#ffedc4", 1.55);
  sun.position.set(-2, 7, 4);
  scene.add(sun);
  const floor = texture(128, 128, (g) => {
    g.fillStyle = "#899d87";
    g.fillRect(0, 0, 128, 128);
    for (const [x, y] of [
      [1, 1],
      [65, 65],
      [1, 65],
      [65, 1],
    ]) {
      g.fillStyle = x === y ? "#ece3c2" : "#c9d2b7";
      g.fillRect(x, y, 62, 62);
    }
  });
  floor.wrapS = floor.wrapT = T.RepeatWrapping;
  floor.repeat.set(7, 7);
  const half = SHOP.half;
  block(
    0,
    -0.08,
    0,
    half * 2,
    0.15,
    half * 2,
    new T.MeshLambertMaterial({ map: floor }),
  );
  for (const s of [-1, 1]) {
    block(0, 2, s * (half + 0.05), 2 * half, 4, 0.1, "#8ba99e");
    block(s * (half + 0.05), 2, 0, 0.1, 4, 2 * half, "#d1c9a6");
    block(0, 2.8, s * half, 2 * half, 0.15, 0.08, "#a94033");
    block(s * half, 2.8, 0, 0.08, 0.15, 2 * half, "#a94033");
    block(0, 0.21, s * half, 2 * half, 0.42, 0.08, "#31544a");
    block(s * half, 0.21, 0, 0.08, 0.42, 2 * half, "#31544a");
  }
  block(0, 4.08, 0, 2 * half, 0.18, 2 * half, "#cfcfb4");
  for (const x of [-2.8, 0, 2.8])
    block(
      x,
      3.95,
      -0.3,
      0.14,
      0.08,
      6,
      new T.MeshBasicMaterial({ color: "#fff8d4" }),
    );
  // Freezer panes and entrance windows stay flush to the wall, outside the aisles.
  for (let i = -3; i <= 3; i++) {
    block(i * 1.13, 1.54, -5.1, 1.06, 1.78, 0.07, "#426d70");
    block(i * 1.13 - 0.37, 1.55, -5.04, 0.06, 0.58, 0.07, "#dfdfbb");
  }
  for (let i = -2; i <= 2; i++) {
    block(i * 1.75, 1.7, 5.1, 1.6, 1.85, 0.07, "#243f4c");
    block(i * 1.75, 1.18, 5.04, 1.58, 0.04, 0.04, "#a2ada2");
  }
  sign("NITE MART  /  OPEN", "#214b42", "#f8e6ac", 0, 3.23, -5.09, 5.2, 0.65);
  sign(
    "A / NOODLE BAR",
    "#a54834",
    "#fff0c1",
    -5.11,
    2.35,
    -0.65,
    3.5,
    0.63,
    Math.PI / 2,
  );
  sign(
    "C / CHECKOUT",
    "#234e46",
    "#fff0c1",
    5.11,
    2.35,
    -0.65,
    3.5,
    0.63,
    -Math.PI / 2,
  );
  sign("B / COLD CASE", "#285a60", "#fff0c1", 0, 2.38, -5.02, 3.4, 0.52);
  for (const s of STANDS) {
    block(s.x, s.h / 2, s.z, s.w, s.h, s.d, "#577c70");
    block(s.x, s.h - 0.07, s.z, s.w + 0.02, 0.14, s.d + 0.02, "#efd7a4");
    block(s.x, 0.21, s.z, s.w + 0.01, 0.14, s.d + 0.01, "#ad5e43");
  }
  const labels = Object.fromEntries(
    Object.keys(GOODS).map((k) => [
      k,
      new T.MeshLambertMaterial({ map: wrapper(k) }),
    ]),
  );
  const products = new Map();
  for (const p of PROPS) {
    const group = new T.Group();
    scene.add(group);
    group.position.set(p.x, p.base, p.z);
    products.set(p.id, group);
    const { paper } = GOODS[p.kind];
    const lid = mat(paper),
      label = labels[p.kind];
    if (p.kind === "milk") {
      block(
        0,
        p.h * 0.43,
        0,
        p.w,
        p.h * 0.86,
        p.w,
        [label, label, lid, lid, label, label],
        group,
      );
      block(0, p.h * 0.92, 0, p.w * 0.82, p.h * 0.16, p.w * 0.65, paper, group);
    } else {
      const taper = p.kind === "noodles" ? 0.72 : 1;
      mesh(
        new T.CylinderGeometry(p.w / 2, (p.w * taper) / 2, p.h, 20),
        [label, lid, lid],
        0,
        p.h / 2,
        0,
        group,
      );
      mesh(
        new T.CylinderGeometry(p.w * 0.51, p.w * 0.51, 0.025, 20),
        lid,
        0,
        p.h,
        0,
        group,
      );
    }
  }
  // A single pair of ears rides the current package during a solo peek.
  const ears = new T.Group();
  const tuft = new T.ConeGeometry(0.12, 0.23, 5);
  for (const side of [-1, 1]) {
    const ear = mesh(tuft, mat("#342432"), side * 0.15, 0.09, 0, ears);
    ear.rotation.z = -side * 0.22;
    const inside = mesh(tuft, mat("#ff9678"), 0, -0.02, 0.053, ear);
    inside.scale.set(0.61, 0.72, 0.61);
  }
  const caster = new T.Raycaster();
  const size = () => {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const resize = new ResizeObserver(size);
  resize.observe(stage);
  size();
  let prior = null;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    draw(view, yaw, pitch, time) {
      camera.position.set(view.position.x, SHOP.eye, view.position.z);
      camera.rotation.set(pitch, yaw, 0, "YXZ");
      camera.updateMatrixWorld();
      if (prior && prior !== view.wobble) {
        const p = products.get(prior);
        p.rotation.z = 0;
        p.scale.setScalar(1);
      }
      ears.visible = view.id === "solo" && !!view.wobble;
      if (view.wobble) {
        const p = products.get(view.wobble);
        if (ears.visible) {
          if (ears.parent !== p) {
            p.add(ears);
            ears.position.y = PROPS.find((item) => item.id === view.wobble).h;
          }
          ears.rotation.y = Math.atan2(
            camera.position.x - p.position.x,
            camera.position.z - p.position.z,
          );
        }
        if (reduced) p.scale.setScalar(1.09);
        else p.rotation.z = Math.sin(time * 0.026) * 0.18;
      }
      prior = view.wobble;
      renderer.render(scene, camera);
    },
    direction(nx, ny) {
      caster.setFromCamera({ x: nx, y: ny }, camera);
      return caster.ray.direction.toArray();
    },
  };
}
