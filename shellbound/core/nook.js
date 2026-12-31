import { ornaments } from './jewels.js';
import { positions, starters, pieces, themes, scenes, tokens, poses } from '../content/nook.js';
import { check, lookup, spend } from './rules.js';
export const moveIn = () => ({
  owned: [...starters],
  layout: ['books', 'sofa', 'plant', 'lamp', null, 'plush'],
  theme: 'honey',
  night: true,
  stories: [],
  gifts: [],
  revision: 0,
});
const idIn = (table, k) => typeof k === 'string' && Object.hasOwn(table, k);
const unique = (ids, table) =>
  Array.isArray(ids) && new Set(ids).size === ids.length && ids.every((k) => idIn(table, k));
export function validNook(h) {
  const n = h.nook;
  return (
    n &&
    Object.getPrototypeOf(n) === Object.prototype &&
    Object.keys(n).length === 7 &&
    Number.isSafeInteger(n.revision) &&
    n.revision >= 0 &&
    typeof n.night === 'boolean' &&
    unique(n.owned, pieces) &&
    starters.every((k) => n.owned.includes(k)) &&
    unique(n.stories, scenes) &&
    unique(n.gifts, tokens) &&
    idIn(themes, n.theme) &&
    themes[n.theme].need <= n.stories.length &&
    Array.isArray(n.layout) &&
    n.layout.length === positions.length &&
    unique(
      n.layout.filter((k) => k !== null),
      pieces,
    ) &&
    n.layout.every((k) => k === null || n.owned.includes(k)) &&
    n.stories.every((k) => scenes[k].pair.every((id) => n.owned.includes(id))) &&
    Array.isArray(h.dyes) &&
    h.dyes.includes('patchwork') === (n.stories.length === Object.keys(scenes).length)
  );
}

// A stored piece replaces the occupant; moving a displayed piece swaps the two spots.
// This pure transform also powers the preview. Only the command commits it.
export function arrangeRoom(n, id, slot) {
  check(Number.isInteger(slot) && slot >= 0 && slot < positions.length, 'Choose a spot.');
  check(id === null || n.owned.includes(id), 'Make this piece first.');
  const layout = [...n.layout];
  check(layout[slot] !== id, 'Already there.');
  const prior = id === null ? -1 : layout.indexOf(id);
  if (prior >= 0) layout[prior] = layout[slot];
  layout[slot] = id;
  return layout;
}
export function matchScene(n, id) {
  const { pair, night } = lookup(scenes, id),
    [x, y] = pair.map((k) => n.layout.indexOf(k));
  return (
    x >= 0 && y >= 0 && [1, positions.length - 1].includes(Math.abs(x - y)) && night === n.night
  );
}
function local(s, i, cmd) {
  const h = s.homes[i];
  check(!s.visiting[i], 'Only the keeper can change this room.');
  check(cmd.revision === h.nook.revision, 'Your cottage changed. Choose again.');
  h.nook.revision++;
  return h;
}
// The visitor sees what is out, never the cupboard or the keeper's scrapbook.
export function interior(s, i) {
  const guest = !!(s.linked && s.visiting[i]),
    owner = guest ? 1 - i : i;
  const h = s.homes[owner],
    { layout, theme, night, gifts } = h.nook;
  return {
    guest,
    layout,
    theme,
    night,
    gifts,
    place: h.place,
    pet: h.pet,
    glow: ornaments(h),
    swimmer: layout.includes('tank') ? (h.reef.school[0] ?? null) : null,
    dragon: h.air.dragon,
    rank: h.air.gifts[h.air.dragon] ?? 0,
    poses: [
      s.visiting[owner] ? null : s.poses[owner],
      s.linked && s.visiting[1 - owner] ? s.poses[1 - owner] : null,
    ],
  };
}
export const homemaking = {
  sitForPhoto(s, i, { pose, bridge }) {
    lookup(poses, pose);
    check(bridge === (s.linked ? s.bridgeId : null), 'Check the bridge.');
    s.poses[i] = pose;
  },
  mantel(s, i, { id, bridge }) {
    check(
      s.linked && s.visiting[i] && s.homes[1 - i] && bridge === s.bridgeId,
      'Cross the current bridge first.',
    );
    const { item, name } = lookup(tokens, id),
      home = s.homes[1 - i].nook,
      donor = s.homes[i];
    check(!home.gifts.includes(id), 'That keepsake is already here.');
    spend(donor, { [item]: 1 });
    home.gifts.push(id);
    donor.bag.pearl++;
    return `${name} on the mantel · visitor earned a pearl!`;
  },
  furnish(s, i, cmd) {
    const { nook: n } = local(s, i, cmd);
    n.layout = arrangeRoom(n, cmd.id, cmd.slot);
  },
  makeInside(s, i, cmd) {
    const h = local(s, i, cmd),
      piece = lookup(pieces, cmd.id);
    check(piece.cost && !h.nook.owned.includes(cmd.id), 'Already in the cupboard.');
    spend(h, piece.cost);
    h.nook.owned.push(cmd.id);
    return `${piece.name} made! Choose a spot in Arrange.`;
  },
  lamplight(s, i, cmd) {
    const { nook: n } = local(s, i, cmd);
    n.night = !n.night;
  },
  wallpaper(s, i, cmd) {
    const { nook: n } = local(s, i, cmd),
      t = lookup(themes, cmd.id);
    check(n.stories.length >= t.need && n.theme !== cmd.id, 'Check your scrapbook.');
    n.theme = cmd.id;
  },
  remember(s, i, cmd) {
    const h = local(s, i, cmd),
      n = h.nook;
    check(
      !n.stories.includes(cmd.id) && matchScene(n, cmd.id),
      'Set the scene before saving this memory.',
    );
    n.stories.push(cmd.id);
    h.bag.pearl++;
    h.camp.biscuits++;
    if (n.stories.length === Object.keys(scenes).length) h.dyes.push('patchwork');
    return 'Memory saved · +1 pearl and +1 star biscuit';
  },
};
