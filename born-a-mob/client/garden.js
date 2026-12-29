import * as THREE from 'three';
import { meadow, ward, footpaths, dapple } from './garden/court.js';
import { combine } from './garden/kit.js';
import { gate, portal, ruins } from './garden/ruins.js';
import { forest, understory } from './garden/grove.js';
import { landmarks } from './garden/landmarks.js';
import { standards } from './garden/standards.js';

export function createGarden(scene) {
  const root = new THREE.Group();
  root.name = 'Garden';
  const stone = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const light = new THREE.MeshBasicMaterial({ vertexColors: true });
  const layers = [];
  function add(name, material, ...parts) {
    const { geometry, tints } = parts[0].isBufferGeometry ? { geometry: parts[0] } : combine(...parts);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    root.add(mesh);
    layers.push({ geometry, tints });
    return mesh;
  }

  add('Clearing', stone, meadow(), ward(), footpaths());
  const shade = new THREE.MeshBasicMaterial({
    vertexColors: true, color: 0x111936, transparent: true, depthWrite: false,
  });
  add('Dapple', shade, dapple()).renderOrder = -2;
  const { cloth, poles, flutter } = standards();
  add('Ruins', stone, ruins(), poles, forest());
  const fabric = add('Pennants', stone, cloth).geometry.attributes.position;
  fabric.setUsage(THREE.DynamicDrawUsage);
  const leaves = stone.clone();
  leaves.side = THREE.DoubleSide;
  add('Understory', leaves, understory());
  const chapters = ['Mossgate', 'Ember Vault', 'Moonkeep'].map((name, i) => {
    const props = add(name, stone, landmarks(i));
    props.visible = i === 0;
    return props;
  });
  const pool = add('Portal', light, portal());
  pool.position.set(0, gate.y, gate.z);
  pool.rotation.x = gate.pitch;
  scene.add(root);
  let chapter = 0, lastTime, disposed = false;
  return {
    update(wave, time, dt) {
      if (disposed) return;
      if (time !== lastTime) {
        lastTime = time;
        pool.rotation.y = -time * 0.48;
        flutter(fabric, time);
      }
      const next = wave <= 2 ? 0 : wave <= 4 ? 1 : 2;
      if (next !== chapter) {
        chapters[chapter].visible = false;
        chapter = next;
        chapters[chapter].visible = true;
        for (const { geometry, tints } of layers) {
          if (!tints) continue;
          const { color } = geometry.attributes;
          color.array.set(tints[chapter]);
          color.needsUpdate = true;
        }
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      root.removeFromParent();
      root.clear();
      for (const { geometry } of layers) geometry.dispose();
      shade.dispose();
      stone.dispose();
      leaves.dispose();
      light.dispose();
      layers.length = 0;
      chapters.length = 0;
    },
  };
}
