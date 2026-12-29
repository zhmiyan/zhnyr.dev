import { partner, tracks, footprint } from "./paws.js";
import { radius as clubRadius } from "../game/club.js";
import { makeMachines } from "./machines.js";
import { makeGlass } from "./hourglass.js";
import { makeFestival } from "./lanterns.js";
import { makePost } from "./dispatch.js";
import { exposed } from "../game/duel.js";
import * as T from "three";
import { passengerPose } from "./passenger.js";
import { trustRadius } from "../game/rescue.js";
import { drawMoth } from "./moths.js";
import { station } from "./platform.js";
import {
  makePassenger,
  makeKeeper,
  makeMoth,
  makeTram,
  hoop,
  part,
  mat,
  palette as C,
} from "./models.js";
import { classes } from "../game/loadout.js";
import { limit, stationFor } from "../game/station.js";
export function makeStage(host) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    antialias: true,
    powerPreference: "low-power",
    alpha: false,
  });
  if (!context) return null;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-10, 10, 7, -7, 0.1, 125),
    renderer = new T.WebGLRenderer({
      canvas,
      context,
      antialias: true,
      powerPreference: "low-power",
      alpha: false,
    });
  host.replaceChildren(renderer.domElement);
  renderer.setClearColor(0x586c80);
  scene.fog = new T.FogExp2(0x657989, 0.033);
  scene.add(new T.HemisphereLight(0xffe4ba, 0x739ba3, 2.0));
  const sun = new T.DirectionalLight(0xffddaa, 2.15);
  sun.position.set(-7, 14, 9);
  scene.add(sun);
  let environment = null,
    place = null,
    levelId = null;
  const drawMachines = makeMachines(scene);
  const drawGlass = makeGlass(scene);
  const festival = makeFestival(scene);
  const post = makePost(scene);
  const companion = makePassenger(),
    circle = hoop(C.mint, 0.082, clubRadius);
  // All eight paw prints use one geometry, one draw call and one pooled material.
  const prints = tracks(),
    pads = new T.InstancedMesh(
      new T.CircleGeometry(1, 10),
      mat(C.gold, true),
      40,
    ),
    dot = new T.Object3D();
  dot.rotation.x = -Math.PI / 2;
  pads.frustumCulled = false;
  pads.visible = false;
  scene.add(pads, companion.g, circle);
  function trail(job) {
    pads.visible = !!job;
    if (job) pads.material = mat(job.color, true);
  }
  function stamp(x, z, r) {
    dot.position.set(x, 0.065, z);
    dot.scale.set(r, r, 1);
    dot.updateMatrix();
    pads.setMatrixAt(pads.count++, dot.matrix);
  }
  function drawFriend(s) {
    if (pads.visible) {
      pads.count = 0;
      for (const step of prints(s)) footprint(step, s.clock, reduced, stamp);
      pads.instanceMatrix.needsUpdate = true;
    }
    const visitor = partner(s);
    companion.g.visible = !!visitor;
    circle.visible = visitor?.mode === "leading";
    if (!visitor) return;
    companion.dress(visitor.pet);
    const riding = visitor.mode === "riding";
    companion.g.scale.setScalar(riding ? 0.6 : 1.08);
    if (riding)
      companion.g.position.set(
        tram.position.x - 1.58,
        1.43,
        tram.position.z + 1.09,
      );
    else {
      const { x, z } = visitor.point;
      circle.position.set(x, 0.083, z);
      companion.g.position.set(
        x,
        !reduced && visitor.mode === "following"
          ? 0.07 * Math.abs(Math.sin(s.clock * 6))
          : 0,
        z,
      );
    }
    companion.tail.rotation.z = reduced
      ? -0.4
      : -0.54 + 0.33 * Math.sin(4 * s.clock);
  }
  const cat = makeKeeper(),
    tram = makeTram();
  const passenger = makePassenger(),
    matinee = hoop(0xffb2d4, 0.064, trustRadius),
    spark = hoop(0xffc6e6, 0.125, 0.94);
  scene.add(cat.g, tram, passenger.g, matinee, spark);
  const peers = Array.from({ length: 3 }, () => {
    const k = makeKeeper(),
      ring = hoop(C.mint, 0.065, 0.64);
    scene.add(k.g, ring);
    return { k, ring };
  });
  const foot = part(scene, "drum", 0x354e50, 0, 0.027, 0, 0.88, 0.024, 0.59);
  const mark = hoop(C.mint, 0.095, 0.61);
  mark.position.y = 0.07;
  scene.add(mark);
  const slash = hoop(C.mint, 0.16, 1.7, 2.7);
  const orbit = hoop(C.mint, 0.12, 1);
  scene.add(slash, orbit);
  const wavePool = Array.from({ length: 8 }, () => {
    const o = hoop(C.gold, 0.047);
    scene.add(o);
    return o;
  });
  const mothPool = Array.from({ length: 9 }, () => {
    const m = makeMoth();
    scene.add(m.g);
    return m;
  });
  const tokens = Array.from({ length: 20 }, () =>
    part(scene, "gem", C.gold, 0, 0.33, 0, 0.28, 0.39, 0.28, true),
  );
  const sparks = Array.from({ length: 7 }, () => {
    const m = hoop(C.mint, 0.11);
    scene.add(m);
    return m;
  });
  let W = 1,
    H = 1,
    span = 20,
    offset = 0,
    tracked = 0,
    lastX = 0,
    lastZ = 0,
    steps = 0,
    slow = 0,
    density = Math.min(1.4, devicePixelRatio || 1);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function resize() {
    W = Math.max(1, host.clientWidth);
    H = Math.max(1, host.clientHeight);
    const aspect = W / H;
    span = aspect < 0.85 ? 14.4 : Math.max(21.1, aspect * 10.8);
    const hh = span / aspect / 2;
    camera.left = -span / 2;
    camera.right = span / 2;
    camera.top = hh;
    camera.bottom = -hh;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(density);
    renderer.setSize(W, H, false);
  }
  function project(x, z, y = 0) {
    const v = vec.set(x, y, z).project(camera);
    return { x: ((v.x + 1) * W) / 2, y: ((1 - v.y) * H) / 2 };
  }
  const vec = new T.Vector3();
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  function render(s, elapsed = 0) {
    if (levelId !== s.line) {
      if (environment) {
        scene.remove(environment);
        environment.traverse((o) => {
          if (o.isInstancedMesh) o.dispose();
          if (o.material?.map) {
            o.material.map.dispose();
            o.geometry.dispose();
            o.material.dispose();
          } else if (o.geometry?.type === "RingGeometry") o.geometry.dispose();
        });
      }
      const level = stationFor(s.line);
      environment = new T.Group();
      scene.add(environment);
      place = station(environment, level);
      renderer.setClearColor(level.sky);
      scene.fog.color.setHex(level.sky);
      levelId = s.line;
    }
    const p = s.p,
      t = s.clock;
    if (elapsed > 65 && elapsed < 450) slow++;
    else if (elapsed > 0) slow = Math.max(0, slow - 1);
    if (slow > 10 && density > 0.71) {
      density = Math.max(0.7, density - 0.22);
      slow = 0;
      resize();
    }
    tracked +=
      Math.min(1, elapsed * 0.009) * (limit(p.x * 0.69, -3.9, 3.9) - tracked);
    offset = W / H < 0.85 ? tracked : 0;
    const focus = W / H < 0.85 ? 0.35 : -0.35;
    camera.position.set(offset, 12.4, 15 + focus);
    camera.lookAt(offset, 0, focus);
    camera.updateMatrixWorld();
    const walk = Math.hypot(p.x - lastX, p.z - lastZ);
    lastX = p.x;
    lastZ = p.z;
    steps += Math.min(0.2, walk) * 3.4;
    cat.dress(classes[p.role]);
    cat.g.position.set(p.x, 0, p.z);
    cat.g.rotation.y = Math.atan2(p.fx, p.fz);
    cat.body.position.y =
      !reduced && walk > 0.001 ? Math.abs(Math.sin(steps)) * 0.07 : 0;
    cat.body.rotation.x = p.dash ? 0.31 : 0;
    cat.body.rotation.z = p.hp ? 0 : 1.4;
    cat.feet.forEach(
      (f, i) => (f.position.z = 0.05 + (i ? 1 : -1) * Math.sin(steps) * 0.12),
    );
    cat.arm.rotation.x = p.swing
      ? -Math.sin((p.swing / 0.34) * Math.PI) * 1.4
      : -0.12;
    cat.arm.rotation.z = p.swing
      ? -0.65 * Math.cos((p.swing / 0.34) * Math.PI)
      : 0;
    cat.note.visible = s.note;
    cat.note.rotation.y = reduced ? 0 : t * 3;
    cat.note.position.y = 1.18 + (reduced ? 0 : 0.1 * Math.sin(t * 5));
    for (const [i, { k, ring }] of peers.entries()) {
      const a = s.peers?.[i];
      k.g.visible = ring.visible = !!a;
      if (!a) continue;
      const b = a.p;
      k.dress(classes[b.role]);
      k.g.position.set(b.x, 0, b.z);
      k.g.rotation.y = Math.atan2(b.fx, b.fz);
      k.body.rotation.z = b.hp > 0 ? 0 : 1.4;
      k.arm.rotation.x = b.swing ? -1.1 : 0;
      k.note.visible = a.note;
      ring.position.set(b.x, 0.065, b.z);
      ring.material = mat(b.hp > 0 ? classes[b.role].color : C.coral, true);
    }
    foot.position.set(p.x, 0.03, p.z);
    mark.material = mat(
      p.riposte > 0 ? 0xff91c9 : p.guard > 0 ? C.cream : classes[p.role].color,
      true,
    );
    mark.position.set(p.x, 0.054, p.z);
    mark.scale.setScalar(
      p.riposte > 0 ? 1.65 : p.dash || p.guard || p.haste ? 1.3 : 1,
    );
    const arc = p.swing > 0.025 && p.swing < 0.252;
    orbit.visible = !!p.stats.orbit && arc;
    slash.visible = !p.stats.orbit && arc;
    if (orbit.visible) {
      orbit.position.set(p.x, 0.34, p.z);
      orbit.scale.setScalar(p.stats.reach);
    }
    slash.position.set(p.x, 0.43, p.z);
    slash.rotation.set(
      -Math.PI / 2,
      0,
      Math.atan2(-p.sz || 0, p.sx || 1) - 1.35,
    );
    slash.scale.setScalar(p.stats.reach / 2.1);
    for (const { clock, halo } of place.clocks) {
      clock.rotation.y = reduced ? 0 : t * 0.9;
      halo.scale.setScalar(reduced ? 1 : 0.95 + 0.09 * Math.sin(t * 3));
    }
    const fighting = exposed(s);
    place.lamps.forEach(({ lamp, circle }, i) => {
      const wanted =
        !fighting && !(s.duel && s.guardianDefeated) && i === s.lit && s.note;
      lamp.material = mat(
        i < s.lit ? C.mint : wanted ? C.gold : C.tile,
        i < s.lit || wanted,
      );
      lamp.rotation.y = reduced ? 0 : t * 0.8;
      circle.material = mat(
        i < s.lit ? C.mint : i === s.lit ? C.gold : C.tile,
        i <= s.lit,
      );
      circle.visible = i < s.lit || wanted;
      circle.scale.setScalar(
        !reduced && i === s.lit && s.note ? 1.18 + 0.11 * Math.sin(t * 5) : 1,
      );
    });
    for (const [i, o] of wavePool.entries()) {
      const r = s.rings[i];
      o.visible = !!r;
      if (r) {
        o.position.set(r.x ?? 0, 0.107, r.z ?? 0);
        o.scale.setScalar(r.r);
        o.material = mat(r.spent ? 0x93b9a1 : C.gold, true);
      }
    }
    for (const [i, m] of mothPool.entries())
      drawMoth(m, s.enemies[i], t, reduced);
    for (const [i, o] of sparks.entries()) {
      const e = s.effects[i];
      o.visible = !!e;
      if (e) {
        o.position.set(e.x, 0.3, e.z);
        o.material = mat(e.color ?? C.mint, true);
        o.scale.setScalar(
          (e.radius ?? 1.6) * (1 - (0.93 * e.life) / (e.duration ?? 0.33)),
        );
      }
    }
    for (const [i, o] of tokens.entries()) {
      const d = s.drops[i];
      o.visible = !!d;
      if (d) {
        o.position.set(
          d.x,
          0.37 + (reduced ? 0 : 0.07 * Math.sin(t * 4 + i)),
          d.z,
        );
        o.rotation.y = reduced ? 0 : t * 2;
        o.material = mat(d.kind === "repair" ? C.mint : C.gold, true);
      }
    }
    tram.visible =
      s.phase === "boarding" ||
      s.phase === "won" ||
      s.lit === stationFor(s.line).route.length;
    tram.position.set((1 - s.train) ** 2 * 20, 0.06, -6.37);
    festival(s, reduced);
    drawMachines(s, reduced);
    drawGlass(s, reduced);
    post.draw(s, reduced);
    drawFriend(s);
    const pose = passengerPose(s);
    passenger.g.visible = !!pose;
    matinee.visible = pose?.mode === "waiting";
    if (pose) {
      passenger.dress(pose.pet);
      const riding = pose.mode === "riding";
      if (matinee.visible) {
        matinee.position.set(pose.x, 0.079, pose.z);
        matinee.material = mat(s.note ? 0xffb4d5 : 0xd69cbc, true);
      }
      passenger.g.scale.setScalar(riding ? 0.6 : 1);
      if (riding)
        passenger.g.position.set(
          tram.position.x + 1.58,
          1.43,
          tram.position.z + 1.09,
        );
      else
        passenger.g.position.set(
          pose.x,
          !reduced && pose.mode === "following"
            ? 0.08 * Math.abs(Math.sin(t * 6))
            : 0,
          pose.z,
        );
      passenger.tail.rotation.z = reduced
        ? -0.4
        : -0.45 + 0.36 * Math.sin(4 * t);
    }
    spark.visible = !!(p.stats.comet && p.dash && s.phase === "play");
    if (spark.visible) spark.position.set(p.x, 0.25, p.z);
    renderer.render(scene, camera);
  }
  return { render, project, mode: "3D", paint: tram.paint, trail };
}
