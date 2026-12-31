import * as T from '../vendor/three.module.js';
import { distance } from '../core/harvest.js';
import { current, wreath } from '../core/threads.js';
import { fittingMirror } from './mirror.js';
import { streamCache } from './stream.js';
import { makeWorld, key, height, mill } from '../world/terrain.js';
import { landscape, berries, windmill, backdrop } from './scenery.js';
import { inside, room } from '../world/cottage.js';
import { fixtures } from '../world/street.js';
import { streetView } from './worksite.js';
import { waylights } from './waylights.js';
import { mineView } from './mine.js';
import { honeyfield } from './honeyfield.js';
import { stillwater } from './pond.js';
import { hamlet } from './hamlet.js';
import { timeOfDay, roomAt } from '../world/village.js';
import { traveler } from './traveler.js';
import { dispose } from './shapes.js';

export function createView(host, book) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    antialias: devicePixelRatio >= 0.8,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context });
  host.append(renderer.domElement);
  const mirror = fittingMirror(book, renderer);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(60, 1, 0.055, 420);
  const farm = honeyfield(book, scene),
    mine = mineView(book, scene);
  const pond = stillwater(scene),
    trail = waylights(scene);
  const street = streetView(book, scene, renderer);
  const world = makeWorld(book),
    live = new Map(),
    figures = new Map(),
    point = new T.Vector3();
  const sky = backdrop(scene),
    fan = windmill(scene);
  const stall = book.stations.find((s) => s.kind === 'market');
  const town = hamlet(scene, book),
    ambient = new T.HemisphereLight(0xfff8ed, 0xb3bdc7, 1.78);
  const sunlight = new T.Color(0xffe3af),
    twilight = new T.Color(0xff9152),
    moonlight = new T.Color(0x96bcff);
  const mist = new T.Color(0xfbeac7),
    dark = new T.Color(0x303e6b),
    rose = new T.Color(0xf29877);
  const ice = new T.Color(0x97b3ff),
    cream = new T.Color(0xfff8ed);
  const sun = new T.DirectionalLight(0xffe3af, 2.04);
  sun.position.set(-40, 80, 30);
  scene.add(ambient, sun);
  scene.fog = new T.Fog(0xfbeac7, 17, 49);
  const ring = new T.Mesh(
    new T.RingGeometry(0.94, 1.004, 36),
    new T.MeshBasicMaterial({ color: 0xffef97, side: T.DoubleSide }),
  );
  const spark = new T.Mesh(
    new T.OctahedronGeometry(0.105),
    new T.MeshBasicMaterial({ color: 0xffef9d }),
  );
  ring.rotation.order = 'YXZ';
  scene.add(ring, spark);
  function focus(spot, time) {
    ring.visible = spark.visible = !!spot;
    if (!spot) return;
    if (spot.actions) {
      ring.visible = false;
      spark.position.set(
        spot.x,
        height(spot.x, spot.z) +
          (spot.kind === 'vein'
            ? 3.42
            : spot.kind === 'lapidary'
              ? 4.32
              : spot.kind === 'market'
                ? 3.73
                : spot.kind === 'well'
                  ? 2.95
                  : spot.kind === 'keeper'
                    ? 2.28
                    : 1.61),
        spot.z,
      );
      return;
    }
    const { x, z } = spot,
      y = height(x, z);
    const normal = new T.Vector3(
      height(x - 0.5, z) - height(x + 0.5, z),
      1,
      height(x, z - 0.5) - height(x, z + 0.5),
    ).normalize();
    ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal);
    ring.position.set(x, y + 0.051, z);
    spark.position.set(x, y + 1.39 + (reduce ? 0 : 0.06 * Math.sin(time * 0.004)), z);
    spark.scale.y = 1.35;
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let oldKey = '',
    near,
    scale = Math.min(1.6, devicePixelRatio),
    frames = 0,
    last = 0;
  function resize() {
    cam.aspect = host.clientWidth / host.clientHeight;
    cam.fov = cam.aspect < 0.75 ? 69 : 57;
    cam.updateProjectionMatrix();
    renderer.setPixelRatio(scale);
    renderer.setSize(host.clientWidth, host.clientHeight, false);
  }
  new ResizeObserver(resize).observe(host);
  resize();
  const terrain = streamCache(
    (id) => {
      const chunk = world.chunks.get(id),
        group = landscape(chunk),
        fruit = [];
      for (const s of chunk.sites) {
        const mesh = berries(s, book.items[book.plants[s.kind].item]);
        group.add(mesh);
        fruit.push([s.id, mesh]);
      }
      scene.add(group);
      return { id, group, fruit };
    },
    (entry, shown) => {
      entry.group.visible = shown;
      if (shown) live.set(entry.id, entry);
      else live.delete(entry.id);
    },
    (entry) => {
      live.delete(entry.id);
      dispose(entry.group);
    },
  );
  function stream(pos) {
    terrain.visit(pos);
    if (key(pos.x, pos.z) === oldKey) return;
    oldKey = key(pos.x, pos.z);
    near = world.around(pos);
    host.dataset.chunk = oldKey;
  }
  function project(pos, top) {
    point.set(pos.x, height(pos.x, pos.z) + top, pos.z).project(cam);
    if (point.z > 1 || point.z < 0 || Math.abs(point.x) > 0.98 || Math.abs(point.y) > 0.95)
      return null;
    return { left: (point.x + 1) * 50, top: (1 - point.y) * 50 };
  }
  function draw(state, controls, dt, now, spot, reach, route = []) {
    const gardening = farm.focused();
    trail(gardening ? [] : route);
    focus(gardening ? null : spot, now);
    const { me, number, others, delays } = state;
    const day = timeOfDay(state.skyTime, book.cycleMs);
    const lit = day.light;
    sun.color
      .copy(moonlight)
      .lerp(sunlight, lit)
      .lerp(twilight, day.dusk * 0.9);
    sun.intensity = 0.98 + 1.06 * lit;
    sun.position.set(-40 + Math.sin(day.phase) * 52, 60 + lit * 20, 30);
    ambient.color.copy(ice).lerp(cream, lit);
    ambient.intensity = 1.15 + 0.63 * lit;
    scene.fog.color
      .copy(dark)
      .lerp(mist, lit)
      .lerp(rose, day.dusk * 0.73);
    if (!oldKey) {
      // First paint is behind the loading screen. Start with the whole foreground, including spawn seams.
      for (let i = 0; i < 8; i++) terrain.visit(me.pos);
    }
    stream(me.pos);
    for (const chunk of live.values()) for (const [id, f] of chunk.fruit) f.visible = !delays[id];
    for (const [id, model] of figures)
      if (id !== number && !others.some((p) => p.number === id)) {
        model.dispose();
        figures.delete(id);
      }
    const first = controls.zoom === 0;
    for (const p of [
      { ...state, pos: me.pos, crown: wreath(book, me), look: current(book, me) },
      ...others,
    ]) {
      if (figures.get(p.number)?.key !== JSON.stringify(p.look)) {
        figures.get(p.number)?.dispose();
        const avatar = traveler(book, p.look);
        scene.add(avatar.model);
        figures.set(p.number, avatar);
      }
      const avatar = figures.get(p.number);
      avatar.model.visible =
        !gardening && (p.number === number ? !first : distance(me.pos, p.pos) > 0.48);
      let site = p.activity && book.stations.find((s) => s.id === p.activity.id);
      if (!site && p.activity?.id.startsWith('work:')) {
        const l = book.workshop.lots.find((l) => l.id === p.activity.id.split(':')[1]);
        if (l) site = fixtures(book, l, state.plots[l.id]).find((s) => s.id === p.activity.id);
      }
      avatar.update(
        p.pos,
        p.angle,
        p.moving,
        p.crown,
        dt,
        now,
        p.number === number ? reach : 0,
        p.activity?.action,
        site,
        reduce,
        p.gesture,
        state.now,
      );
    }
    const pivot = figures.get(number).model.position;
    const casting =
      state.activity?.action === 'fish'
        ? book.stations.find((s) => s.id === state.activity.id)
        : null;
    const yaw = casting ? Math.atan2(-casting.dx, -casting.dz) + (first ? 0 : 0.27) : controls.yaw;
    const zoom = casting && !first ? 5.0 : controls.zoom;
    const sleeping = state.activity?.action === 'sleep';
    const pitch = casting
      ? first
        ? 0.225
        : 0.315
      : sleeping && !first
        ? Math.max(0.41, controls.pitch)
        : controls.pitch;
    // Pull in before the boom enters a trunk or the windmill. The collision check does not change zoom mode.
    const home = inside(book.workshop.lots, state.plots, me.pos);
    const indoors = roomAt(me.pos) || home;
    let back = indoors ? Math.min(zoom, 3.65) : zoom;
    const dx = Math.sin(yaw) * Math.cos(pitch),
      dz = Math.cos(yaw) * Math.cos(pitch);
    for (const obj of [mill, ...near.trees]) {
      const vx = obj.x - pivot.x,
        vz = obj.z - pivot.z;
      const along = (vx * dx + vz * dz) / (dx * dx + dz * dz),
        r = obj.r + 0.2;
      if (along > 0.25 && along < back + r && Math.hypot(vx - along * dx, vz - along * dz) < r)
        back = Math.min(back, Math.max(0.45, along - r));
    }
    // Keep a wall from covering the walker when looking away from a building.
    if (!indoors)
      for (let step = 0.22; step < back; step += 0.14) {
        const x = pivot.x + dx * step,
          z = pivot.z + dz * step;
        if (
          roomAt({ x, z }) ||
          world.obstructs(x, z, 0.1) ||
          mine.blocks(x, z) ||
          (stall &&
            Math.abs(x - stall.x) < stall.w / 2 + 0.1 &&
            Math.abs(z - stall.z) < stall.d / 2 + 0.14)
        ) {
          back = Math.max(0.35, step - 0.18);
          break;
        }
      }
    if (back < 1.02) figures.get(number).model.visible = false;
    cam.position.set(
      pivot.x + dx * back,
      pivot.y + (sleeping && !first ? 0.15 : first ? 1.43 : 1.31) + back * Math.sin(pitch),
      pivot.z + dz * back,
    );
    cam.position.y = Math.max(cam.position.y, height(cam.position.x, cam.position.z) + 0.35);
    if (indoors && first) cam.position.y = Math.min(cam.position.y, pivot.y + 1.43);
    cam.rotation.set(-pitch, yaw, 0, 'YXZ');
    if (!reduce) fan.rotation.z = now * 0.00019 + 0.38;
    sky(cam, day);
    town(me.pos, cam, first, day, now, reduce, [state, ...others]);
    const roomName = home ? room(home, me.pos) : 'outside';
    if (host.dataset.room !== roomName) host.dataset.room = roomName;
    const homes = String(street.draw(state.plots, me.pos, cam.position, first));
    if (host.dataset.workshops !== homes) host.dataset.workshops = homes;
    const lines = String(pond(state, now, reduce));
    if (host.dataset.lines !== lines) host.dataset.lines = lines;
    mine.draw(state, now, reduce);
    farm.draw(state, now, reduce, gardening);
    mirror.paint();
    if (gardening) farm.render(renderer);
    else renderer.render(scene, cam);
    if (!last) last = now;
    if (++frames >= 32) {
      const ms = (now - last) / frames;
      if (ms > 38 && scale > 0.67) {
        scale = Math.max(0.66, scale * 0.8);
        resize();
      }
      frames = 0;
      last = now;
    }
    return { near: near.sites, project, first, sky: day, yaw };
  }
  return {
    draw,
    canvas: renderer.domElement,
    world,
    sketch: street.preview,
    preview: mirror.preview,
  };
}
