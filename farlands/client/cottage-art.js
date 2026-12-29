import * as T from '../vendor/three.module.js';
import { Shapes } from './shapes.js';
import { side, divider, door, bed, room, resident } from '../world/cottage.js';

const frame = '#633527',
  oak = '#b76e3b',
  parchment = '#ffe7b5',
  plaster = '#f7d7a1',
  iron = '#3c3540',
  gold = '#ffc458',
  pale = '#fff1cf',
  green = '#4b853f';
const glow = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
const box = (b, c, x, y, z, w, h, d, tilt = 0) => b.add('box', c, x, y, z, w, h, d, 0, 0, tilt);
const signs = [-1, 1];
function pane(b, lit, x, z, c) {
  box(b, frame, x, 1.48, z, 1.2, 1.29, 0.14);
  box(lit, '#ffd484', x, 1.49, z + 0.084, 1.02, 1.08, 0.036);
  box(b, oak, x, 1.48, z + 0.12, 0.063, 1.13, 0.04);
  box(b, oak, x, 1.47, z + 0.12, 1.08, 0.067, 0.04);
  for (const k of signs) {
    box(b, c, x + k * 0.694, 1.47, z + 0.04, 0.187, 1.16, 0.064);
    for (const j of signs)
      box(b, frame, x + k * 0.695, 1.47 + j * 0.415, z + 0.083, 0.183, 0.055, 0.052);
  }
  box(b, oak, x, 0.846, z + 0.116, 1.41, 0.142, 0.379);
  box(b, c, x, 0.83, z + 0.278, 1.26, 0.216, 0.2);
  for (let i = -3; i <= 3; i++) {
    const px = x + i * 0.16;
    b.add('bud', i % 2 ? green : '#7da83b', px, 1, z + 0.25, 0.18, 0.125, 0.175);
    b.add('bud', i % 2 ? '#ef6360' : '#fff2a9', px, 1.095, z + 0.295, 0.093, 0.092, 0.103);
  }
}
function sheet(tint, border) {
  const b = new Shapes();
  box(b, tint, 0, 1.037, 0, door * 2 - 0.04, 2.08, 0.114);
  for (let i = -3; i <= 3; i++) box(b, border, i * 0.22, 1.04, 0.062, 0.021, 2.03, 0.021);
  for (const y of [0.25, 1.815]) box(b, frame, 0, y, 0.082, 1.63, 0.109, 0.067);
  for (const z of [-0.11, 0.13]) {
    b.add('disc', gold, 0, 1.14, z, 0.148, 0.08, 0.15, Math.PI / 2);
    b.add('bud', iron, 0, 1.17, z * 1.36, 0.052);
    box(b, iron, 0, 1.095, z * 1.36, 0.047, 0.097, 0.055);
  }
  return b.mesh();
}
function facade(c, partition = false) {
  const group = new T.Group(),
    b = new Shapes(),
    lit = new Shapes();
  for (const k of signs) {
    const x = (k * (side + door)) / 2;
    box(b, partition ? plaster : parchment, x, 1.32, 0, side - door, 2.64, 0.136);
    box(b, oak, x, 0.272, 0.015, side - door, 0.45, 0.151);
    for (const u of [door, side - 0.045]) box(b, frame, k * u, 1.34, 0, 0.145, 2.68, 0.227);
    if (!partition) pane(b, lit, x, 0.092, c);
    else {
      for (const y of [0.36, 1.95, 2.5]) box(b, frame, x, y, 0, side - door, 0.091, 0.165);
      box(b, c, x, 1.34, 0.113, 0.65, 0.755, 0.032);
      b.add('box', gold, x, 1.34, 0.141, 0.28, 0.28, 0.027, 0, 0, 0.785);
    }
  }
  box(b, oak, 0, 2.357, 0, door * 2, 0.554, 0.159);
  box(b, frame, 0, 2.102, 0.03, 1.995, 0.144, 0.282);
  box(b, frame, 0, 2.612, 0, 5.52, 0.14, 0.235);
  if (!partition) {
    for (const k of signs) {
      const x = k * 0.95;
      box(b, iron, x, 1.86, 0.236, 0.244, 0.48, 0.228);
      box(lit, '#ffdb79', x, 1.875, 0.269, 0.257, 0.326, 0.236);
      b.add('cone', frame, x, 2.154, 0.246, 0.239, 0.225, 0.234);
    }
    box(b, oak, 0, 0.059, 0.135, 1.78, 0.114, 0.48);
    box(b, c, 0, 2.4, 0.151, 1.24, 0.315, 0.13);
    for (const x of [-0.345, 0, 0.345])
      b.add('box', gold, x, 2.397, 0.235, 0.156, 0.156, 0.038, 0, 0, 0.785);
  }
  group.add(b.mesh());
  if (lit.pos.length) group.add(lit.mesh(glow));
  const gate = sheet(c, frame);
  group.add(gate);
  return { group, gate };
}
function solidWall(color, windows) {
  const b = new Shapes(),
    lit = new Shapes(),
    g = new T.Group();
  box(b, plaster, 0, 1.323, 0, 5.38, 2.64, 0.132);
  for (const y of [0.22, 2.56]) box(b, frame, 0, y, 0, 5.45, 0.12, 0.191);
  for (const x of [-2.615, -0.84, 0.84, 2.615]) box(b, frame, x, 1.34, 0, 0.126, 2.68, 0.202);
  if (windows) for (const x of [-1.67, 1.67]) pane(b, lit, x, 0.095, color);
  g.add(b.mesh());
  if (lit.pos.length) g.add(lit.mesh(glow));
  return g;
}
function gable(c) {
  const b = new Shapes(),
    lit = new Shapes(),
    g = new T.Group();
  // Sawn edge boards, staggered tiles, a tiny circular loft window, chimney and weather finial.
  for (const k of signs) {
    const a = -k * 0.515;
    box(b, frame, 1.53 * k, 3.48, 0, 3.58, 0.16, 6.2, a);
    for (let i = 0; i < 7; i++) {
      const d = 0.234 + i * 0.45;
      box(b, c, k * d, 4.452 - d * 0.566, 0, 0.575, 0.149, 6.15, a);
      for (let j = 0; j < 8; j++)
        box(b, c, k * d, 4.495 - d * 0.566, -2.72 + j * 0.764, 0.478, 0.112, 0.724, a);
    }
    for (const z of [-3.09, 3.09]) box(b, oak, 1.54 * k, 3.598, z, 3.67, 0.187, 0.119, a);
    for (let i = 0; i < 12; i++)
      box(b, parchment, 0, 2.7 + i * 0.13, k * side, 5.45 - i * 0.45, 0.132, 0.149);
    box(b, frame, 0, 3.405, k * side, 0.158, 1.51, 0.227);
    for (const s of signs) box(b, frame, s * 0.89, 3.031, k * side, 0.092, 1.04, 0.18, s * 0.975);
  }
  b.add('pole', frame, 0, 4.522, 0, 0.13, 6.34, 0.13, Math.PI / 2);
  b.add('disc', frame, 0, 3.39, 2.85, 0.429, 0.186, 0.429, Math.PI / 2);
  lit.add('disc', '#ffc976', 0, 3.39, 2.962, 0.319, 0.045, 0.319, Math.PI / 2);
  box(b, oak, 0, 3.39, 2.997, 0.055, 0.644, 0.053);
  box(b, oak, 0, 3.39, 2.997, 0.644, 0.055, 0.053);
  box(b, '#a7563c', 1.74, 3.84, -1.508, 0.6, 1.922, 0.664);
  for (const y of [3.67, 4.12, 4.55, 4.8])
    box(b, y > 4.6 ? frame : '#df8f63', 1.74, y, -1.508, 0.69, 0.126, 0.755);
  for (const k of signs) b.add('bud', gold, 0, 4.55, 3.176 * k, 0.143);
  g.add(b.mesh(), lit.mesh(glow));
  return g;
}
function bedding(b, c) {
  const { x, z, w, d } = bed;
  box(b, frame, x, 0.263, z, w, 0.437, d);
  box(b, pale, x, 0.526, z, w, 0.185, d);
  for (const k of signs) {
    box(b, oak, x + k * 0.739, 0.497, z, 0.103, k < 0 ? 1.023 : 0.71, 1.013);
    for (const j of signs)
      b.add('bud', gold, x + k * 0.736, k < 0 ? 1.02 : 0.803, z + j * 0.391, 0.076);
  }
  b.add('oval', pale, x - 0.478, 0.675, z, 0.241, 0.155, 0.435);
  box(b, c, x + 0.171, 0.644, z, 0.997, 0.098, 0.998);
  for (const k of [-1, 0, 1])
    for (const j of signs)
      b.add(
        'box',
        k ? gold : plaster,
        x + 0.171 + 0.29 * k,
        0.701,
        z + j * 0.218,
        0.18,
        0.024,
        0.18,
        0,
        0.785,
      );
  box(b, pale, x - 0.299, 0.703, z, 0.09, 0.088, 0.998);
}
export function cottageModel(book, row) {
  const c = book.workshop.paints[row.cottage.roof],
    g = new T.Group(),
    roof = gable(c);
  const front = facade(c),
    inner = facade(c, true),
    back = solidWall(c, false),
    left = solidWall(c, true),
    right = solidWall(c, true);
  front.group.position.z = side;
  inner.group.position.z = divider;
  back.position.z = -side;
  back.rotation.y = Math.PI;
  left.position.x = -side;
  left.rotation.y = -Math.PI / 2;
  right.position.x = side;
  right.rotation.y = Math.PI / 2;
  const isResident = resident(row);
  front.gate.visible = !isResident && !row.cottage.front;
  inner.gate.visible = !isResident && !row.cottage.bedroom;
  const floor = new Shapes();
  bedding(floor, c);
  // Low sill shows where one room ends even when the tall partition is cut away.
  for (const k of signs)
    box(floor, frame, (k * (side + door)) / 2, 0.121, divider, side - door, 0.216, 0.146);
  box(floor, c, 0, 0.088, -1.65, 1.12, 0.041, 1.15);
  for (const x of [-0.41, 0.41]) box(floor, gold, x, 0.116, -1.65, 0.048, 0.025, 1.09);
  floor.add('box', pale, 0, 0.119, -1.65, 0.39, 0.025, 0.39, 0, Math.PI / 4);

  for (let i = 0; i < 18; i++)
    box(floor, i % 2 ? '#c18a58' : '#d59c63', 0, 0.007, (i - 8.5) * 0.294, 5.33, 0.046, 0.288);
  for (const z of [-0.415, 2.24]) box(floor, c, 0, 0.084, z, 1.244, 0.048, 0.207);
  g.add(roof, back, left, right, front.group, inner.group, floor.mesh());
  // Cut only the faces between the camera and the avatar. Walls keep their collision.
  function cut(sideX, sideZ, inRear, showAll = false) {
    roof.visible = false;
    front.group.visible = sideZ < side && !showAll;
    back.visible = sideZ > -side;
    left.visible = sideX > -side;
    right.visible = sideX < side && !showAll;
    inner.group.visible = !showAll && (inRear ? sideZ < divider : sideZ > divider);
  }
  g.userData.preview = () => cut(5, 6, false, true);
  g.userData.view = (lot, p, cam, first) => {
    const section = room(lot, p);
    const z = (p.z - lot.z) * lot.face,
      x = (p.x - lot.x) * lot.face;
    const threshold = Math.abs(x) < 1.12 && Math.abs(z - side) < 0.48 && !front.gate.visible;
    if (!first && (section || threshold))
      cut((cam.x - lot.x) * lot.face, (cam.z - lot.z) * lot.face, section === 'bedroom');
    else for (const o of [roof, front.group, inner.group, back, left, right]) o.visible = true;
  };
  return g;
}
