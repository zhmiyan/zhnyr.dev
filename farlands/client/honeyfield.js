import * as T from '../vendor/three.module.js';
import { Shapes, dispose } from './shapes.js';
import { field } from '../content/garden.js';
import { height } from '../world/terrain.js';
import { gardenOf, phase } from '../core/garden.js';

const oak = '#ad5c2d',
  rim = '#f3bc73',
  dark = '#643823',
  leaf = '#4b963c',
  mint = '#88be46',
  white = '#fff2c8',
  green = '#206251',
  gold = '#ffc63c';
const pairs = [-1, 1],
  spacing = 2.22;
const plank = (s, c, x, y, z, w, h, d, t = 0) => s.add('box', c, x, y, z, w, h, d, 0, 0, t);
function daisy(s, x, y, z, col = white, r = 0.12) {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    s.add(
      'bud',
      col,
      x + Math.sin(a) * r,
      y + 0.56 * Math.cos(a) * r,
      z + 0.67 * Math.cos(a) * r,
      r * 0.68,
      r * 0.7,
      r * 0.75,
    );
  }
  s.add('bud', gold, x, y + 0.041, z + 0.045, r * 0.68);
}
function fence() {
  const s = new Shapes();
  plank(s, '#b9874c', 0, 0.03, 0, 7.18, 0.15, 3.58);
  for (let i = 0; i < 3; i++) {
    const x = spacing * (i - 1);
    plank(s, dark, x, 0.23, 0.15, 2.035, 0.37, 2.98);
    for (const sign of pairs) {
      plank(s, oak, x, 0.29, 0.15 + sign * 1.47, 2.06, 0.37, 0.116);
      plank(s, rim, x, 0.49, 0.15 + sign * 1.47, 2.09, 0.074, 0.152);
      plank(s, oak, x + sign * 0.96, 0.29, 0.15, 0.124, 0.38, 2.93);
      plank(s, rim, x + sign * 0.96, 0.49, 0.15, 0.146, 0.07, 2.935);
      for (const k of pairs) {
        plank(s, '#783c23', x + sign * 0.92, 0.36, 0.15 + k * 1.424, 0.215, 0.57, 0.207);
        plank(s, '#eeac58', x + sign * 0.92, 0.644, 0.15 + k * 1.424, 0.234, 0.064, 0.237);
      }
    }
  }
  for (const y of [0.52, 1.11]) plank(s, oak, 0, y, -1.66, 7.22, 0.184, 0.125);
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.668;
    plank(s, i % 2 ? '#f1ba76' : '#e99a4b', x, 0.811, -1.671, 0.287, 1.39, 0.141);
    s.add('cone', rim, x, 1.571, -1.671, 0.2, 0.198, 0.119);
  }
  for (const sign of pairs) {
    const x = sign * 3.39;
    plank(s, dark, x, 1.45, -1.56, 0.18, 2.94, 0.18);
    plank(s, green, x, 2.96, -1.56, 0.3, 0.141, 0.3);
    s.add('bud', gold, x, 3.122, -1.56, 0.149);
    for (let j = -4; j <= 4; j++) {
      const z = j * 0.39;
      s.add('pole', leaf, x, 0.48, z, 0.028, 0.81, 0.028).add(
        'bud',
        mint,
        x + 0.12,
        0.532,
        z,
        0.205,
        0.137,
        0.113,
        0,
        0,
        0.47,
      );
      daisy(s, x, 0.79 + (j % 2) * 0.11, z, j % 3 ? '#ffce44' : '#fa7955', 0.115);
    }
  }
  // A slack line of pennants, a honey hive, and a gardener with one white ear.
  const cord = (x) => 2.82 - 0.51 * (1 - (x / 3.39) ** 2);
  for (let i = 0; i < 32; i++) {
    const x = -3.39 + ((i + 0.5) * 6.78) / 32;
    plank(s, dark, x, cord(x), -1.56, 0.228, 0.031, 0.031, x * 0.088);
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.689,
      y = cord(x),
      c = ['#1b896f', '#ffedbc', '#f1a328', '#cb5034'][(i + 4) % 4];
    for (const side of [-1, 1]) {
      s.point(x - 0.238 * side, y - x * 0.021, -1.551, c);
      s.point(x + 0.238 * side, y + x * 0.021, -1.551, c);
      s.point(x, y - 0.434, -1.42, c);
    }
  }
  const x = -2.88,
    z = -1.44;
  for (let i = 0; i < 5; i++)
    s.add(
      'pole',
      i % 2 ? '#f3a333' : '#ffca53',
      x,
      1.43 + i * 0.113,
      z,
      0.363 - i * i * 0.009,
      0.135,
      0.313 - i * i * 0.007,
    );
  s.add('oval', dark, x, 1.585, z + 0.293, 0.11, 0.104, 0.035);
  const u = 2.85;
  s.add('oval', '#f68e49', u, 1.48, z, 0.305, 0.34, 0.28).add(
    'oval',
    '#f6a155',
    u,
    1.87,
    z + 0.067,
    0.337,
    0.294,
    0.3,
  );
  for (const k of pairs) {
    s.add(
      'cone',
      k === 1 ? white : '#dc672f',
      u + k * 0.209,
      2.104,
      z + 0.079,
      0.145,
      0.32,
      0.153,
      0,
      0,
      -k * 0.234,
    );
    s.add('oval', '#312429', u + k * 0.124, 1.916, z + 0.34, 0.033, 0.05, 0.036);
    s.add('bud', white, u + k * 0.061, 1.814, z + 0.346, 0.079, 0.068, 0.064);
    s.add('bud', white, u + k * 0.158, 1.433, z + 0.272, 0.088, 0.112, 0.08);
  }
  s.add('bud', '#713c30', u, 1.852, z + 0.406, 0.042).add(
    'disc',
    green,
    u,
    1.606,
    z,
    0.29,
    0.115,
    0.315,
  );
  return s.mesh();
}
function leaves(s, x, y, z, size, angle) {
  for (const k of pairs) {
    const a = angle + k * 1.55;
    s.add(
      'bud',
      k < 0 ? leaf : mint,
      x + Math.sin(a) * 0.134 * size,
      y + 0.115 * size,
      z + Math.cos(a) * 0.134 * size,
      0.105 * size,
      0.255 * size,
      0.124 * size,
      0,
      a,
      -0.83,
    );
  }
}
function crop(s, x, z, k, spec, col, stage) {
  const y = 0.5;
  if (stage === 'Seed') {
    s.add('bud', '#fed19c', x, y, z, 0.084, 0.057, 0.08);
    return;
  }
  if (stage === 'Sprout') {
    leaves(s, x, y, z, 0.53, k);
    return;
  }
  const ripe = stage === 'Ready',
    size = ripe ? 1 : stage === 'Flowering' ? 0.76 : 0.44;
  if (spec.form === 'vine') {
    s.add('pole', oak, x, y + 0.53, z - 0.08, 0.026, 1.152, 0.026).add(
      'pole',
      leaf,
      x,
      y + 0.44 * size,
      z,
      0.04,
      0.96 * size,
      0.04,
    );
    for (let i = 0; i < 3; i++) leaves(s, x, y + (0.19 + 0.29 * i) * size, z, 0.84, k + i);
    for (const sign of pairs)
      s.add(
        'stone',
        ripe ? col : '#a0c043',
        x + sign * 0.128,
        y + 0.574 * size,
        z + 0.124,
        0.158 * size,
        0.147 * size,
        0.16 * size,
      );
  } else if (spec.form === 'gourd') {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      s.add(
        'bud',
        ripe ? col : leaf,
        x + Math.sin(a) * 0.146 * size,
        y + 0.197 * size,
        z + Math.cos(a) * 0.146 * size,
        0.186 * size,
        0.234 * size,
        0.18 * size,
      );
    }
    s.add('pole', rim, x, y + 0.448 * size, z, 0.043, 0.177, 0.043, 0, 0, 0.35);
    leaves(s, x, y + 0.38 * size, z, 0.68, k);
  } else {
    if (spec.form === 'taper')
      s.add(
        'cone',
        col,
        x,
        y + 0.086 * size,
        z,
        0.195 * size,
        0.49 * size,
        0.19 * size,
        0,
        0,
        Math.PI + 0.134,
      );
    else
      s.add(
        'stone',
        ripe ? col : '#ed9a79',
        x,
        y + 0.108 * size,
        z,
        0.23 * size,
        0.225 * size,
        0.23 * size,
      );
    leaves(s, x, y + 0.265 * size, z, 0.88, k);
    leaves(s, x, y + 0.267 * size, z, 1.15, k + 1.55);
  }
  if (stage === 'Flowering')
    daisy(s, x + 0.091, y + (spec.form === 'vine' ? 0.94 : 0.627), z + 0.074, white, 0.067);
}
function bed(book, b, stage) {
  const s = new Shapes();
  for (let i = -1; i <= 1; i++) {
    const z = 0.15 + i * 0.87;
    s.add('stone', b?.watered ? '#59372b' : '#935132', 0, 0.396, z, 0.927, 0.131, 0.49);
    for (const x of pairs)
      if (b)
        crop(
          s,
          x * 0.413,
          z,
          i * 1.1 + x * 0.74,
          book.garden.seeds[b.seed],
          book.items[b.seed].color,
          stage,
        );
  }
  if (b?.helped) for (const k of pairs) daisy(s, k * 0.756, 0.718, 0.15, '#ff9871', 0.093);
  if (b?.watered)
    for (let i = 0; i < 10; i++)
      s.add('bud', '#7ccedc', Math.sin(i * 1.7) * 0.71, 0.535, -1 + i * 0.24, 0.059, 0.028, 0.052);
  return s.mesh();
}
function bee() {
  const s = new Shapes();
  s.add('oval', '#ffb937', 0, 0, 0, 0.154, 0.109, 0.12)
    .add('pole', '#412b23', 0, 0, 0, 0.113, 0.052, 0.125, 0, 0, Math.PI / 2)
    .add('bud', dark, 0.136, 0, 0, 0.069);
  for (const k of pairs)
    s.add('oval', '#fffbd9', 0, 0.093, k * 0.093, 0.079, 0.149, 0.055, k * 0.91);
  return s.mesh();
}
export function honeyfield(book, scene) {
  const group = new T.Group(),
    bees = [bee(), bee()],
    beds = [],
    pointers = [],
    stars = [],
    lens = document.getElementById('garden-lens');
  const sunlit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const ledge = height(field.x, field.z);
  group.position.set(field.x, ledge, field.z);
  scene.add(group);
  group.add(fence(), ...bees);
  const aim = new T.Vector3(),
    camera = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 34),
    saved = new T.Vector4();
  for (let i = 0; i < 3; i++) {
    const s = new Shapes(),
      x = (i - 1) * spacing;
    for (const k of pairs) {
      plank(s, '#ffdf76', x + k * 0.969, 0.543, 0.15, 0.084, 0.045, 2.865);
      plank(s, '#ffdf76', x, 0.543, 0.15 + k * 1.452, 1.967, 0.042, 0.081);
    }
    const mesh = s.mesh(sunlit);
    group.add(mesh);
    pointers.push(mesh);
    const dust = new Shapes();
    for (let j = 0; j < 4; j++) {
      const u = x + 0.75 * Math.cos(j * 2.1),
        y = 1.22 + 0.12 * j,
        z = Math.sin(j * 1.65);
      dust
        .add('bud', '#fffadd', u, y, z, 0.046, 0.167, 0.047)
        .add('bud', '#ffe373', u, y, z, 0.131, 0.044, 0.043);
    }
    const light = dust.mesh(sunlit);
    stars.push(light);
    group.add(light);
  }
  function draw(state, now, reduce, closeup) {
    const p = state.me.pos;
    group.visible = Math.hypot(p.x - field.x, p.z - field.z) < 49;
    if (!group.visible) return;
    const phaseNames = [];
    for (const [i, b] of gardenOf(state.me).beds.entries()) {
      const stage = phase(b, state.now),
        sig = [stage, b?.seed, b?.watered, b?.helped].join(':');
      phaseNames.push(stage);
      if (beds[i]?.sig !== sig) {
        if (beds[i]) dispose(beds[i].mesh);
        const mesh = bed(book, b, stage);
        mesh.position.x = (i - 1) * spacing;
        group.add(mesh);
        beds[i] = { mesh, sig };
      }
      stars[i].visible = stage === 'Ready';
      stars[i].position.y = reduce ? 0 : Math.sin(now * 0.003 + i) * 0.083;
      pointers[i].visible = closeup && Number(lens.dataset.bed) === i;
    }
    if (closeup && lens.dataset.growth !== phaseNames.join(','))
      lens.dataset.growth = phaseNames.join(',');
    for (const [i, bee] of bees.entries()) {
      const t = (reduce ? 1 : now * 0.001) + i * 2.76;
      bee.position.set(
        2.67 * Math.sin(t * 0.8),
        1.38 + 0.25 * Math.sin(t * 3.1),
        0.05 + Math.cos(t * 1.31) * 1.12,
      );
      bee.rotation.y = Math.cos(t * 0.8) < 0 ? Math.PI : 0;
    }
  }
  // Use one 3D context, drawing only the rectangle left free by the garden journal.
  function render(renderer) {
    const r = lens.getBoundingClientRect(),
      canvas = renderer.domElement,
      aspect = r.width / r.height;
    const w = Math.max(4.31, aspect * 2.97),
      h = w / aspect;
    camera.left = -w;
    camera.right = w;
    camera.top = h;
    camera.bottom = -h;
    camera.updateProjectionMatrix();
    camera.position.set(field.x, ledge + 8.4, field.z + 10.4);
    camera.lookAt(field.x, ledge + 0.935, field.z);
    camera.updateMatrixWorld();
    for (const [i, b] of [...lens.children].entries()) {
      aim.set(field.x + (i - 1) * spacing, ledge + 0.39, field.z + 1.74).project(camera);
      b.style.left = (aim.x + 1) * 50 + '%';
      b.style.top = Math.min(r.height - 25, ((1 - aim.y) * r.height) / 2 + 13) + 'px';
    }
    renderer.getViewport(saved);
    try {
      renderer.setViewport(r.left, canvas.clientHeight - r.bottom, r.width, r.height);
      renderer.render(scene, camera);
    } finally {
      renderer.setViewport(saved);
    }
  }
  return {
    draw,
    render,
    focused: () =>
      document.getElementById('bag').open &&
      !document.getElementById('garden').hidden &&
      !lens.hidden,
  };
}
