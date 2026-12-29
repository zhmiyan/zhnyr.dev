import * as T from "./vendor/three.module.js";
import { deck, cameraTip } from "./shared/navigation.js";
import { quality } from "./quality.js";
import { district as d, clear, swim, lineOpen, dist } from "./shared/world.js";
import { diver, piece } from "./models.js";
import { kites } from "./kites.js";
import { skiff } from "./skiff.js";
import { viewGarden } from "./shared/bloom.js";
import { foxFrame } from "./shared/foxfire.js";
import { foxShrines } from "./shrine.js";
import { skyloom } from "./skyloom.js";
import { gardens as coralGardens } from "./gardens.js";
import { harbor } from "./harbor.js";
import { flashfin } from "./flashfin.js";
import { nightReef } from "./nightreef.js";
import { subjects, illuminated, precisionStroke } from "./shared/afterglow.js";
import { reef } from "./reef.js";
import { sanctuary } from "./sanctuary.js";
import { buildDistrict } from "./scenery.js";
export function ocean(stage, { input, move, failure, guide, finder, skiffUI }) {
  let skyPaint;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const smooth =
    !matchMedia("(pointer:coarse)").matches &&
    navigator.hardwareConcurrency > 4;
  const gl = canvas.getContext("webgl2", {
    antialias: smooth,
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
    antialias: smooth,
  });
  const budget = quality(
    Math.min(
      devicePixelRatio || 1,
      navigator.hardwareConcurrency <= 4 ? 0.85 : 1.5,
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
  scene.add(new T.HemisphereLight("#e3fdff", "#436794", 1.9));
  const sun = new T.DirectionalLight("#ffdfab", 2);
  sun.position.set(-9, 14, 6);
  scene.add(sun);
  const lamp = new T.PointLight("#ffc47c", 4.8, 7, 1.2);
  scene.add(lamp);
  const beamLamp = new T.SpotLight("#ffdda0", 29, 10, 0.55, 0.52, 1);
  scene.add(beamLamp, beamLamp.target);
  const marker = document.getElementById("relic-tag"),
    projected = new T.Vector3();
  const set = buildDistrict(scene, d),
    living = reef(scene, d),
    music = sanctuary(scene, d),
    animals = flashfin(scene, subjects),
    gardens = nightReef(scene, subjects),
    corals = coralGardens(scene, d, guide.bloom),
    shrines = foxShrines(scene, guide.fox),
    stars = skyloom(scene, guide.twins),
    home = harbor(scene, d),
    rays = kites(scene, d, guide.nets),
    desk = document.getElementById("net-desk"),
    arrival = document.getElementById("arrival"),
    models = new Map(),
    local = new T.Vector3(...d.dock),
    target = new T.Vector3(),
    correction = new T.Vector3(),
    tmp = new T.Vector3(),
    blockers = [...d.solids, ...deck],
    camPos = new T.Vector3(),
    right = new T.Vector3();
  let s = null,
    pred = [...d.dock],
    myWarp = -1,
    raf = 0,
    last = 0,
    seq = 0,
    sender = 0,
    lost = false,
    lastSig = "",
    cameraReset = true,
    time = 0;
  const sky = new T.Color("#edcea0"),
    surface = new T.Color("#107d91"),
    deep = new T.Color("#062043");
  const twilight = new T.Color("#144360"),
    abyss = new T.Color("#081739");
  let lensOut = false;
  let seenBloom = 0,
    revealUntil = 0,
    turn = 0,
    reveal = null;
  const sideEye = new T.Vector3(),
    sideAim = new T.Vector3();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const score = document.getElementById("chorus");
  const chart = document.getElementById("chart");
  const journal = document.getElementById("logbook");
  const help = document.getElementById("guidebook");
  let needsPaint = true;
  const cinemaTarget = new T.Vector3(0.75, -3.25, -25.35);
  let framing = "";
  // Keep the singer in the uncovered part of the viewport on either orientation.
  function concertCamera(playing) {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    const aside = playing && h <= 540 && w >= 700;
    const layout = aside ? "side" : playing ? "above" : "family";
    if (framing !== layout) {
      const shift =
        playing && !aside
          ? Math.min(0.33, score.offsetHeight / (2 * h) + 0.025)
          : 0;
      camera.setViewOffset(w, h, aside ? w * 0.235 : 0, h * shift, w, h);
      framing = layout;
    }
    camera.position.copy(cinemaTarget);
    camera.position.z += Math.max(
      playing ? 9.9 : 7.5,
      (aside ? 15.3 : 8.75) / camera.aspect,
    );
    camera.position.y += 0.62;
    camera.lookAt(cinemaTarget);
  }
  function resize() {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    needsPaint = true;
    framing = "";
    camera.clearViewOffset();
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
      seenBloom = guide.bloom.serial;
      revealUntil = turn = 0;
      reveal = null;
      seq = 0;
      lastSig = "";
      myWarp = -1;
    }
    const ids = new Set((s?.crew || []).map((p) => p.slot));
    for (const [key, model] of models)
      if (!ids.has(key)) {
        scene.remove(model.group);
        // Each suit owns its instance buffers, but shares geometry and
        // materials with the reef and the remaining crew.
        model.group.traverse((part) => {
          if (part.isInstancedMesh) part.dispose();
        });
        models.delete(key);
      }
    if (s?.phase !== "dive") {
      stop();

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
          if (myWarp >= 0 && myWarp !== actor.warp) input.reset();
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
  function stroke(dt, from) {
    const u = input.read(dt, from);
    return finder.active && guide.photo && !s.quest
      ? precisionStroke(d, guide.photo, from, u)
      : u;
  }
  function frame(now) {
    raf = 0;
    if (lost || document.hidden || s?.phase !== "dive") return;
    // Keep air, chart positions and the stroke sender live. Reuse the last
    // 3D frame behind paper dialogs until resize or return to the water.
    if (
      !needsPaint &&
      (chart.open || journal.open || finder.showing || desk.open || help.open)
    ) {
      last = now;
      cameraReset = true;
      raf = requestAnimationFrame(frame);
      return;
    }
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
    if (guide.sky.openNow) {
      skyPaint ??= skiff();
      skiffUI.frame(now);
      skyPaint(
        renderer,
        camera.aspect,
        guide.sky,
        reduced,
        stage.clientHeight <= 490,
      );
      cameraReset = true;
      marker.hidden = true;
      needsPaint = false;
      raf = requestAnimationFrame(frame);
      return;
    }
    if (arrival.open) {
      // Same WebGL context and boat. Only one scene renders at a time.
      home.arrival(renderer, camera.aspect, now / 1000, reduced);
      cameraReset = true;
      marker.hidden = true;
      needsPaint = false;
      raf = requestAnimationFrame(frame);
      return;
    }
    const diving = s?.phase === "dive";
    const concert = score.open || stage.hasAttribute("data-reunion");
    const night = finder.active && !concert;
    // Keep the short edge of a portrait phone as usable as a landscape lens.
    const zoom = night ? Math.min(1, camera.aspect) * finder.zoom : 1;
    if (zoom !== camera.zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    if (lensOut !== night) {
      cameraReset = true;
      lensOut = night;
    }
    if (!concert && framing) {
      camera.clearViewOffset();
      framing = "";
      cameraReset = true;
    }
    if (diving) {
      const u = stroke(dt, pred);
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
      right.set(Math.cos(u.yaw), 0, -Math.sin(u.yaw));
      if (guide.bloom.serial !== seenBloom) {
        seenBloom = guide.bloom.serial;
        revealUntil = reduced ? 0 : now + 4400;
        turn = 0;
        reveal = null;
      }
      if (night || concert || s.quest || !guide.bloom.latest) {
        revealUntil = turn = 0;
        reveal = null;
      }
      if (night) {
        camera.position.copy(local);
        target.copy(local).addScaledVector(dir, 4);
        camera.lookAt(target);
      } else {
        // Frame the find beside the shoulder instead of hiding it in the helmet.
        const relic =
          s.carrier === null && d.requests.find((q) => q.id === s.quest);
        const subject =
          relic ||
          (!s.quest &&
            (guide.ferry.current ||
              (guide.bloom.pin &&
                (guide.bloom.cargo || guide.bloom.pin.source)) ||
              guide.nets.pin ||
              guide.lead ||
              guide.song.pin));
        const marvel =
          !s.quest && guide.song.pin && guide.song.pin !== guide.song.well
            ? Math.max(0, 1 - dist(pred, guide.song.pin.at) / 6)
            : 0;
        const besideGarden =
          !s.quest &&
          (guide.fox.pinned ||
            guide.twins.pinned ||
            guide.bloom.pin ||
            (guide.bloom.latest && dist(pred, guide.bloom.latest.at) < 4));
        const escort =
          guide.fox.pinned && !s.quest
            ? foxFrame(
                camera.aspect,
                guide.fox.leader != null,
                guide.fox.done,
                dist(pred, guide.fox.current.at),
              )
            : null;
        const shoulder = escort
          ? escort.shoulder
          : besideGarden
            ? Math.min(camera.aspect * 1.79, 1.67)
            : guide.ferry.current || (!s.quest && guide.nets.pin)
              ? Math.min(camera.aspect * 1.55, 1.32)
              : subject
                ? Math.min(camera.aspect * 0.93, 1) *
                  (1.06 - Math.min(1, dist(pred, subject.at) / 8) * 0.6)
                : 0.34;
        target
          .copy(local)
          .addScaledVector(dir, 2.3)
          .addScaledVector(right, shoulder);
        target.y += 0.32 + marvel * 0.22;
        camPos
          .copy(local)
          .addScaledVector(
            dir,
            escort
              ? -escort.back
              : -3.95 - 0.42 * marvel - (besideGarden ? 0.56 : 0),
          )
          .addScaledVector(
            right,
            shoulder + Math.min(1.35, camera.aspect) * marvel,
          );
        camPos.y += 1.12;
        // Let the diver stop for the growth reveal. A new stroke, intentional
        // look or camera change immediately hands control back to the player.
        if (now < revealUntil && guide.bloom.latest) {
          const moving = Math.hypot(u.f, u.s, u.v) > 0.025;
          if (
            reveal &&
            (moving ||
              Math.abs(u.yaw - reveal.yaw) > 0.025 ||
              Math.abs(u.pitch - reveal.pitch) > 0.025)
          )
            revealUntil = 0;
          else if (!moving && !reveal) {
            const view = viewGarden(
              pred,
              dir.toArray(),
              right.toArray(),
              guide.bloom.latest.at,
              camera.aspect,
            );
            if (view) {
              reveal = { yaw: u.yaw, pitch: u.pitch };
              sideEye.fromArray(view.eye);
              sideAim.fromArray(view.aim);
            }
          }
        }
        if (reveal) {
          const level = now < revealUntil ? 1 : 0;
          turn += (level - turn) * (1 - Math.exp(-dt * (level ? 6 : 19)));
          camPos.lerp(sideEye, turn);
          target.lerp(sideAim, turn);
          if (!level && turn < 0.002) reveal = null;
        }
        if (local.y > -2.4 && camPos.y > -0.45 && u.pitch > -0.48) {
          // Follow just below the surface instead of seesawing across the waterline.
          camPos.y = Math.min(camPos.y, -0.18);
        }
        if (!cameraReset) camPos.lerp(camera.position, Math.exp(-dt * 16));
        cameraReset = false;
        camera.position.fromArray(cameraTip(blockers, pred, camPos.toArray()));
        if (concert) concertCamera(score.open);
        else camera.lookAt(target);
      }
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
        // Co-located crew spawn on the same server mooring. Never draw two
        // helmets in the same pixels or put the camera inside another suit.
        m.group.visible =
          !concert &&
          m.group.position.distanceTo(camera.position) > 1.12 &&
          (mine || m.group.position.distanceTo(local) > 0.66);
        const f = mine ? u.f : 0;
        // The suit faces -Z. Pitch the head, not the fins, into the stroke.
        const lean = mine ? -0.84 * f + 0.28 * u.v : 0;
        m.group.rotation.set(
          lean,
          mine ? u.yaw : actor.yaw,
          mine ? -u.s * 0.14 : 0,
          "YXZ",
        );
        m.ribbon.rotation.x = 0.22 + (reduced ? 0 : Math.sin(time * 4) * 0.13);
        const motion = !reduced && (mine ? u.f || u.s || u.v : true);
        m.fins.forEach(
          (fin, i) =>
            (fin.rotation.x =
              -0.15 -
              Math.max(0, f) * 0.26 +
              (motion ? Math.sin(time * 7 + i * Math.PI) * 0.34 : 0)),
        );
      }
      // Only the local skiff pilot earns this tint. Do not mutate a shared
      // crew material or alter reach, costs, or the brightest lender.
      const glow = guide.sky.tint;
      lamp.color.set(glow || "#ffc47c");
      beamLamp.color.set(glow || "#ffdda0");
      models.get(s.you)?.paint(glow);
      lamp.position.copy(local);
      lamp.position.addScaledVector(right, 0.52);
      lamp.position.y -= 0.35;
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
      scene.background
        .copy(night ? twilight : surface)
        .lerp(night ? abyss : deep, Math.min(1, depth / 17));
      scene.fog.color.copy(scene.background);
      scene.fog.density =
        0.063 + Math.min(0.032, depth * 0.002) - 0.008 * ((s?.beam || 1) - 1);
    }
    sun.intensity = night ? 1.2 : 2;
    if (night) scene.fog.density += 0.017;
    const litId = illuminated(d, s, guide.film.rareUnlocked);
    animals(
      reduced ? 0 : time,
      camera,
      litId,
      guide.film.rareUnlocked,
      reduced,
    );
    gardens(
      reduced ? 0 : time,
      camera,
      local,
      night,
      guide.film.wake && !night && !concert,
      reduced,
    );
    set.tick(reduced ? 0 : time, s, local, right, camera, !!guide.run, night);
    living.tick(reduced ? 0 : time, s, local, camera, guide, reduced);
    music(reduced ? 0 : time, local, right, camera, guide.song, dt, concert);
    home.tick(s, guide, local, camera, reduced ? 0 : time, night || concert);
    rays(reduced ? 0 : time, s, local, right, camera, night || concert, dt);
    corals(
      reduced ? 0 : time,
      s,
      local,
      camera,
      right,
      dt,
      night || concert,
      reduced,
    );
    shrines(
      s,
      local,
      right,
      camera,
      reduced ? 0 : time,
      night || concert,
      reduced,
      dt,
    );
    stars(
      s,
      local,
      right,
      camera,
      reduced ? 0 : time,
      night || concert || (guide.fox.pinned && !s.quest),
      reduced,
      dt,
    );
    renderer.render(scene, camera);
    if (night) finder.frame(canvas, camera, projected, litId);
    needsPaint = false;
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
      projected.copy(set.items.get(q.id).position);
      projected.y += 0.88;
      projected.project(camera);
      visible =
        projected.z > 0 &&
        projected.z < 1 &&
        Math.abs(projected.x) < 0.76 &&
        Math.abs(projected.y) < 0.76;
      if (visible) {
        marker.style.left = `${(projected.x + 1) * 50}%`;
        marker.style.top = `${(1 - projected.y) * 50}%`;
        const caption = `✧ ${q.item}`;
        if (marker.textContent !== caption) marker.textContent = caption;
      }
    }
    const halo = guide.ferry.current;
    if (
      halo &&
      guide.ferry.inRange(s.crew.find((m) => m.slot === s.you).pos) &&
      !concert &&
      !night
    ) {
      projected.fromArray(halo.at);
      projected.y += guide.ferry.until ? 1.84 : 1.08;
      projected.project(camera);
      if (
        projected.z > 0 &&
        projected.z < 1 &&
        Math.abs(projected.x) < 0.68 &&
        Math.abs(projected.y) < 0.65
      ) {
        visible = true;
        marker.style.left = `${(projected.x + 1) * 50}%`;
        marker.style.top = `${(1 - projected.y) * 50}%`;
        const line = guide.ferry.until
          ? "Swim through"
          : matchMedia("(pointer:coarse)").matches
            ? "Tap Light"
            : "F · Light the halo";
        if (marker.textContent !== line) marker.textContent = line;
      }
    }
    marker.hidden = !visible;
    raf = requestAnimationFrame(frame);
  }
  const frameBudget = 1000 / (matchMedia("(pointer:coarse)").matches ? 30 : 60);
  // A slow GPU must not stretch a key-up or starve a held stroke. The server
  // receives <= 20 updates/s even when display frames are dropped.
  function sendStroke() {
    const {
      f,
      s: side,
      v,
      yaw,
    } = stroke(0, s.crew.find((m) => m.slot === s.you).pos);
    const sig = [f, side, v, yaw].map((x) => Math.round(x * 1000)).join(":");
    if (sig === lastSig && !f && !side && !v) return;
    move({ type: "move", seq: ++seq, f, s: side, v, yaw });
    lastSig = sig;
  }
  function stop() {
    clearInterval(sender);
    sender = 0;
    cancelAnimationFrame(raf);
    raf = 0;
  }
  function start() {
    if (!raf && !lost && !document.hidden && s?.phase === "dive") {
      last = performance.now();
      needsPaint = true;
      if (!sender) sender = setInterval(sendStroke, 50);
      raf = requestAnimationFrame(frame);
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      finder.cancel();
      if (sender) sendStroke();
      stop();
    } else start();
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    lost = true;
    finder.cancel();
    stop();
    skiffUI.pause();
    failure(
      "Restoring graphics… Your dive is still live. Refresh if the picture doesn’t return.",
    );
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    cameraReset = true;
    resize();
    failure("");
    start();
  });
  start();
  return { ingest };
}
