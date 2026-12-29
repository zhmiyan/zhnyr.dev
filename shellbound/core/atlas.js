import { chart, lakes, spirits } from '../content/moon.js';
import { sail } from './pond.js';
export const emptyMoon = () => ({ routes: {}, spirit: null });
export const litLakes = (home, id) =>
  chart.filter((k) => lakes[k].spirit === id && home.moon.routes[k]);
export const perfect = (home) => chart.filter((k) => home.moon.routes[k]?.length === lakes[k].par);
export const crowned = (home, id) => litLakes(home, id).length === 2;
export function skyGuest(home) {
  const id = home.moon.spirit;
  return id ? { id, crown: crowned(home, id) } : null;
}
const plain = (v) => !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
export function validMoon(h) {
  const m = h.moon;
  if (!plain(m) || !plain(m.routes) || Object.keys(m).length !== 2 || !Array.isArray(h.dyes))
    return false;
  try {
    for (const [id, steps] of Object.entries(m.routes))
      if (!Object.hasOwn(lakes, id) || !sail(lakes[id], steps).done) return false;
  } catch {
    return false;
  }
  return (
    (m.spirit === null ||
      (typeof m.spirit === 'string' &&
        Object.hasOwn(spirits, m.spirit) &&
        litLakes(h, m.spirit).length > 0)) &&
    h.dyes.includes('drift') === (Object.keys(m.routes).length === chart.length) &&
    h.dyes.includes('eclipse') === (perfect(h).length === chart.length)
  );
}

export function record(home, id, path) {
  const { routes } = home.moon,
    old = routes[id],
    lake = lakes[id];
  const pearl = Number(!old),
    silk = Number(path.length === lake.par && old?.length !== lake.par);
  const improved = !old || path.length < old.length;
  if (improved) routes[id] = path;
  home.bag.pearl += pearl;
  home.bag.silk += silk;
  const kind = lake.spirit;
  if (pearl && Object.keys(routes).length === 1) home.moon.spirit = kind;
  const dyes = [];
  if (pearl && Object.keys(routes).length === chart.length) dyes.push('drift');
  if (silk && perfect(home).length === chart.length) dyes.push('eclipse');
  home.dyes.push(...dyes);
  return { pearl, silk, improved, dyes, found: pearl ? litLakes(home, kind).length : 0 };
}
