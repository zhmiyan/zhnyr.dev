import * as T from '../vendor/three.module.js';
import { distance, crowned } from '../core/harvest.js';
import { streamCache } from './stream.js';
import { makeWorld, key, height, mill } from '../world/terrain.js';
import { landscape, berries, windmill, backdrop } from './scenery.js';
import { traveler } from './traveler.js';
import { dispose } from './shapes.js';

export function createView(host, book) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context });
  host.append(renderer.domElement);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(60, 1, 0.055, 420);
  const world = makeWorld(book),
    live = new Map(),
    figures = new Map(),
    point = new T.Vector3();
  const sky = backdrop(scene),
    fan = windmill(scene);
  const sun = new T.DirectionalLight(0xffe3af, 2.04);
  sun.position.set(-40, 80, 30);
  scene.add(new T.HemisphereLight(0xfff8ed, 0xb3bdc7, 1.78), sun);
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
  function draw(state, controls, dt, now, spot, reach) {
    focus(spot, now);
    const { me, number, others, delays } = state;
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
    for (const p of [{ ...state, pos: me.pos, crown: crowned(book, me) }, ...others]) {
      if (!figures.has(p.number)) {
        const avatar = traveler(p.number);
        scene.add(avatar.model);
        figures.set(p.number, avatar);
      }
      const avatar = figures.get(p.number);
      avatar.model.visible = p.number === number ? !first : distance(me.pos, p.pos) > 0.48;
      avatar.update(p.pos, p.angle, p.moving, p.crown, dt, now, p.number === number ? reach : 0);
    }
    const pivot = figures.get(number).model.position;
    const { yaw, pitch, zoom } = controls;
    // Pull in before the boom enters a trunk or the windmill. The collision check does not change zoom mode.
    let back = zoom;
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
    if (back < 1.02) figures.get(number).model.visible = false;
    cam.position.set(
      pivot.x + dx * back,
      pivot.y + (first ? 1.43 : 1.31) + back * Math.sin(pitch),
      pivot.z + dz * back,
    );
    cam.position.y = Math.max(cam.position.y, height(cam.position.x, cam.position.z) + 0.35);
    cam.rotation.set(-pitch, yaw, 0, 'YXZ');
    if (!reduce) fan.rotation.z = now * 0.00019 + 0.38;
    sky(cam);
    renderer.render(scene, cam);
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
    return { near: near.sites, project, first };
  }
  return { draw, canvas: renderer.domElement, world };
}
