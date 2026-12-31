// One north-up survey, shared by the field compass and the full-screen chart.
// All marks, from the wild trees to the planks at Stillwater, use world metres.
import { basin, walls } from '../world/starfall.js';
import { height, lane, random, mill } from '../world/terrain.js';
import { pond, piers } from '../content/stillwater.js';
import { project, facing } from './chart.js';
const tau = Math.PI * 2,
  cream = '#fff4d5';
function dot(c, x, y, r, paint, ry = r) {
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, tau);
  c.fillStyle = paint;
  c.fill();
}
function stroke(c, ink, w) {
  c.lineWidth = w;
  c.strokeStyle = ink;
  c.stroke();
}
function line(c, pts, color, width) {
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  stroke(c, color, width);
}
function area(c, pts, ink) {
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = ink;
  c.fill();
}
function rect(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function ring(c, x, y, r, ink, width) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  stroke(c, ink, width);
}
function imprint(c, art, i, x, y, size) {
  if (!art) return;
  c.drawImage(
    art,
    (i % 4) * 256,
    Math.floor(i / 4) * 256,
    256,
    256,
    x - size / 2,
    y - size / 2,
    size,
    size,
  );
}
function land(book, world, grass, art) {
  const r = book.region.radius,
    side = r + 1,
    px = 8;
  const paper = document.createElement('canvas');
  paper.width = paper.height = 2 * side * px;
  const c = paper.getContext('2d', { willReadFrequently: true }),
    rand = random(71, 6, 380);
  c.setTransform(px, 0, 0, px, px * side, px * side);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, 0, r, 0, tau);
  c.clip();
  // Hill tint and slope light share the actual elevation lattice. The higher
  // shelves take sun; the hollows carry a blue-green wash.
  const grid = document.createElement('canvas'),
    n = 2 * side;
  grid.width = grid.height = n;
  const g = grid.getContext('2d'),
    im = g.createImageData(n, n),
    z = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) z[j * n + i] = height(i - side, j - side);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i,
        h = z[a],
        x = i - side,
        y = j - side;
      const sun = ((z[a + 1] ?? h) - (z[a - 1] ?? h) + (z[a + n] ?? h) - (z[a - n] ?? h)) * 30;
      const tone = Math.min(
        1,
        Math.max(
          0,
          0.39 +
            h * 0.063 +
            0.14 * Math.cos(x * 0.32 + y * 0.14) +
            0.085 * Math.sin(x * 0.43 - y * 0.57) +
            0.24 * Math.exp(-(x * x + y * y) / 570),
        ),
      );
      const wash = sun + rand() * 7 - 3;
      im.data.set(
        [102 + tone * 115 + wash, 162 + tone * 54 + wash * 0.82, 118 + tone * 8 + wash * 0.63, 255],
        a * 4,
      );
    }
  g.putImageData(im, 0, 0);
  c.drawImage(grid, -side, -side, n, n);
  if (grass) {
    c.save();
    c.globalAlpha = 0.42;
    // Reflect neighboring meadow tiles to meet at the same brush edge.
    for (let i = -2; i < 2; i++)
      for (let j = -3; j < 3; j++) {
        c.save();
        c.translate((i + 0.5) * 72, (j + 0.5) * 48);
        c.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1);
        c.drawImage(grass, -36, -24, 72, 48);
        c.restore();
      }
    c.restore();
  }
  // Fine contours stop at the valley floor rather than cutting through buildings.
  c.beginPath();
  for (let j = 1; j < n - 2; j++)
    for (let i = 1; i < n - 2; i++) {
      const x = i - side,
        y = j - side;
      if (Math.hypot(x, y) < 18) continue;
      const a = j * n + i,
        h = [z[a], z[a + 1], z[a + n + 1], z[a + n]],
        base = Math.ceil(Math.min(...h) / 0.76) * 0.76;
      if (base > Math.max(...h)) continue;
      const pts = [
        [x, y],
        [x + 1, y],
        [x + 1, y + 1],
        [x, y + 1],
      ];
      let move = true;
      for (let k = 0; k < 4; k++) {
        const t = (k + 1) % 4;
        if (h[k] < base === h[t] < base) continue;
        const f = (base - h[k]) / (h[t] - h[k]);
        const u = pts[k][0] * (1 - f) + pts[t][0] * f,
          v = pts[k][1] * (1 - f) + pts[t][1] * f;
        if (move) c.moveTo(u, v);
        else c.lineTo(u, v);
        move = !move;
      }
    }
  stroke(c, '#275a4829', 0.11);
  for (let i = 0; i < 750; i++) {
    const x = rand() * 2 * r - r,
      y = rand() * 2 * r - r;
    dot(c, x, y, 0.13 + rand() * 0.76, i % 3 ? '#fff7b937' : '#38795122', 0.068 + rand() * 0.093);
  }
  const forest = [...world.chunks.values()]
    .flatMap((chunk) => chunk.trees)
    .filter((t) => Math.hypot(t.x, t.z) < r + 2)
    .sort((a, b) => a.z - b.z);
  for (const t of forest) dot(c, t.x, t.z, t.scale * 2.05, '#1e6e4b24', t.scale * 1.56);
  for (const t of forest)
    dot(c, t.x + 0.4, t.z + 0.18, t.scale * 1.37, '#17432b4d', t.scale * 0.77);
  if (art)
    for (let i = 0; i < 480; i++) {
      const x = rand() * r * 2 - r,
        z = rand() * r * 2 - r;
      if (
        Math.abs(x - lane(z)) < 2.5 ||
        Math.hypot(x, z) < 17 ||
        (z < 10 && z > -6 && x > 0 && x < 51)
      )
        continue;
      imprint(c, art, 10 + (i % 6 === 0 ? 1 : 0), x, z, 1.2 + rand() * 1.4);
    }
  // Sunlit cart tracks follow the same curve and straight east street as the 3D path.
  const tracks = [
    Array.from({ length: 2 * r + 1 }, (_, i) => [lane(i - r), i - r]),
    [
      [lane(2.5), 2.5],
      [50.9, 2.5],
    ],
  ];
  for (const [ink, width] of [
    ['#945f37a8', 2.85],
    ['#cc9654', 2.59],
    ['#ffdda0', 2.15],
    ['#edbf82', 0.51],
  ])
    for (const pts of tracks) line(c, pts, ink, width);
  for (const b of book.buildings) {
    const y = b.z + b.d / 2;
    line(
      c,
      [
        [b.x, y],
        [b.x, y + 1.6],
        [lane(y + 2), y + 2],
      ],
      '#f3d282',
      1.1,
    );
  }
  for (const s of world.sites) {
    dot(c, s.x, s.z, 0.63, '#397447');
    dot(c, s.x - 0.15, s.z - 0.16, 0.44, '#9dbb50');
    dot(c, s.x + 0.18, s.z - 0.15, 0.21, book.items[book.plants[s.kind].item].color);
  }
  const { x, z: y, r: lake } = pond;
  const water = c.createRadialGradient(x - 1, y + 1, 1, x, y, lake);
  water.addColorStop(0, '#286d87');
  water.addColorStop(0.6, '#2e9baf');
  water.addColorStop(0.92, '#51c6be');
  water.addColorStop(1, '#abe4c0');
  dot(c, x, y, lake + 0.6, '#dac68b');
  dot(c, x, y, lake + 0.28, '#fff2c7');
  dot(c, x, y, lake, water);
  for (let i = 0; i < 70; i++) {
    const d = lake * Math.sqrt(rand()) * 0.92,
      a = rand() * tau,
      u = x + Math.sin(a) * d,
      v = y + Math.cos(a) * d;
    dot(c, u, v, 0.14 + rand() * 0.52, '#e6fff480', 0.07);
    if (d > 6.3 && i % 2) {
      dot(c, u, v, 0.4, '#619854', 0.26);
      dot(c, u - 0.14, v - 0.1, 0.13, '#ffc4bb');
    }
  }
  ring(c, 0, 0, r - 0.6, '#fff2b0b0', 0.23);
  c.setLineDash([1.7, 0.72]);
  ring(c, 0, 0, r - 1.11, '#325b50c9', 0.19);
  c.setLineDash([]);
  return { paper, side, forest };
}
function house(c, x, z, w, d, roof) {
  c.save();
  c.translate(x, z);
  const a = w / 2,
    b = d / 2;
  rect(c, -a + 0.23, -b + 0.34, w + 0.42, d + 0.47, '#4a392d55');
  rect(c, -a, -b, w, d, '#693f30');
  rect(c, -a + 0.13, -b + 0.16, w - 0.26, d - 0.43, roof);
  area(
    c,
    [
      [-a + 0.14, -b + 0.13],
      [a - 0.14, -b + 0.13],
      [a * 0.62, -0.1],
      [-a * 0.62, -0.1],
    ],
    '#fff4bc62',
  );
  area(
    c,
    [
      [a - 0.14, -b + 0.13],
      [a - 0.14, b - 0.2],
      [a * 0.62, -0.1],
    ],
    '#2c1e275c',
  );
  area(
    c,
    [
      [-a + 0.14, -b + 0.13],
      [-a * 0.62, -0.1],
      [-a + 0.14, b - 0.2],
    ],
    '#fff0ae36',
  );
  rect(c, -a * 0.64, -0.24, 1.28 * a, 0.25, '#fff2c1');
  rect(c, -0.8, b - 0.36, 1.6, 0.54, '#ffedb3');
  rect(c, a * 0.48, -b * 0.82, 0.72, 0.92, '#774231');
  rect(c, a * 0.42, -b * 0.82, 0.74, 0.66, '#ffebbc');
  c.restore();
}
// Paint the inset directly at the current zoom so the stepped cut remains crisp.
function quarryRelief(c, pit) {
  const q = basin;
  if (pit) c.drawImage(pit, q.x - 1.28 * q.w, q.z - 1.28 * q.d, q.w * 2.56, q.d * 2.56);
  else
    for (const [r, color] of [
      [1.13, '#ad8c82'],
      [1, '#746487'],
      [0.84, '#b5a1b2'],
    ])
      dot(c, q.x, q.z, q.w * r, color, q.d * r);
  for (const [x, z, r] of walls.slice(0, 6)) {
    dot(c, x, z, r, '#554665', r * 0.82);
    dot(c, x - 0.21, z - 0.26, r * 0.79, '#9285a3', r * 0.56);
  }
  for (let i = 0; i < 14; i++)
    line(
      c,
      [
        [-7.85, 26 + i * 0.64],
        [-6.55, 26 + i * 0.64],
      ],
      '#886245',
      0.24,
    );
  for (const x of [-7.6, -6.8])
    line(
      c,
      [
        [x, 26],
        [x, 34.4],
      ],
      '#504059',
      0.13,
    );
  area(
    c,
    [
      [-9.35, 27.2],
      [-8.95, 25.33],
      [-7.45, 24.93],
      [-5.98, 25.53],
      [-5.62, 27.2],
    ],
    '#594761',
  );
  rect(c, -8.54, 25.94, 2.15, 1.28, '#252342');
  line(
    c,
    [
      [-8.6, 27.3],
      [-8.6, 25.89],
      [-6.3, 25.89],
      [-6.3, 27.3],
    ],
    '#d39154',
    0.25,
  );
  for (const x of [-8.6, -6.3]) dot(c, x, 26.18, 0.19, '#ffe295');
}
function details(c, book, plots, art) {
  for (const s of piers) {
    c.save();
    c.translate(s.x, s.z);
    c.rotate(Math.atan2(s.dx, -s.dz));
    rect(c, -1.58, -1.56, 3.16, 5.07, '#643f33');
    for (let j = 0; j < 13; j++)
      rect(c, -1.5, -1.48 + j * 0.38, 3, 0.327, j % 2 ? '#da965c' : '#edb575');
    for (const y of [-1.27, 1, 3.2])
      for (const x of [-1.44, 1.44]) {
        dot(c, x, y, 0.25, '#654439');
        dot(c, x, y, 0.15, cream);
      }
    c.restore();
  }
  for (const l of book.workshop.lots) {
    const lot = plots[l.id];
    c.save();
    c.translate(l.x, l.z);
    c.scale(l.face, l.face);
    if (lot?.name) {
      rect(c, -2.8, -2.8, 5.6, 5.6, '#77633677');
      rect(c, -2.62, -2.62, 5.24, 5.24, '#e6ce8d');
      if (lot.cottage)
        house(c, 0, 0, 5.4, 5.4, book.workshop.paints[lot.cottage.roof] || '#a95539');
      else
        for (let i = 0; i < 9; i++) {
          const tile = lot.tiles?.[i];
          if (tile)
            rect(
              c,
              ((i % 3) - 1) * 1.7 - 0.79,
              (Math.floor(i / 3) - 1) * 1.7 - 0.79,
              1.58,
              1.58,
              book.workshop.paints[tile.base] || '#926039',
            );
        }
    } else {
      rect(c, -2.5, -2.5, 5, 5, '#f4cc8544');
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          const pts = [
            [x * 1.18, z * 2.5],
            [x * 2.5, z * 2.5],
            [x * 2.5, z * 1.18],
          ];
          line(c, pts, '#765632a8', 0.29);
          line(c, pts, '#ffdea2', 0.14);
          dot(c, x * 2.5, z * 2.5, 0.22, '#865937');
        }
      imprint(c, art, 10, -1.65, -2.1, 2.1);
      rect(c, -0.1, 1.11, 0.2, 1.26, '#6b4b33');
      rect(c, -0.83, 0.74, 1.66, 1, '#77472b');
      rect(c, -0.7, 0.88, 1.4, 0.66, '#f8dfa1');
    }
    rect(c, -0.62, 2.73, 1.24, 1.21, '#eed599');
    c.restore();
    if (lot?.name) imprint(c, art, lot.cottage ? 14 : 15, l.x, l.z - 0.4, 5.75);
  }
  for (const b of book.buildings) {
    if (art) {
      dot(c, b.x + 0.4, b.z + 0.28, b.w * 0.57, '#402d285f', b.d * 0.45);
      imprint(c, art, b.id === 'inn' ? 1 : 2, b.x, b.z - 0.65, b.w * 1.25);
      rect(c, b.x - 0.7, b.z + b.d / 2 - 0.28, 1.4, 0.52, '#ffe2a8');
    } else house(c, b.x, b.z, b.w, b.d, b.roof);
  }
  for (const s of book.stations) {
    if (s.kind === 'vein') {
      const rock = book.items[book.quarry.seams[s.id].rough];
      dot(c, s.x, s.z, 1.65, '#594766', 1.2);
      for (const i of [-1, 1, 0]) {
        const x = s.x + i * 0.87,
          z = s.z + Math.abs(i) * 0.4;
        area(
          c,
          [
            [x - 0.59, z - 0.3],
            [x, z - 2.1],
            [x + 0.58, z - 0.3],
            [x, z + 0.76],
          ],
          rock.color,
        );
        area(
          c,
          [
            [x - 0.59, z - 0.3],
            [x, z - 2.1],
            [x, z + 0.76],
          ],
          '#ffffff8c',
        );
      }
    }
    if (s.kind === 'lapidary') house(c, s.x, s.z, s.w, s.d, '#435274');
    if (s.kind === 'garden') {
      rect(c, s.x - s.w / 2, s.z - s.d / 2, s.w, s.d, '#f6c479');
      for (let i = -1; i <= 1; i++) {
        const x = s.x + i * 2.22;
        rect(c, x - 0.98, s.z - 1.42, 1.96, 2.84, '#80452b');
        for (const z of [-1, 0, 1])
          for (const offset of [-0.43, 0.43]) {
            dot(c, x + offset, s.z + z, 0.36, '#76ad4e');
            dot(
              c,
              x + offset - 0.05,
              s.z + z - 0.1,
              0.17,
              ['#ef6556', '#ffbb5c', '#83d6b1'][i + 1],
            );
          }
      }
    }
    if (art && ['market', 'fire', 'well'].includes(s.kind)) {
      const size = s.kind === 'market' ? 4.6 : s.kind === 'well' ? 3.2 : 2.4;
      dot(c, s.x + 0.2, s.z + 0.14, size * 0.47, '#3f35224a', size * 0.26);
      imprint(
        c,
        art,
        s.kind === 'market' ? 3 : s.kind === 'well' ? 12 : 13,
        s.x,
        s.z - size * 0.12,
        size,
      );
      continue;
    }
    if (s.kind === 'market') {
      rect(c, s.x - 1.93, s.z - 1.12, 3.86, 2.46, '#78462c');
      for (let j = 0; j < 7; j++)
        rect(c, s.x - 1.82 + 0.52 * j, s.z - 1, 0.5, 2.05, j % 2 ? '#fff2c8' : '#cf6041');
    }
    if (s.kind === 'fire' || s.kind === 'well') {
      dot(c, s.x, s.z, s.r + 0.18, '#795934');
      dot(c, s.x, s.z, s.r, '#f6dcac');
      dot(c, s.x, s.z, s.r * 0.68, s.kind === 'well' ? '#2d88a8' : '#ec7937');
    }
  }
  const { x, z, r } = mill;
  if (art) {
    dot(c, x + 0.48, z + 0.46, r * 1.14, '#58442c60', r * 0.76);
    imprint(c, art, 0, x, z - 1.62, 8.8);
    return;
  }
  dot(c, x + 0.5, z + 0.62, r, '#59442766');
  dot(c, x, z, r, '#fff2cc');
  dot(c, x, z, r * 0.89, '#ad4b36');
  c.save();
  c.translate(x, z);
  c.rotate(0.57);
  for (let i = 0; i < 4; i++) {
    rect(c, -0.15, -4, 0.33, 4, '#734333');
    rect(c, -0.96, -4, 0.83, 3.05, '#fff2c8');
    c.rotate(Math.PI / 2);
  }
  c.restore();
  dot(c, x, z, 0.54, '#72472c');
  dot(c, x, z, 0.31, '#f6ce72');
}
export function relief(book, world, changed) {
  let page, grass, art, water, pit;
  const load = async (file) => {
    const img = new Image();
    img.src = new URL(file, import.meta.url).href;
    await img.decode();
    return img;
  };
  load('./pit.webp')
    .then((tile) => {
      pit = tile;
      changed();
    })
    .catch(() => {});
  Promise.all([load('./meadow.webp'), load('./woodcuts.webp'), load('./shallows.webp')])
    .then(([tile, sheet, lake]) => {
      grass = tile;
      art = sheet;
      water = lake;
      page = null;
      changed();
    })
    .catch(() => {}); // The route and base map stay usable even with missing illustrations.
  return (canvas, v, state, mini = false) => {
    page ??= land(book, world, grass, art);
    const d = mini ? 1.5 : Math.min(1.75, Math.max(1, devicePixelRatio), 2300 / Math.max(v.w, v.h));
    const width = Math.round(v.w * d),
      h = Math.round(v.h * d);
    if (canvas.width !== width || canvas.height !== h) {
      canvas.width = width;
      canvas.height = h;
    }
    const c = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    c.setTransform(width / v.w, 0, 0, h / v.h, 0, 0);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    rect(c, 0, 0, v.w, v.h, '#213f43');
    c.save();
    c.translate(v.w / 2 - v.x * v.k, v.h / 2 - v.z * v.k);
    c.scale(v.k, v.k);
    if (!mini) {
      for (let i = -400; i <= 400; i += 12) {
        line(
          c,
          [
            [i, -400],
            [i, 400],
          ],
          '#d4e3a913',
          0.085,
        );
        line(
          c,
          [
            [-400, i],
            [400, i],
          ],
          '#d4e3a913',
          0.085,
        );
      }
      for (const n of [1.015, 1.07, 1.25]) ring(c, 0, 0, book.region.radius * n, '#ffecb938', 0.3);
    }
    const { side, paper, forest } = page;
    c.drawImage(paper, -side, -side, 2 * side, 2 * side);
    c.beginPath();
    c.arc(0, 0, book.region.radius, 0, tau);
    c.clip();
    const halfW = v.w / (2 * v.k) + 4,
      halfH = v.h / (2 * v.k) + 4;
    for (const t of forest) {
      if (Math.abs(t.x - v.x) > halfW || Math.abs(t.z - v.z) > halfH) continue;
      if (!art || v.k < 2) {
        dot(c, t.x, t.z, t.scale, '#428150');
        continue;
      }
      const id =
        t.tone < 0.14
          ? 4
          : t.tone < 0.38
            ? 7
            : t.tone < 0.67
              ? 5
              : t.tone < 0.78
                ? 6
                : t.tone < 0.9
                  ? 8
                  : 9;
      imprint(c, art, id, t.x, t.z - 0.61 * t.scale, t.scale * (id === 4 ? 4 : 3.4));
    }
    if (water) {
      const a = pond.r * 1.27;
      c.drawImage(water, pond.x - a, pond.z - a, 2 * a, 2 * a);
    }
    quarryRelief(c, pit);
    details(c, book, state.plots, art);
    c.restore();
    return c;
  };
}
export function ribbon(c, v, pts, mini = false) {
  if (pts.length < 2) return;
  const path = pts.map((s) => {
    const p = project(v, s);
    return [p.x, p.y];
  });
  c.save();
  line(c, path, '#58391dec', mini ? 4 : 7);
  line(c, path, '#ffb837', mini ? 2.6 : 4.5);
  c.setLineDash([1, mini ? 5 : 9]);
  line(c, path, '#fff9d8', mini ? 2 : 3.4);
  c.restore();
}
export function compass(c, v, pos, yaw, mini = false) {
  const p = project(v, pos),
    dir = facing(yaw);
  c.save();
  c.translate(p.x, p.y);
  c.rotate(Math.atan2(dir.x, -dir.z));
  const size = mini ? 9 : 15,
    spread = mini ? 43 : 76;
  const fan = c.createRadialGradient(0, 0, 0, 0, 0, spread);
  fan.addColorStop(0, '#e1fbffcc');
  fan.addColorStop(1, '#fffde800');
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, spread, -2.17, -0.97);
  c.closePath();
  c.fillStyle = fan;
  c.fill();
  c.scale(size, size);
  c.shadowColor = '#102e44';
  c.shadowBlur = 4;
  area(
    c,
    [
      [0, -1.32],
      [0.84, 0.96],
      [0, 0.61],
      [-0.84, 0.96],
    ],
    cream,
  );
  stroke(c, '#153b5c', 0.13);
  c.shadowBlur = 0;
  area(
    c,
    [
      [0, -0.85],
      [0.54, 0.67],
      [0, 0.38],
      [-0.54, 0.67],
    ],
    '#1266bb',
  );
  area(
    c,
    [
      [0, -0.85],
      [0, 0.38],
      [-0.54, 0.67],
    ],
    '#35caf3',
  );
  c.restore();
}
export function people(c, v, state, mini = false) {
  for (const p of state.others) {
    const { x, y } = project(v, p.pos);
    dot(c, x, y, mini ? 4.5 : 7, '#1f4741');
    dot(c, x, y, mini ? 3 : 5, '#9ef9e6');
    if (!mini && v.k >= 7 && distanceFromCenter(v, x, y) > 25) {
      c.font = '800 13px Trail';
      c.textAlign = 'center';
      c.lineWidth = 3.5;
      c.strokeStyle = '#154943';
      c.strokeText(p.name, x, y - 12);
      c.fillStyle = cream;
      c.fillText(p.name, x, y - 12);
    }
  }
}
const distanceFromCenter = (v, x, y) => Math.hypot(x - v.w / 2, y - v.h / 2);
