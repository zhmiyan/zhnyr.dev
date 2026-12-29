import * as T from "./vendor/three.module.js";
import { W, H, R, FLAVORS } from "./table.js";
// One optional, on-demand GPU layer. The playable 2D caps stay available on non-WebGL devices.
export function metalCaps(canvas, onLost) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.4));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(0, W, H, 0, 0.01, 20);
  camera.position.z = 8;
  const shape = new T.Shape();
  for (let i = 0; i <= 88; i++) {
    const a = (i / 88) * Math.PI * 2,
      r = R * (i % 4 < 2 ? 1 : 0.916);
    i
      ? shape.lineTo(r * Math.cos(a), r * Math.sin(a))
      : shape.moveTo(r * Math.cos(a), r * Math.sin(a));
  }
  const foil = new T.ExtrudeGeometry(shape, {
      depth: 0.038,
      bevelEnabled: true,
      bevelSegments: 1,
      steps: 1,
      bevelSize: 0.009,
      bevelThickness: 0.016,
    }),
    lid = new T.CircleGeometry(R * 0.855, 48);
  const silver = new T.MeshStandardMaterial({
    color: "#eadfb9",
    metalness: 0.36,
    roughness: 0.43,
  });
  scene.add(new T.AmbientLight("#fff9d9", 2.15));
  const light = new T.DirectionalLight("#fff8dd", 2.6);
  light.position.set(-2, 4, 7);
  scene.add(light);
  const caps = FLAVORS.map((f, i) => {
    const g = new T.Group();
    scene.add(g);
    const rim = new T.Mesh(foil, silver);
    g.add(rim);
    const c = document.createElement("canvas");
    c.width = c.height = 192;
    const ctx = c.getContext("2d");
    ctx.fillStyle = f.ink;
    ctx.fillRect(0, 0, 192, 192);
    ctx.strokeStyle = f.foil;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(96, 96, 90, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#f5dda0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(96, 96, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#fff2ce";
    ctx.font = "italic bold 99px Georgia";
    ctx.textAlign = "center";
    ctx.fillText(String(i + 1), 96, 131);
    const tx = new T.CanvasTexture(c);
    tx.colorSpace = T.SRGBColorSpace;
    const top = new T.Mesh(lid, new T.MeshBasicMaterial({ map: tx }));
    top.position.z = 0.057;
    g.add(top);
    return g;
  });
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      onLost();
    },
    { once: true },
  );
  return {
    size(w, h) {
      renderer.setSize(w, h, false);
    },
    draw(points, spin, cannonSeat = null) {
      caps.forEach((g, i) => {
        const slot = cannonSeat === null ? i : 0;
        g.visible = cannonSeat === null ? i < points.length : i === cannonSeat;
        if (g.visible) {
          g.position.set(points[slot][0], H - points[slot][1], 0);
          g.rotation.z = -(spin[slot] || 0);
        }
      });
      renderer.render(scene, camera);
    },
  };
}
