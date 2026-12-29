// Coordinates relative to the center of a deed. +Z always faces the street.
export const side = 2.69,
  divider = -0.85,
  door = 0.86;
export const bed = { x: -1.61, z: -1.7, w: 1.51, d: 0.92 };
export function room(lot, p) {
  const z = (p.z - lot.z) * lot.face;
  if (Math.abs(p.x - lot.x) >= side || Math.abs(z) >= side) return null;
  return z < divider ? 'bedroom' : 'front';
}
export function resident(row, id) {
  return id === undefined ? !!(row.mine || row.key) : row.owner === id || row.spare?.id === id;
}
export function refused(lot, row, p, id) {
  const section = room(lot, p);
  return !!section && !!row.cottage && !resident(row, id) && !row.cottage[section];
}
function local(lot, s) {
  return { ...s, x: lot.x + lot.face * s.x, z: lot.z + lot.face * s.z };
}
export function walls(lot) {
  const segments = [bed, { x: 0, z: -side, w: 2 * side, d: 0.14 }];
  for (const k of [-1, 1]) {
    segments.push({ x: k * side, z: 0, w: 0.14, d: side * 2 });
    for (const z of [side, divider])
      segments.push({ x: (k * (door + side)) / 2, z, w: side - door, d: 0.14 });
  }
  return segments.map((s) => local(lot, s));
}
export function quilt(lot, row) {
  return {
    ...local(lot, bed),
    id: `work:${lot.id}:${row.rev}:quilt`,
    lot: lot.id,
    face: lot.face,
    kind: 'bed',
    actions: ['sleep'],
    name: 'Quilt bed',
    reach: 2.22,
  };
}
export function usable(lot, row, p, site, id) {
  if (!row) return false;
  if (site.kind === 'planter' && !(id === undefined ? row.mine : row.owner === id)) return false;
  const allowed = resident(row, id);
  if (!row.cottage) return allowed || row.open;
  const section = room(lot, p);
  if (!section || room(lot, site) !== section || refused(lot, row, p, id)) return false;
  return allowed || site.kind === 'bed' || row.open;
}
export function inside(lots, rows, p) {
  return lots.find((l) => rows?.[l.id]?.cottage && room(l, p));
}
