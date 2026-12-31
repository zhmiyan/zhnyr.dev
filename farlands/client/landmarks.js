import { distance } from '../core/harvest.js';
import { roomAt } from '../world/village.js';
import { doorLabel } from './cottage.js';
import { project, forageState } from './chart.js';

export const tabs = ['all', 'village', 'fish', 'homes', 'quarry', 'forage', 'pins'];
const features = {
  market: [
    'Shop, bank & market orders',
    'Visit Nell to bank supplies, deliver orders or spend copper.',
  ],
  fire: ['Cook & rest', 'Cook over the fire or sit down to recover.'],
  well: ['Drinking water', 'Refill your thirst at the pump.'],
  stove: ['Mill kitchen', 'Cook stove recipes here, including Moon chowder.'],
  bed: ['The Amber Finch · Sleep', 'Rest here to refill HP, MP and sleep.'],
  keeper: ['The Amber Finch · Innkeeper', 'Talk to Mara inside the inn for directions.'],
  mill: ['Landmark', 'The windmill stands just north of the village.'],
  start: ['Starting point', 'Return to the southern end of the village lane.'],
};
export const labelFor = (book, s) => s.name ?? book.items[book.plants[s.kind].item].name;
export function places(book, index, notes, state) {
  return [...index.values(), ...notes.marks()].map((s) => {
    const name = labelFor(book, s);
    let tab = 'village',
      icon = s.kind,
      rank = 5,
      [type, detail] = features[s.kind] ?? [];
    if (s.kind === 'mark') {
      tab = 'pins';
      type = 'Personal pin';
      detail = 'Only visible in this browser.';
      rank = 0;
    }
    if (s.kind === 'market' || s.kind === 'keeper') rank = 1;
    if (s.kind === 'vein' || s.kind === 'lapidary') {
      tab = 'quarry';
      rank = 2;
      if (s.kind === 'vein') {
        const ore = book.quarry.seams[s.id];
        type = `Mining ${ore.level}`;
        detail = `Starfall Quarry · Guide light through the seam for ${book.items[ore.rough].name}. Cut at Facet House for ${book.items[ore.gem].name}.`;
      } else {
        type = 'Refining & setting';
        detail =
          'Starfall Quarry · Cut ore into gems or set three different stones for Starfall wings.';
      }
    }
    if (s.kind === 'garden') {
      icon = 'garden';
      rank = 2;
      type = 'Farming';
      detail = `Three personal beds · ${Object.keys(book.garden.seeds)
        .map((k) => book.items[k].name)
        .join(', ')}. Free seeds. No deed needed.`;
    }
    if (s.kind === 'pier') {
      tab = 'fish';
      type = 'Fishing pier';
      rank = 2;
      detail = Object.entries(book.fishing.species)
        .filter(([, f]) => f.pier === s.id)
        .map(([id, f]) => `${book.items[id].name} · Lv. ${f.level}`)
        .join('  /  ');
    }
    if (s.kind === 'plot') {
      tab = 'homes';
      const r = state.plots[s.id];
      type = r?.mine
        ? 'My home'
        : r?.key
          ? 'Spare key'
          : r?.name
            ? r.cottage
              ? 'Cottage'
              : 'Workshop'
            : 'Vacant plot';
      detail = r?.name
        ? `${r.name} · ${doorLabel(r)}`
        : `Workshop Row · Claim here for ${book.workshop.fee} copper.`;
      rank = r?.mine || r?.key ? 1 : 8;
    }
    if (book.plants[s.kind]) {
      tab = 'forage';
      icon = 'leaf';
      rank = 10;
      type = 'Foraging';
      detail = `Regrows in ${book.plants[s.kind].regrow}s · ${book.plants[s.kind].xp} Gathering XP`;
    }
    return {
      s,
      name,
      tab,
      icon,
      rank,
      type,
      detail,
      keywords: [
        name,
        s.kind,
        type,
        detail,
        tab,
        roomAt(s)?.name,
        tab === 'homes' ? 'workshop row house' : '',
      ]
        .join(' ')
        .toLowerCase(),
    };
  });
}
export function status(entry, state) {
  if (entry.s.kind === 'garden') {
    const planted = state.me.farm?.beds.filter(Boolean) ?? [];
    return `Farming · ${planted.filter((b) => b.due <= state.now).length} ready · ${3 - planted.length} empty`;
  }
  return entry.tab === 'forage' ? forageState(entry.s, state) : entry.type;
}
export function search(all, query, me) {
  const q = query.toLowerCase().trim().replaceAll("'", '’');
  const score = (a) => (a.name.toLowerCase().startsWith(q) ? 0 : 300) + distance(me, a.s);
  return all.filter((a) => a.keywords.includes(q)).sort((a, b) => score(a) - score(b));
}
// Reserve actual hit rectangles. Nested groups zoom into place instead of quietly
// losing the second inn bed or making two touch controls occupy the same point.
export function layout(entries, v) {
  const groups = [];
  for (const entry of entries) {
    const { x, y } = project(v, entry.s);
    if (x < 22 || y < 22 || x > v.w - 22 || y > v.h - 22) continue;
    const g = groups.find((p) => Math.abs(x - p.x) < 46 && Math.abs(y - p.y) < 46);
    if (g) g.members.push(entry);
    else groups.push({ x, y, members: [entry] });
  }
  return groups;
}
