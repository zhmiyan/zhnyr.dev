import { walls, quilt } from './cottage.js';
import { lots } from '../content/workshop.js';
export const atPlot = (pos, site) =>
  !!site && Math.hypot(pos.x - site.x, pos.z - site.z) <= site.reach;
export const cellAt = (i) => ({ x: ((i % 3) - 1) * 1.7, z: (Math.floor(i / 3) - 1) * 1.7 });
export function shape(book, lot, i, piece) {
  const spec = book.workshop.parts[piece.part],
    local = cellAt(i),
    t = piece.turn;
  const offset = spec.edge ? 0.77 : 0;
  return {
    x: lot.x + lot.face * (local.x + [0, 1, 0, -1][t] * offset),
    z: lot.z + lot.face * (local.z + [-1, 0, 1, 0][t] * offset),
    w: t % 2 ? spec.d : spec.w,
    d: t % 2 ? spec.w : spec.d,
  };
}
export const fit = (s, p, pad = 0.245) =>
  !!s.w && Math.abs(s.x - p.x) < s.w / 2 + pad && Math.abs(s.z - p.z) < s.d / 2 + pad;
export function solids(book, lot, plot) {
  const pieces = (plot?.tiles ?? []).flatMap((tile, i) =>
    tile?.piece && book.workshop.parts[tile.piece.part].w ? [shape(book, lot, i, tile.piece)] : [],
  );
  return plot?.cottage ? pieces.concat(walls(lot)) : pieces;
}
export function fixtures(book, lot, plot) {
  const list = (plot?.tiles ?? []).flatMap((tile, i) => {
    const o = tile?.piece && book.workshop.parts[tile.piece.part];
    return o?.action
      ? [
          {
            ...shape(book, lot, i, tile.piece),
            id: `work:${lot.id}:${plot.rev}:${i}`,
            lot: lot.id,
            kind: o.action === 'farm' ? 'planter' : o.action === 'cook' ? 'stove' : 'bench',
            actions: [o.action],
            name: o.label,
            reach: 2.45,
          },
        ]
      : [];
  });
  if (plot?.cottage) list.push(quilt(lot, plot));
  return list;
}
export const nearLot = (x, z, pad) =>
  lots.some((l) => Math.abs(x - l.x) < pad && Math.abs(z - l.z) < pad);
export const street = (x, z) => x > 0 && x < 51 && Math.abs(z - 2.5) < 1.14;
export function validateRow(book) {
  const { lots, parts, fee, paints } = book.workshop;
  const ok = (v, key) => {
    if (!v) throw Error('Invalid workshop entry: ' + key);
  };
  const valid = (k) =>
    typeof k === 'string' && /^[a-z][a-z0-9-]*$/.test(k) && !(k in Object.prototype);
  ok(
    Number.isSafeInteger(book.workshop.cottageCost) &&
      book.workshop.cottageCost > 0 &&
      book.workshop.cottageCost <= 100 &&
      Number.isSafeInteger(fee) &&
      fee > 0 &&
      parts.floor?.form === 'deck' &&
      paints.pine &&
      book.skills.construction,
    'workshop',
  );
  for (const [i, l] of lots.entries()) {
    ok(
      valid(l.id) &&
        l.name &&
        [1, -1].includes(l.face) &&
        Math.hypot(l.x, l.z) < book.region.radius - 5 &&
        l.reach >= 3 &&
        l.reach <= 5,
      l.id,
    );
    for (const other of lots.slice(0, i))
      ok(l.id !== other.id && (Math.abs(l.x - other.x) > 7 || Math.abs(l.z - other.z) > 7), l.id);
  }
  for (const [key, d] of Object.entries(paints)) ok(valid(key) && /^#[0-9a-f]{6}$/i.test(d), key);
  for (const [key, s] of Object.entries(parts)) {
    ok(
      valid(key) &&
        s.label &&
        Number.isInteger(s.cost) &&
        s.cost > 0 &&
        s.cost <= 1000 &&
        ['deck', 'wall', 'window', 'bench', 'stove', 'box', 'lamp', 'rug'].includes(s.form),
      key,
    );
    if (s.w !== undefined || s.d !== undefined)
      ok(s.w > 0 && s.w <= 1.7 && s.d > 0 && s.d <= 1.7, key);
    if (s.action)
      ok(['cook', 'rest', 'farm'].includes(s.action) && !!book.activities[s.action], key);
  }
  return book;
}
// The desk uses an orthographic lens: its two tile axes form an affine grid.
export function projectedCell(points, p) {
  const [a, b, , d] = points,
    ux = b.x - a.x,
    uy = b.y - a.y,
    vx = d.x - a.x,
    vy = d.y - a.y;
  const det = ux * vy - uy * vx;
  if (Math.abs(det) < 1e-9) return -1;
  const dx = p.x - a.x,
    dy = p.y - a.y;
  const x = Math.round((dx * vy - dy * vx) / det),
    y = Math.round((dy * ux - dx * uy) / det);
  return x >= 0 && x < 3 && y >= 0 && y < 3 ? y * 3 + x : -1;
}
