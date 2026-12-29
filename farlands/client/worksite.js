import * as T from '../vendor/three.module.js';
import { cottageModel } from './cottage-art.js';
import { Shapes, dispose } from './shapes.js';
import { height } from '../world/terrain.js';
import { cellAt, projectedCell } from '../world/street.js';

const beam = '#683825',
  honey = '#d89a53',
  oak = '#995430',
  brass = '#ffc657',
  iron = '#3f3943',
  paper = '#ffe4ab',
  leaf = '#388054';
const signs = [-1, 1],
  lit = new T.MeshBasicMaterial({ vertexColors: true });
const box = (b, c, x, y, z, w, h, d, tilt = 0) => b.add('box', c, x, y, z, w, h, d, 0, 0, tilt);
function planter(b, c, y, z) {
  box(b, c, 0, y, z, 1.19, 0.35, 0.48);
  box(b, beam, 0, y + 0.18, z, 1.24, 0.06, 0.53);
  for (let i = -3; i <= 3; i++) {
    b.add('bud', i % 2 ? leaf : '#85b448', i * 0.157, y + 0.28, z, 0.19, 0.17, 0.2);
    b.add(
      'bud',
      i % 2 ? '#f1685b' : '#ffcf60',
      i * 0.157,
      y + 0.424,
      z + 0.046,
      0.085,
      0.115,
      0.086,
    );
  }
}
function piece(spec, color) {
  const b = new Shapes(),
    glow = new Shapes();
  if (spec.edge) {
    const z = -0.76;
    for (const k of signs) {
      box(b, beam, k * 0.775, 1.16, z, 0.146, 2.32, 0.14);
      box(b, brass, k * 0.775, 2.06, z, 0.158, 0.095, 0.15);
    }
    box(b, color, 0, 2.217, z, 1.72, 0.178, 0.252);
    box(b, honey, 0, 2.329, z, 1.78, 0.064, 0.27);
    for (let i = 0; i < (spec.form === 'window' ? 4 : 11); i++)
      box(b, i % 2 ? paper : '#f2d39f', 0, 0.159 + i * 0.183, z, 1.49, 0.18, 0.107);
    box(b, beam, 0, 0.128, z, 1.67, 0.143, 0.162);
    if (spec.form === 'wall') {
      box(b, color, 0, 1.03, z + 0.09, 0.112, 2.21, 0.084, -0.638);
      box(b, beam, 0, 1.987, z, 1.6, 0.147, 0.168);
    } else {
      box(b, oak, 0, 0.884, z, 1.64, 0.127, 0.307);
      for (const y of [1.513, 2.093]) box(b, color, 0, y, z, 1.55, 0.075, 0.143);
      for (const x of [-0.46, 0, 0.46]) box(b, color, x, 1.48, z, 0.067, 1.17, 0.129);
      planter(b, color, 0.782, z + 0.258);
      for (let j = -3; j <= 3; j++)
        b.add('box', j % 2 ? color : paper, j * 0.233, 2.162, z + 0.145, 0.23, 0.075, 0.512, 0.285);
    }
  }
  if (spec.form === 'stove') {
    box(b, iron, 0, 0.54, 0, 1, 0.93, 0.79);
    for (let i = 0; i < 5; i++) {
      const y = 0.19 + i * 0.177;
      for (const k of signs) box(b, i % 2 ? '#c46c43' : color, k * 0.398, y, 0, 0.265, 0.165, 0.83);
      if (!i || i >= 4) box(b, oak, 0, y, 0, 0.62, 0.165, 0.836);
    }
    for (const k of [-1, 0, 1])
      glow.add(
        'cone',
        k ? '#ff7929' : '#ffdc65',
        k * 0.116,
        0.445,
        0.41,
        0.114,
        k ? 0.27 : 0.4,
        0.057,
        0,
        0,
        0.23 * k,
      );
    box(b, iron, 0, 1.057, 0, 1.14, 0.115, 0.938);
    box(b, brass, 0, 1.042, 0.478, 1.126, 0.04, 0.043);
    b.add('pole', iron, -0.323, 1.515, -0.25, 0.116, 0.94, 0.116)
      .add('pole', brass, -0.323, 1.903, -0.25, 0.136, 0.086, 0.136)
      .add('oval', color, 0.117, 1.268, 0.08, 0.321, 0.229, 0.317)
      .add('disc', iron, 0.117, 1.413, 0.08, 0.31, 0.066, 0.308)
      .add('bud', brass, 0.117, 1.485, 0.08, 0.074);
  }
  if (spec.form === 'bench') {
    for (const k of signs) {
      box(b, beam, k * 0.499, 0.522, -0.195, 0.093, 1.04, 0.088);
      box(b, oak, k * 0.499, 0.255, 0.2, 0.103, 0.493, 0.114);
    }
    for (const y of [0.742, 0.947]) box(b, color, 0, y, -0.223, 1.325, 0.163, 0.072);
    for (const z of [-0.187, 0, 0.187]) box(b, honey, 0, 0.518, z, 1.36, 0.106, 0.175);
    b.add('oval', color, 0.377, 0.631, 0.062, 0.251, 0.096, 0.26);
  }
  if (spec.form === 'box') planter(b, color, 0.248, 0);
  if (spec.form === 'rug') {
    box(b, color, 0, 0.078, 0, 1.43, 0.017, 1.42);
    for (const k of signs) box(b, paper, 0, 0.093, 0.574 * k, 1.43, 0.02, 0.069);
    b.add('box', brass, 0, 0.1, 0, 0.463, 0.021, 0.463, 0, 0.785).add(
      'box',
      color,
      0,
      0.119,
      0,
      0.301,
      0.023,
      0.301,
      0,
      0.785,
    );
  }
  if (spec.form === 'lamp') {
    b.add('pole', beam, 0, 1, 0, 0.076, 2, 0.076).add(
      'skirt',
      color,
      0,
      0.27,
      0,
      0.229,
      0.452,
      0.226,
    );
    for (const y of [1.67, 2.14]) b.add('pole', brass, 0, y, 0, 0.236, 0.094, 0.236);
    glow.add('pole', '#ffe28d', 0, 1.91, 0, 0.175, 0.403, 0.175);
    b.add('cone', color, 0, 2.335, 0, 0.354, 0.348, 0.354).add('bud', brass, 0, 2.545, 0, 0.083);
  }
  const mesh = b.mesh();
  if (glow.pos.length) mesh.add(glow.mesh(lit));
  return mesh;
}
export function model(book, row, cell = -1) {
  const base = new Shapes(),
    g = new T.Group(),
    { paints, parts } = book.workshop;
  box(base, '#88aa60', 0, -0.076, 0, 5.32, 0.166, 5.32);
  for (let i = 0; i < 9; i++) {
    const { x, z } = cellAt(i),
      tile = row.tiles[i];
    if (tile) {
      box(base, beam, x, 0.024, z, 1.69, 0.048, 1.69);
      for (let n = -2; n <= 2; n++)
        box(
          base,
          n === -2 ? paints[tile.base] : n % 2 ? honey : '#edba79',
          x,
          0.052,
          z + n * 0.331,
          1.66,
          0.035,
          0.319,
        );
      if (tile.piece) {
        const { part, turn, dye } = tile.piece,
          m = piece(parts[part], paints[dye]);
        m.position.set(x, 0, z);
        m.rotation.y = (-turn * Math.PI) / 2;
        g.add(m);
      }
    } else box(base, '#98bd74', x, 0.017, z, 1.634, 0.01, 1.632);
    if (i === cell) {
      for (const k of signs) {
        box(base, '#ffd343', x, 0.138, z + k * 0.802, 1.663, 0.077, 0.074);
        box(base, '#ffd343', x + k * 0.802, 0.138, z, 0.077, 0.077, 1.663);
      }
    }
  }
  for (const x of [-2.59, 2.59])
    for (const z of [-2.59, 2.59]) {
      box(base, oak, x, 0.221, z, 0.119, 0.54, 0.12);
      box(base, paper, x, 0.516, z, 0.162, 0.074, 0.166);
    }
  // A small street-facing deed plaque. Its seal changes when guests can use the tools.
  if (cell < 0) {
    const c = row.name ? (row.open ? '#248975' : '#3e6179') : oak;
    box(base, beam, -2.18, 0.54, 2.6, 0.109, 1.18, 0.117);
    box(base, c, -2.18, 1.054, 2.616, 0.778, 0.489, 0.091);
    box(base, honey, -2.18, 1.321, 2.616, 0.881, 0.081, 0.136);
    if (row.name) base.add('disc', brass, -2.18, 1.06, 2.677, 0.131, 0.046, 0.131, 1.571);
    else for (const k of signs) box(base, paper, -2.18, 1.052, 2.68, 0.067, 0.302, 0.03, k * 0.785);
  } else box(base, '#e4c28b', 0, -0.001, 2.903, 5.277, 0.089, 0.509);
  if (row.cottage) {
    const cottage = cottageModel(book, row);
    g.userData.cottage = cottage;
    g.add(cottage);
  }
  g.add(base.mesh());
  return g;
}
// World and isolated drawing desk use the same geometry, never the same objects.
export function streetView(book, scene, renderer) {
  const live = new Map(),
    stage = new T.Scene(),
    cam = new T.OrthographicCamera(-4.38, 4.38, 3.4, -3.4, 0.1, 30);
  stage.background = new T.Color('#b3d6c2');
  const light = new T.DirectionalLight(0xffedd4, 2.23);
  light.position.set(-4, 9, 5);
  stage.add(light, new T.HemisphereLight(0xfff8e6, 0xebd7bb, 1.76));
  cam.position.set(3, 8, 10);
  cam.lookAt(0, 0.6, 0);
  let request,
    serial = 0;
  cam.updateMatrixWorld();
  const points = Array.from({ length: 9 }, (_, i) => {
    const { x, z } = cellAt(i);
    const p = new T.Vector3(x, 0.06, z).project(cam);
    return { x: (1 + p.x) / 2, y: (1 - p.y) / 2 };
  });
  function preview(canvas, plot, cell, pick, display = 'cut') {
    canvas.dataset.requested = String(++serial);
    request = { canvas, plot, cell, display };
    canvas.onclick =
      cell < 0
        ? null
        : (e) => {
            const rect = canvas.getBoundingClientRect();
            const scale = Math.min(rect.width / canvas.width, rect.height / canvas.height);
            const x = 0.5 + (e.clientX - rect.x - rect.width / 2) / (canvas.width * scale),
              y = 0.5 + (e.clientY - rect.y - rect.height / 2) / (canvas.height * scale);
            const id = projectedCell(points, { x, y });
            if (id >= 0) pick(id);
          };
  }
  function paint() {
    if (!request) return;
    const { canvas, plot, cell, display } = request;
    request = null;
    if (!canvas.offsetWidth) return;
    const m = model(book, plot, cell);
    const exterior = display === 'roof';
    if (plot.cottage && !exterior) m.userData.cottage.userData.preview();
    cam.zoom = exterior ? 0.777 : display === 'inside' ? 0.91 : 1;
    cam.updateProjectionMatrix();
    if (exterior) m.position.y = -1.05;
    else if (display === 'inside') m.position.y = -0.28;
    stage.add(m);
    const source = renderer.domElement,
      prev = renderer.getViewport(new T.Vector4()),
      dpr = renderer.getPixelRatio();
    const w = Math.min(580, source.width, Math.floor(source.height * 1.29)),
      h = Math.floor(w / 1.29);
    try {
      renderer.setViewport(0, 0, w / dpr, h / dpr);
      renderer.render(stage, cam);
      canvas
        .getContext('2d')
        .drawImage(source, 0, source.height - h, w, h, 0, 0, canvas.width, canvas.height);
      canvas.dataset.painted = String(serial);
    } finally {
      renderer.setViewport(prev);
      dispose(m);
    }
  }
  function draw(plots, pos, camera, first) {
    for (const lot of book.workshop.lots) {
      const { x, z, id } = lot,
        row = plots[id],
        prev = live.get(id);
      const visible = row?.tiles && Math.hypot(x - pos.x, z - pos.z) < 50;
      if (
        prev &&
        (!visible || prev.rev !== row.rev || prev.key !== row.key || prev.mine !== row.mine)
      ) {
        dispose(prev.mesh);
        live.delete(id);
      }
      if (visible && !live.has(id)) {
        const mesh = model(book, row);
        mesh.position.set(x, height(x, z), z);
        mesh.rotation.y = lot.face < 0 ? Math.PI : 0;
        scene.add(mesh);
        live.set(id, { mesh, rev: row.rev, claimed: !!row.name, key: row.key, mine: row.mine });
      }
      live.get(id)?.mesh.userData.cottage?.userData.view(lot, pos, camera, first);
    }
    paint();
    let n = 0;
    for (const e of live.values()) if (e.claimed) n++;
    return n;
  }
  return { draw, preview };
}
