import * as T from "./vendor/three.module.js";
import { quality } from "./quality.js";
import {
  district as d,
  clear,
  swim,
  lineOpen,
  dist,
  REACH,
} from "./shared/world.js";
import { diver, piece } from "./models.js";
import { buildDistrict } from "./scenery.js";
export function ocean(stage, { input, move, failure }) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  if (!gl)
    throw Error(
      "WebGL 2 is required for the 3D dive. Enable graphics acceleration or try another browser.",
    );
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
  });
  const budget = quality(
    Math.min(
      devicePixelRatio || 1,
      matchMedia("(pointer:coarse)").matches ? 1.2 : 1.5,
    ),
  );
  renderer.setPixelRatio(budget.scale);
  renderer.outputColorSpace = T.SRGBColorSpace;
  stage.prepend(canvas);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(62, 1, 0.08, 110);
  scene.background = new T.Color();
  scene.fog = new T.FogExp2("#71b3af", 0.035);
  scene.add(new T.HemisphereLight("#fff0cc", "#548783", 1.7));
  const sun = new T.DirectionalLight("#ffdfab", 2);
  sun.position.set(-9, 14, 6);
  scene.add(sun);
  const lamp = new T.PointLight("#ffe2a0", 20, 7, 1.2);
  scene.add(lamp);
  const beamLamp = new T.SpotLight("#ffdda0", 29, 10, 0.55, 0.52, 1);
  scene.add(beamLamp, beamLamp.target);
  const marker = document.getElementById("relic-tag"),
    projected = new T.Vector3();
  const set = buildDistrict(scene, d),
    models = new Map(),
    local = new T.Vector3(...d.dock),
    target = new T.Vector3(),
    correction = new T.Vector3(),
    tmp = new T.Vector3(),
    eye = new T.Vector3(),
    camPos = new T.Vector3(),
    lookAt = new T.Vector3();
  let s = null,
    pred = [...d.dock],
    myWarp = -1,
    raf = 0,
    last = 0,
    seq = 0,
    lastSend = -1e6,
    lastSig = "",
    cameraReset = true,
    time = 0;
  const sky = new T.Color("#edcea0"),
    surface = new T.Color("#489ba1"),
    deep = new T.Color("#143b55");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function resize() {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();
  function ingest(next) {
    const old = s;
    s = next;
    if (old?.id !== s?.id || old?.phase !== s?.phase) {
      cameraReset = true;
      input.reset();
      seq = 0;
      lastSig = "";
      myWarp = -1;
    }
    const ids = new Set((s?.crew || []).map((p) => p.slot));
    for (const [key, model] of models)
      if (!ids.has(key)) {
        scene.remove(model.group);
        models.delete(key);
      }
    if (s?.phase !== "dive") {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      marker.hidden = true;
      return;
    }
    start();
    for (const actor of s.crew) {
      let m = models.get(actor.slot);
      if (!m) {
        m = diver(actor.slot);
        m.cargo = piece(
          m.group,
          "gem",
          "#ffe1a3",
          [-0.32, 0.03, 0.32],
          [0.14, 0.18, 0.14],
          [0, 0, 0],
          true,
        );
        models.set(actor.slot, m);
        scene.add(m.group);
        m.group.position.fromArray(actor.pos);
      }
      m.group.visible = true;
      m.cargo.visible = actor.slot === s.carrier;
      if (actor.slot === s.you) {
        if (
          myWarp !== actor.warp ||
          Math.hypot(...actor.pos.map((n, i) => n - pred[i])) > 2.7
        ) {
          pred = [...actor.pos];
          correction.set(0, 0, 0);
          myWarp = actor.warp;
          cameraReset = true;
        } else {
          correction.set(
            actor.pos[0] - pred[0],
            actor.pos[1] - pred[1],
            actor.pos[2] - pred[2],
          );
        }
      }
    }
  }
  function frame(now) {
    raf = 0;
    if (document.hidden || s?.phase !== "dive") return;
    if (now - last < frameBudget - 1) {
      raf = requestAnimationFrame(frame);
      return;
    }
    if (budget.observe(now - last)) {
      renderer.setPixelRatio(budget.scale);
      resize();
    }
    const dt = Math.min(0.065, Math.max(0, (now - last) / 1000));
    last = now;
    time += dt;
    const diving = s?.phase === "dive";
    if (diving) {
      const u = input.read(dt);
      const sig = [u.f, u.s, u.v, u.yaw]
        .map((v) => Math.round(v * 1000))
        .join(":");
      if (now - lastSend > 69 && (sig !== lastSig || u.f || u.s || u.v)) {
        move({ type: "move", seq: ++seq, f: u.f, s: u.s, v: u.v, yaw: u.yaw });
        lastSend = now;
        lastSig = sig;
      }
      // Predict immediate input; absorb small authoritative corrections smoothly rather than snapping the camera.
      pred = swim(d, pred, u, dt);
      const blend = 1 - Math.exp(-dt * 4.5);
      const n = pred.map((a, i) => a + correction.getComponent(i) * blend);
      if (clear(d, n)) pred = n;
      correction.multiplyScalar(1 - blend);
      local.fromArray(pred);
      const dir = tmp.set(
        -Math.sin(u.yaw) * Math.cos(u.pitch),
        Math.sin(u.pitch),
        -Math.cos(u.yaw) * Math.cos(u.pitch),
      );
      target.copy(local).addScaledVector(dir, 2.3);
      target.y += 0.26;
      eye.copy(local);
      eye.y += 0.4;
      camPos.copy(eye).addScaledVector(dir, -3.8);
      camPos.y += 0.68;
      // Shorten the camera boom against authored solids (a camera must not peek through the keel).
      for (let j = 1; j <= 10; j++) {
        const v = lookAt.copy(eye).lerp(camPos, j / 10);
        if (!clear(d, v.toArray(), 0.15)) {
          camPos.copy(
            lookAt.copy(eye).lerp(camPos, Math.max(0.12, (j - 1) / 10)),
          );
          break;
        }
      }
      if (cameraReset) {
        camera.position.copy(camPos);
        cameraReset = false;
      } else camera.position.lerp(camPos, 1 - Math.exp(-dt * 15));
      camera.lookAt(target);
      for (const actor of s.crew) {
        const m = models.get(actor.slot);
        if (!m) continue;
        const mine = actor.slot === s.you;
        if (mine) m.group.position.copy(local);
        else
          m.group.position.lerp(
            tmp.fromArray(actor.pos),
            1 - Math.exp(-dt * 12),
          );
        m.group.rotation.y = mine ? u.yaw : actor.yaw;
        m.group.rotation.x = mine ? -u.v * 0.18 : 0;
        const motion = !reduced && (mine ? u.f || u.s || u.v : true);
        m.fins.forEach(
          (fin, i) =>
            (fin.rotation.x =
              -0.25 + (motion ? Math.sin(time * 7 + i * Math.PI) * 0.34 : 0)),
        );
      }
      lamp.position.copy(local);
      lamp.position.y += 0.36;
      beamLamp.position.copy(local);
      beamLamp.position.y += 0.25;
      beamLamp.target.position.copy(target);
      const lens = d.lenses[Math.min(s.beam, d.lenses.length) - 1];
      lamp.distance = lens.reach;
      beamLamp.distance = lens.reach * 1.4;
      beamLamp.intensity = 23 + s.beam * 8;
    } else {
      const a = reduced ? 0.67 : 0.67 + Math.sin(time * 0.1) * 0.14;
      camera.position.set(Math.sin(a) * 17, 7.2, Math.cos(a) * 17 + 4);
      camera.lookAt(0, 0.35, 1);
      local.set(...d.dock);
    }
    const depth = Math.max(0, -local.y);
    if (!diving || camera.position.y > 0.15) {
      scene.background.copy(sky);
      scene.fog.color.copy(sky);
      scene.fog.density = 0.026;
    } else {
      scene.background.copy(surface).lerp(deep, Math.min(1, depth / 17));
      scene.fog.color.copy(scene.background);
      scene.fog.density =
        0.065 + Math.min(0.05, depth * 0.003) - 0.008 * ((s?.beam || 1) - 1);
    }
    set.tick(time, s, local);
    renderer.render(scene, camera);
    const q =
      diving && s.carrier === null
        ? d.requests.find((q) => q.id === s.quest)
        : null;
    let visible = false;
    if (
      q &&
      s.beam >= q.lens &&
      dist(pred, q.at) <= d.lenses[s.beam - 1].reach &&
      lineOpen(d, pred, q.at)
    ) {
      projected.fromArray(q.at);
      projected.y += 0.85;
      projected.project(camera);
      visible =
        projected.z > 0 &&
        projected.z < 1 &&
        Math.abs(projected.x) < 0.76 &&
        Math.abs(projected.y) < 0.76;
      if (visible) {
        marker.style.left = `${(projected.x + 1) * 50}%`;
        marker.style.top = `${(1 - projected.y) * 50}%`;
        const caption = `✧ ${q.item}${dist(pred, q.at) <= REACH ? " · recover" : ""}`;
        if (marker.textContent !== caption) marker.textContent = caption;
      }
    }
    marker.hidden = !visible;
    raf = requestAnimationFrame(frame);
  }
  const frameBudget = 1000 / (matchMedia("(pointer:coarse)").matches ? 30 : 48);
  function start() {
    if (!raf && !document.hidden && s?.phase === "dive") {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  document.addEventListener("visibilitychange", start);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    raf = 0;
    failure(
      "3D graphics paused. Leave the voyage and refresh to reconnect. Your banked journal is safe.",
    );
  });
  start();
  return { ingest };
}
