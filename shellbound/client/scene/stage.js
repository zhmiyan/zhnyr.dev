import {
  Group,
  Scene,
  WebGLRenderer,
  HemisphereLight,
  DirectionalLight,
  OrthographicCamera,
  Raycaster,
  Vector2,
  MathUtils,
} from 'three';
import { ocean, nursery } from './ocean.js';
import { shaft, gemStudio } from './shaft.js';
import { ornaments } from '../../core/jewels.js';
import { interiorScene } from './inside.js';
import { archipelago, encounter } from './archipelago.js';
import { costume } from '../../core/roost.js';
import { tearoom } from './tearoom.js';
import { moonpond } from './moonpond.js';
import { skyGuest } from '../../core/atlas.js';
import { speedway } from './speedway.js';
import { planter } from './planter.js';
import { habitat } from './habitat.js';
import { campfire } from './campfire.js';
import { wearsCharm } from './charm.js';
import { clearing, frameAt } from './clearing.js';
import { dressed } from '../terrace.js';
import { workshop, discard } from './shapes.js';
import { landscape } from './valley.js';
import { village, bridge } from './deck.js';
import { critter } from './puddle.js';
const clamp = MathUtils.clamp;
export function mount(world, open) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true, powerPreference: 'low-power' });
  if (!context) throw Error('Illustrated mode');
  const renderer = new WebGLRenderer({
    canvas,
    context,
    antialias: true,
    powerPreference: 'low-power',
  });
  world.classList.remove('paper');
  world.replaceChildren(canvas);
  canvas.setAttribute(
    'aria-label',
    'Drag to orbit. Tap the shell to travel, the cottage to go inside or the beds to garden.',
  );
  const scene = new Scene(),
    camera = new OrthographicCamera(-8, 8, 6, -6, 0.1, 78),
    kit = workshop(),
    sun = new DirectionalLight();
  sun.position.set(-6, 11, 7);
  scene.add(sun, new HemisphereLight(0xfff5eb, 0xffc4bb, 1.9));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ray = new Raycaster();
  let yaw = 0.24,
    pitch = 0.32,
    zoom = 1,
    drag,
    focus = 0.15,
    goal = 0.15,
    span = 11,
    aspect = 1;
  let dirty = true,
    paints = 0,
    last = 0,
    time = 0,
    frame,
    ratio = 1,
    slow = 0,
    land,
    decks,
    key,
    place,
    lit,
    animals = [],
    animate = [],
    at = Infinity,
    current,
    offset = 0;
  function resize() {
    const w = world.clientWidth,
      h = world.clientHeight;
    if (!w || !h) return;
    dirty = true;
    aspect = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio, ratio, Math.sqrt(1600000 / (w * h))));
    renderer.setSize(w, h, false);
  }
  let lens, field, fieldId;
  const lensObserver = new ResizeObserver(() => {
    dirty = true;
  });
  function setLens(node) {
    if (!node && !lens) return;
    lensObserver.disconnect();
    const before = lens?.dataset.lens;
    lens = node;
    if (
      before === 'garden' ||
      before === 'arrange' ||
      node?.dataset.lens === 'garden' ||
      node?.dataset.lens === 'arrange'
    )
      sync(current, Date.now() + offset);
    dirty = true;
    const walk = lens?.dataset.lens === 'walk' ? current.walk : null;
    const camp = lens?.dataset.lens === 'camp';
    const roam = lens?.dataset.lens === 'roam';
    const garden = lens?.dataset.lens === 'haven';
    const race = lens?.sprint;
    const boat = lens?.boat;
    const tray = lens?.tray;
    const air = lens?.dataset.lens === 'air',
      portrait = lens?.portrait;
    const room = lens?.interior;
    const sea = lens?.sea,
      tank = lens?.tank;
    const crystals = lens?.crystals,
      studying = lens?.brooch;
    const next = crystals
      ? `mine:${crystals.key}`
      : studying
        ? 'studio'
        : sea
          ? `reef:${sea.key}`
          : tank
            ? 'nursery'
            : room
              ? 'nook'
              : air
                ? 'air'
                : portrait
                  ? `sky:${JSON.stringify(portrait)}`
                  : tray
                    ? 'cafe'
                    : boat
                      ? `drift:${boat.id}`
                      : race
                        ? `derby:${race.id}`
                        : garden
                          ? 'haven'
                          : roam
                            ? 'roam'
                            : camp
                              ? 'camp'
                              : walk?.id;
    if (next !== fieldId) {
      field?.dispose();
      field = null;
      fieldId = next;
      delete canvas.dataset.clearing;
      delete canvas.dataset.camp;
      delete canvas.dataset.roam;
      delete canvas.dataset.haven;
      delete canvas.dataset.derby;
      delete canvas.dataset.sprint;
      delete canvas.dataset.pond;
      delete canvas.dataset.drift;
      delete canvas.dataset.dish;
      delete canvas.dataset.wilds;
      delete canvas.dataset.flyX;
      delete canvas.dataset.encounter;
      delete canvas.dataset.nook;
      delete canvas.dataset.reef;
      delete canvas.dataset.aquarium;
      delete canvas.dataset.shaft;
      delete canvas.dataset.glass;
      if (crystals) field = shaft(kit.part, crystals.key);
      else if (studying) field = gemStudio(kit.part);
      else if (sea) field = ocean(kit.part, sea.key);
      else if (tank) field = nursery(kit.part);
      else if (room) field = interiorScene(kit.part);
      else if (air) field = archipelago(kit.part);
      else if (portrait) field = encounter(kit.part, portrait);
      else if (tray) field = tearoom(kit.part);
      else if (boat) field = moonpond(kit.part, boat.lake);
      else if (race) field = speedway(kit.part, race.course);
      else if (garden) field = planter(kit.part);
      else if (roam) field = habitat(kit.part, current.roam.place);
      else if (camp) field = campfire(kit.part);
      else if (walk) field = clearing(kit.part, walk);
    }
    field?.sync?.(
      crystals?.board ??
        studying ??
        sea ??
        tank ??
        room ??
        tray ??
        boat ??
        race ??
        (garden ? lens.garden : camp ? current : walk),
    );
    if (node) lensObserver.observe(node);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(world);
  resize();
  function sync(state, now) {
    current = state;
    offset = now - Date.now();
    const { peer, linked, visiting, seat } = state;
    const home = dressed(state.home, lens?.dataset);
    const here = visiting[seat] && !(lens && lens.dataset.lens !== 'walk') ? peer : home;
    if (place !== here.place || lit !== here.lanterns) {
      dirty = true;
      if (land) discard(land.root);
      place = here.place;
      lit = here.lanterns;
      land = landscape(scene, kit.part, place, sun, lit);
    }
    const paired = !!peer,
      positions = paired ? [-5.45, 5.45] : [0];
    const model = (h) => [
      h.shown,
      h.positions,
      h.dye,
      h.hat,
      h.flowers ?? Object.keys(h.press),
      h.pet,
      h.rider,
      h.derby?.flag ?? h.pennant,
      ornaments(h),
      h.cafe?.awning ?? h.awning,
      h.air ? costume(h.air) : h.flightKit,
      h.moon ? skyGuest(h) : h.sky,
      wearsCharm(h),
      h.beds.map((b) => b && [b.id, b.ready <= now]),
    ];
    const next = JSON.stringify([model(home), peer && model(peer), linked]);
    const oldX = animals.map((cat) => cat.userData.x);
    at = Math.min(
      ...[home, peer]
        .filter(Boolean)
        .flatMap((h) => h.beds.filter((b) => b?.ready > now).map((b) => b.ready)),
    );
    if (key !== next) {
      dirty = true;
      key = next;
      if (decks) discard(decks);
      decks = new Group();
      scene.add(decks);
      animals = [];
      animate = [];
      positions.forEach((x, i) => {
        animate.push(village(decks, kit.part, i ? peer : home, i === 1, x, now));
        const cat = critter(decks, kit.part, i ? 'neighbor' : 'kit');
        cat.position.set(x + 0.053, 4.27, 1.42);
        animals.push(cat);
      });
      if (linked) bridge(decks, kit.part);
    }
    animals.forEach((cat, i) => {
      const away = visiting[i ? 1 - seat : seat];
      cat.userData.x = positions[away ? 1 - i : i] + (away ? 0.74 : 0);
      if (oldX[i] !== cat.userData.x) dirty = true;
    });
  }
  function render(timestamp) {
    frame = requestAnimationFrame(render);
    const elapsed = timestamp - last;
    const roaming = fieldId === 'roam',
      flying = fieldId === 'air';
    if (
      document.hidden ||
      !current ||
      (!drag && elapsed < ((roaming || flying) && dirty ? 16 : still ? 100 : 30))
    )
      return;
    // Idle behind a page, but never suppress a new world state or a ripening bed.
    const reading = !!world.dataset.reading;
    if (!dirty && reading && !lens && Date.now() + offset < at) return;
    if (!dirty && lens && !drag && elapsed < 46) return;
    if (
      (!reading ||
        roaming ||
        fieldId === 'haven' ||
        lens?.sprint ||
        lens?.boat ||
        lens?.crystals ||
        lens?.brooch ||
        lens?.sea ||
        lens?.tank ||
        lens?.interior ||
        lens?.tray ||
        flying ||
        lens?.portrait) &&
      !still &&
      elapsed > 57 &&
      !document.hidden &&
      ratio > 0.62 &&
      ++slow > 12
    ) {
      ratio *= 0.82;
      slow = 0;
      resize();
    }
    const dt = Math.min(elapsed * 0.001, 0.12);
    last = timestamp;
    if (!still) time += dt;
    const now = Date.now() + offset;
    if (now >= at) sync(current, now);
    if (still && !dirty) return;
    dirty = false;
    if (field && lens) {
      const rect = lens.getBoundingClientRect();
      if (!rect.width) {
        dirty = true;
        return;
      }
      field.frame(
        world.clientWidth,
        world.clientHeight,
        flying ? lens.voyage : roaming ? lens.survey : rect,
        time,
        still ? 1 : dt,
      );
      renderer.render(field.scene, field.camera);
      if (flying) {
        if (canvas.dataset.wilds !== field.scene.userData.key)
          canvas.dataset.wilds = field.scene.userData.key;
        const x = lens.voyage.me.x.toFixed(2);
        if (canvas.dataset.flyX !== x) canvas.dataset.flyX = x;
      } else if (lens.crystals) {
        if (canvas.dataset.shaft !== lens.crystals.key) canvas.dataset.shaft = lens.crystals.key;
      } else if (lens.brooch) {
        if (canvas.dataset.glass !== lens.brooch.moth) canvas.dataset.glass = lens.brooch.moth;
      } else if (lens.sea) {
        if (canvas.dataset.reef !== lens.sea.key) canvas.dataset.reef = lens.sea.key;
      } else if (lens.tank) {
        if (canvas.dataset.aquarium !== lens.tank.water) canvas.dataset.aquarium = lens.tank.water;
      } else if (lens.interior) {
        const mark = lens.interior.theme + ':' + lens.interior.place;
        if (canvas.dataset.nook !== mark) canvas.dataset.nook = mark;
      } else if (lens.portrait) {
        if (canvas.dataset.encounter !== fieldId) canvas.dataset.encounter = fieldId;
      } else if (lens.tray) {
        const dish = field.scene.userData.dish;
        if (canvas.dataset.dish !== dish) canvas.dataset.dish = dish;
      } else if (lens.boat) {
        const { pond, drift } = field.scene.userData;
        if (canvas.dataset.pond !== pond) canvas.dataset.pond = pond;
        if (canvas.dataset.drift !== drift) canvas.dataset.drift = drift;
      } else if (lens.sprint) {
        const { leg, progress } = field.scene.userData;
        if (canvas.dataset.derby !== leg) canvas.dataset.derby = leg;
        if (canvas.dataset.sprint !== progress) canvas.dataset.sprint = progress;
      } else if (roaming) {
        canvas.dataset.roam = lens.survey.w.place;
      } else if (fieldId === 'haven') {
        const key = field.scene.userData.summary;
        if (canvas.dataset.haven !== key) canvas.dataset.haven = key;
      } else if (fieldId === 'camp') canvas.dataset.camp = current.home.pet || 'guest';
      else canvas.dataset.clearing = current.walk.place;
      canvas.dataset.paint = 'ready';
      if (still) canvas.dataset.frames = ++paints;
      return;
    }
    const together = current.peer && aspect > 1.26,
      visit = current.visiting[current.seat];
    goal = current.peer ? (together ? 0.1 : visit ? 4.55 : -4.45) : 0.1;
    const targetSpan =
      Math.max(aspect > 1.88 ? 11.6 : 10.48, (together ? 21.6 : 10.36) / aspect) * zoom;
    const smoothing = still || !canvas.dataset.paint ? 1 : 1 - Math.exp(-dt * 5);
    span += (targetSpan - span) * smoothing;
    focus += (goal - focus) * smoothing;
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.right = (span * aspect) / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    const height = 3.22;
    camera.position.set(
      focus + Math.sin(yaw) * Math.cos(pitch) * 25,
      height + Math.sin(pitch) * 25,
      Math.cos(yaw) * Math.cos(pitch) * 25,
    );
    camera.lookAt(focus, height, 0);
    if (lens) {
      const rect = lens.getBoundingClientRect();
      if (!rect.width) {
        dirty = true;
        return;
      }
      const garden = lens.dataset.lens === 'garden';
      const x = (current.peer ? -5.45 : 0) + (garden ? 1.44 : 0),
        y = garden ? 4.68 : 4.89,
        z = garden ? 0.26 : 0;
      const elevation = garden ? 1.03 : 0.83;
      frameAt(camera, world.clientWidth, world.clientHeight, rect, garden ? 2.34 : 7.46);
      camera.position.set(x, y + Math.sin(elevation) * 25, z + Math.cos(elevation) * 25);
      camera.lookAt(x, y, z);
      canvas.dataset.lens = lens.dataset.lens;
      if (lens.dataset.model)
        canvas.dataset.preview = `${lens.dataset.model}:${lens.dataset.target}`;
      else delete canvas.dataset.preview;
    } else {
      delete canvas.dataset.lens;
      delete canvas.dataset.preview;
    }
    land.animate(time);
    animate.forEach((fn) => fn(time));
    animals.forEach((cat) => {
      const d = cat.userData.x - cat.position.x;
      cat.position.x += still ? d : clamp(d, -dt * 6, dt * 6);
      const moving = Math.abs(d) > 0.06;
      cat.rotation.y = moving ? Math.sign(d) * 1.3 : 0.18 + 0.22 * Math.sin(time);
      cat.position.z = moving
        ? Math.min(1.42, Math.max(0, Math.abs(cat.position.x) - 2) * 0.55)
        : 1.42;
      cat.position.y =
        4.27 + (moving ? 0.16 * Math.abs(Math.sin(time * 13)) : 0.026 * Math.sin(time * 2.5));
    });
    renderer.render(scene, camera);
    if (canvas.dataset.scene !== place) canvas.dataset.scene = place;
    const moth = current.home.gem.moth ?? 'none';
    if (canvas.dataset.moth !== moth) canvas.dataset.moth = moth;
    const dragon = current.home.air.dragon ?? 'none';
    if (canvas.dataset.dragon !== dragon) canvas.dataset.dragon = dragon;
    const sky = current.home.moon.spirit ?? 'none';
    if (canvas.dataset.sky !== sky) canvas.dataset.sky = sky;
    const pennant = current.home.derby.flag ?? 'none';
    if (canvas.dataset.pennant !== pennant) canvas.dataset.pennant = pennant;
    if (still) canvas.dataset.frames = ++paints;
    else if (++paints === 3) canvas.dataset.motion = 'running';
    if (!canvas.dataset.paint) canvas.dataset.paint = 'ready';
  }
  canvas.onpointerdown = (e) => {
    if (drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch, moved: false };
  };
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    if (!drag.moved) return;
    dirty = true;
    yaw = clamp(drag.yaw - dx * 0.005, -0.66, 0.94);
    pitch = clamp(drag.pitch + dy * 0.004, 0.15, 0.83);
  };
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    const tap = !drag.moved;
    drag = null;
    if (!tap) return;
    ray.setFromCamera(
      new Vector2(
        (e.clientX / canvas.clientWidth) * 2 - 1,
        1 - (e.clientY / canvas.clientHeight) * 2,
      ),
      camera,
    );
    let label;
    for (let n = ray.intersectObject(decks)[0]?.object; n; n = n.parent) {
      if (n.userData.panel) label = n.userData.panel;
      if (n.userData.neighbor) label = 'crew';
    }
    if (label) open(label);
  };
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    if (drag?.id === e.pointerId) drag = null;
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    dirty = true;
    zoom = clamp(zoom + e.deltaY * 0.001, 0.65, 1.22);
  };
  frame = requestAnimationFrame(render);
  return {
    sync,
    invalidate() {
      dirty = true;
    },
    focus: setLens,
    // Use the existing context. Copy before the drawing buffer is discarded, without
    // touching the room journal, dialog labels, room ID or any other overlay.
    photo() {
      if (
        !field ||
        !(lens?.interior || lens?.tank || lens?.brooch) ||
        renderer.getContext().isContextLost()
      )
        return;
      const width = 1250,
        height = 950,
        photo = document.createElement('canvas');
      photo.width = width;
      photo.height = height;
      const ctx = photo.getContext('2d');
      if (!ctx) return;
      try {
        renderer.setDrawingBufferSize(width, height, 1);
        field.frame(width, height, { left: 0, top: 0, width, height }, time);
        renderer.render(field.scene, field.camera);
        ctx.drawImage(canvas, 0, 0);
      } finally {
        resize();
        field.frame(world.clientWidth, world.clientHeight, lens.getBoundingClientRect(), time);
        renderer.render(field.scene, field.camera);
      }
      return photo;
    },
    dispose() {
      field?.dispose();
      lensObserver.disconnect();
      cancelAnimationFrame(frame);
      observer.disconnect();
      discard(scene);
      kit.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
