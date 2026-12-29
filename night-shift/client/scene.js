import * as T from "./vendor/three.module.js";
import { SHOP, GOODS } from "./shop.js";
import { pick } from "./space.js";
import { stockArt } from "./surfaces.js";
import { fitStore } from "./store.js";

import { lookout } from "./camera.js";
import { hunterRig } from "./hunter.js";

export async function shopScene(shop) {
  let stage;

  const art = await stockArt();
  const renderer = new T.WebGLRenderer({
    antialias: window.devicePixelRatio >= 0.8,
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
  let store = new T.Group();
  const rig = hunterRig(T);
  rig.root.visible = false;
  scene.add(store, rig.root);
  fitStore(store, art, shop);
  const labels = art.labels;
  const products = new Map();
  for (const p of shop.props) {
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
    if (!stage) return;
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
    priorEcho = null,
    viewAtFrame = null;
  function aim(nx, ny) {
    if (!viewAtFrame) return null;
    caster.setFromCamera({ x: nx, y: ny }, camera);
    const dir = caster.ray.direction.toArray();
    const id = pick(
      viewAtFrame.position,
      dir,
      ears.visible ? viewAtFrame.wobble : null,
      shop,
    );
    return id ? { dir, id } : null;
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Do the expensive shader and texture work before the solo clock starts.
  camera.position.set(SHOP.spawn.x, SHOP.eye, SHOP.spawn.z);
  await renderer.compileAsync(scene, camera);
  renderer.render(scene, camera);
  const resize = new ResizeObserver(size);
  // A single GPU context follows the player across camera and role changes.
  const canvas = renderer.domElement;
  function mount(parent, mode) {
    if (stage !== parent) {
      resize.disconnect();
      stage = parent;
      parent.prepend(canvas);
      resize.observe(parent);
      size();
    }
    if (canvas.dataset.camera !== mode) {
      canvas.dataset.camera = mode;
      for (const batch of store.children)
        if (batch.userData.highCover) batch.visible = mode !== "prop";
      rig.root.visible = mode === "prop";
      dirty = true;
    }
  }
  function select(next) {
    if (next === shop) return;
    // Floor and printed labels are per-layout. Stock textures are shared.
    const shared = new Set([
      art.snacks,
      art.drinks,
      art.night,
      ...art.posters,
      ...Object.values(art.labels),
      ...Object.values(art.flavors),
    ]);
    const materials = new Set(),
      geometries = new Set();
    for (const batch of store.children) {
      geometries.add(batch.geometry);
      materials.add(batch.material);
      batch.dispose();
    }
    for (const m of materials)
      if (!shared.has(m)) {
        m.map?.dispose();
        m.dispose();
      }
    for (const geometry of geometries) geometry.dispose();
    store.clear();
    shop = next;
    fitStore(store, art, shop);
    for (const p of shop.props)
      products.get(p.id).position.set(p.x, p.base + 0.026, p.z);
    canvas.dataset.camera = "";
    dirty = true;
  }
  function lens(fov) {
    if (camera.fov === fov) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  function tells(view, time, solo) {
    for (const id of [prior, priorEcho])
      if (id && id !== view.wobble && id !== view.echo) {
        const group = products.get(id);
        group.rotation.z = 0;
        group.scale.setScalar(1);
      }
    ears.visible = solo && !!view.wobble;
    if (ears.visible) {
      const product = products.get(view.wobble);
      if (ears.parent !== product) {
        product.add(ears);
        ears.position.y = shop.byId(view.wobble).h;
      }
      ears.rotation.y = Math.atan2(
        camera.position.x - product.position.x,
        camera.position.z - product.position.z,
      );
    }
    for (const id of [view.wobble, view.echo])
      if (id) {
        const product = products.get(id);
        if (reduced) product.scale.setScalar(1.09);
        else product.rotation.z = Math.sin(time * 0.026) * 0.18;
      }
    prior = view.wobble;
    priorEcho = view.echo;
  }
  // An impact and a line from the muzzle last just long enough to read a miss.
  const start = new T.Vector3(),
    end = new T.Vector3(),
    center = new T.Vector3();
  const trail = mesh(
    unit,
    new T.MeshBasicMaterial({ color: 0xff5729 }),
    0,
    0,
    0,
  );
  trail.visible = false;
  let pose = null,
    roundKey,
    tilt = 0,
    fireTime = -1000,
    darts,
    lastWatch = -1000,
    previousWatch,
    stride = 0;
  function watch(view, parent, time, pov) {
    const key = view.id + ":" + view.round;
    const h = view.position,
      p = shop.byId(view.disguise);
    if (key !== roundKey || stage !== parent) {
      pose = { ...h };
      tilt = view.pitch;
      stride = 0;
      darts = view.darts;
      fireTime = -1000;
      roundKey = key;
      dirty = true;
    }
    mount(parent, pov ? "eyes" : "prop");
    if (
      !dirty &&
      time - lastWatch < 32 &&
      view.darts === darts &&
      view.disguise === canvas.dataset.prop
    )
      return;
    // Do not resubmit the whole shop for a static feed or a clock tick.
    const signature = [
      h.x,
      h.z,
      h.yaw,
      view.pitch,
      view.zoom,
      view.disguise,
      view.darts,
      view.aim,
      view.wobble,
      view.echo,
      view.shot,
    ].join(":");
    if (
      !dirty &&
      previousWatch === signature &&
      !trail.visible &&
      (reduced || (pov && !view.wobble && !view.echo))
    )
      return;
    previousWatch = signature;
    const ms = Math.max(0, Math.min(160, time - lastWatch));
    lastWatch = time;
    const alpha = reduced || pov ? 1 : 1 - Math.exp(-ms / 56);
    const dx = h.x - pose.x,
      dz = h.z - pose.z;
    stride += (Math.min(1, Math.hypot(dx, dz) * 5) - stride) * alpha;
    pose.x += dx * alpha;
    pose.z += dz * alpha;
    const turn = h.yaw - pose.yaw;
    pose.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * alpha;
    tilt += (view.pitch - tilt) * alpha;
    if (view.darts < darts) fireTime = time;
    darts = view.darts;
    const recoil = Math.max(0, 1 - (time - fireTime) / 360);
    if (pov) {
      camera.position.set(h.x, SHOP.eye, h.z);
      camera.rotation.set(view.pitch, h.yaw, 0, "YXZ");
      lens(view.zoom ? 36 : 66);
    } else {
      const eye = lookout(p, pose);
      camera.position.set(eye.x, eye.y, eye.z);
      camera.rotation.set(eye.pitch, eye.yaw, 0, "YXZ");
      lens(eye.fov);
      rig.update(
        pose,
        tilt,
        reduced ? 0 : stride,
        reduced ? 0 : time,
        reduced ? 0 : recoil,
      );
    }
    canvas.dataset.prop = p.id;
    tells(view, time, false);
    const hit = shop.byId(view.shot);
    trail.visible = !!hit && !pov && recoil > 0;
    if (trail.visible) {
      start.set(pose.x, 1.23, pose.z);
      end.set(hit.x, hit.base + hit.h / 2, hit.z);
      trail.position.copy(center.lerpVectors(start, end, 0.5));
      trail.scale.set(0.034, 0.034, start.distanceTo(end));
      trail.lookAt(end);
    }
    marker.visible = true;
    marker.position.set(p.x, p.base + 0.035, p.z);
    marker.material.color.set(view.aim === p.id ? 0xff3516 : 0xabff55);
    viewAtFrame = null;
    dirty = false;
    renderer.render(scene, camera);
  }
  let lastTarget;
  return {
    select,
    watch,
    draw(view, yaw, pitch, time, zoom, focus, parent) {
      mount(parent, "hunt");
      trail.visible = false;
      marker.material.color.set(0xfff9a6);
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
        priorEcho !== view.echo ||
        (!!(view.wobble || view.echo) && !reduced) ||
        ears.visible !== (view.id === "solo" && !!view.wobble);
      lens(fov);
      camera.position.set(view.position.x, SHOP.eye, view.position.z);
      camera.rotation.set(pitch, yaw, 0, "YXZ");
      camera.updateMatrixWorld();
      tells(view, time, view.id === "solo");
      const target = aim(focus.x, focus.y);
      if (!changed && target?.id === lastTarget) return lastTarget;
      dirty = false;
      lastTarget = target?.id;
      marker.visible = !!target;
      if (target) {
        const p = shop.byId(target.id);
        marker.position.set(p.x, p.base + 0.025, p.z);
      }
      renderer.render(scene, camera);
      return target?.id;
    },
    aim,
  };
}
