import * as T from "./vendor/three.module.js";
import { SHOP, GOODS, PROPS, byId } from "./shop.js";
import { pick } from "./space.js";
import { stockArt } from "./surfaces.js";
import { fitStore } from "./store.js";

export async function shopScene(stage) {
  const art = await stockArt();
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.background = new T.Color("#273d3d");
  scene.fog = new T.Fog("#678694", 8, 32);
  const camera = new T.PerspectiveCamera(66, 1, 0.06, 35);
  camera.rotation.order = "YXZ";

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
  scene.add(new T.HemisphereLight("#fffbf2", "#dce3ff", 2.05));
  const warm = new T.DirectionalLight("#ffe6ba", 1.55);
  warm.position.set(-2, 6, 4);
  const cool = new T.DirectionalLight("#86e1ff", 1.05);
  cool.position.set(3, 3, -5);
  scene.add(warm, cool);
  fitStore(scene, art);
  const labels = art.labels;
  const products = new Map();
  for (const p of PROPS) {
    const group = new T.Group();
    scene.add(group);
    group.position.set(p.x, p.base + 0.026, p.z);
    products.set(p.id, group);
    const { paper } = GOODS[p.kind];
    const lid = mat(p.kind === "soda" ? "#d9dcdf" : paper),
      label = (p.flavor ? art.flavors : labels)[p.kind];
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
      // Folded carton roof and seam.
      for (const side of [1, -1]) {
        const flap = block(
          0,
          p.h * 0.924,
          side * p.w * 0.25,
          p.w,
          0.026,
          p.w * 0.64,
          "#f5f4da",
          group,
        );
        flap.rotation.x = side * 0.49;
      }
      block(0, p.h, 0, p.w, 0.045, 0.033, "#4273ac", group);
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
  let dirty = true;
  const size = () => {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    dirty = true;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const marker = mesh(
    new T.RingGeometry(0.36, 0.395, 36),
    new T.MeshBasicMaterial({ color: 0xfff9a6 }),
    0,
    0,
    0,
  );
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  let prior = null,
    viewAtFrame = null;
  function aim(nx, ny) {
    if (!viewAtFrame) return null;
    caster.setFromCamera({ x: nx, y: ny }, camera);
    const dir = caster.ray.direction.toArray();
    const id = pick(
      viewAtFrame.position,
      dir,
      ears.visible ? viewAtFrame.wobble : null,
    );
    return id ? { dir, id } : null;
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Do the expensive shader and texture work before the solo clock starts.
  camera.position.set(SHOP.spawn.x, SHOP.eye, SHOP.spawn.z);
  await renderer.compileAsync(scene, camera);
  renderer.render(scene, camera);
  stage.prepend(renderer.domElement);
  const resize = new ResizeObserver(size);
  resize.observe(stage);
  size();
  let lastTarget;
  return {
    draw(view, yaw, pitch, time, zoom, focus) {
      viewAtFrame = view;
      const fov = zoom ? 36 : 66;
      // The DOM clock keeps ticking even when no new world pixels are needed.
      const changed =
        dirty ||
        fov !== camera.fov ||
        camera.position.x !== view.position.x ||
        camera.position.z !== view.position.z ||
        camera.rotation.y !== yaw ||
        camera.rotation.x !== pitch ||
        prior !== view.wobble ||
        (!!view.wobble && !reduced) ||
        ears.visible !== (view.id === "solo" && !!view.wobble);
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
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
            ears.position.y = byId(view.wobble).h;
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
      const target = aim(focus.x, focus.y);
      if (!changed && target?.id === lastTarget) return lastTarget;
      dirty = false;
      lastTarget = target?.id;
      marker.visible = !!target;
      if (target) {
        const p = byId(target.id);
        marker.position.set(p.x, p.base + 0.025, p.z);
      }
      renderer.render(scene, camera);
      return target?.id;
    },
    aim,
  };
}
