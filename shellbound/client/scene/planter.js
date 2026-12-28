import { Scene, Group, OrthographicCamera, Color, DirectionalLight, HemisphereLight } from 'three';
import { regions } from '../../content/scouts.js';
import { discard } from './shapes.js';
import { neighborhood } from './nooks.js';
import { pond, marker } from './flora.js';
const pitch = 0.743;
const spacing = 3.44 / Math.sin(pitch);
// One orthographic viewport for the DOM grid. A square of land is 4 scene units across;
// the apparent depth of each row is 3.44 after foreshortening.
export function planter(part) {
  const scene = new Scene(),
    camera = new OrthographicCamera(-5, 5, 4, -4, 0.1, 90);
  camera.position.set(0, 0.5 + 38 * Math.sin(pitch), 38 * Math.cos(pitch));
  camera.lookAt(0, 0.5, 0);
  const sun = new DirectionalLight(0xffe2ac, 1.88),
    ambient = new HemisphereLight(0xfffaea, 0xe4c4b9, 1.91);
  sun.position.set(-4, 9, 5);
  scene.add(sun, ambient);
  scene.background = new Color(0x34888a);
  const lots = regions.map((k) => {
    const group = new Group();
    group.name = 'lot:' + k;
    scene.add(group);
    return group;
  });
  const float = pond(scene, part),
    ring = marker(scene, part),
    keys = [],
    animations = [];
  let lens;
  function sync(value) {
    lens = value;
    const { night, model } = lens;
    scene.background.set(night ? 0x153750 : 0x378e98);
    sun.color.set(night ? 0xf1d5ff : 0xffe2ac);
    sun.intensity = night ? 1.64 : 1.88;
    ambient.color.set(night ? 0xaabdf7 : 0xfffaea);
    ambient.groundColor.set(night ? 0xae7785 : 0xe4c4b9);
    ambient.intensity = night ? 1.62 : 1.91;
    lots.forEach((node, i) => {
      const id = regions[i],
        p = model[id],
        key = JSON.stringify(p ?? null);
      if (keys[i] === key) return;
      for (const child of [...node.children]) discard(child);
      keys[i] = key;
      animations[i] = neighborhood(node, part, id, i, p);
    });
    const k = lens.selected,
      lot = lots[regions.indexOf(k)];
    scene.userData.summary = [
      k,
      model[k]?.roof || 'empty',
      lot.children.filter((n) => n.name.startsWith('hatchling:')).length,
    ].join(':');
  }
  function frame(w, h, rect, t) {
    float(t, lens.night);
    const cols = lens.zoom ? 1 : rect.width > rect.height ? 3 : 2,
      rows = lens.zoom ? 1 : regions.length / cols;
    const cx = rect.left + rect.width / 2,
      cy = rect.top + rect.height / 2;
    const dx = (cols * 4) / rect.width,
      dy = (rows * 3.44) / rect.height;
    camera.left = -cx * dx;
    camera.right = (w - cx) * dx;
    camera.top = cy * dy;
    camera.bottom = (cy - h) * dy;
    camera.updateProjectionMatrix();
    lots.forEach((node, i) => {
      node.visible = !lens.zoom || regions[i] === lens.selected;
      if (!node.visible) return;
      node.position.set(
        ((i % cols) - (cols - 1) / 2) * 4,
        0,
        lens.zoom ? 0 : (Math.floor(i / cols) - (rows - 1) / 2) * spacing,
      );
      if (regions[i] === lens.selected) ring.position.copy(node.position);
      animations[i]?.(t);
    });
  }
  return {
    scene,
    camera,
    sync,
    frame,
    dispose() {
      discard(scene);
    },
  };
}
