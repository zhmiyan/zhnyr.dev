// Stable material IDs also name the corresponding bank stacks and order lots.
const stone = (name, color, art) => ({
  name,
  color,
  art,
  shape: 'mineral',
  raw: true,
  effects: [],
  limit: 30,
});
export const stones = {
  sunrock: stone('Amber ore', '#ffb04c', 0),
  surfrock: stone('Sapphire ore', '#46cfff', 1),
  duskrock: stone('Amethyst ore', '#c496ff', 2),
  sunstone: stone('Sunstone', '#ffb04c', 3),
  sapphire: stone('Sapphire drop', '#46cfff', 4),
  amethyst: stone('Amethyst star', '#c496ff', 5),
};
const seam = (id, name, x, z) => ({
  id,
  name,
  kind: 'vein',
  x,
  z,
  reach: 3.4,
  r: 1.34,
  actions: ['quarry'],
});
export const outcrops = [
  seam('dawn', 'Amber seam', -4, 29),
  seam('tide', 'Sapphire seam', -12, 32),
  seam('gloam', 'Amethyst seam', -10, 40),
  {
    id: 'wheel',
    kind: 'lapidary',
    name: 'Facet House',
    x: -3.8,
    z: 36.6,
    w: 4.2,
    d: 3.2,
    reach: 3.85,
    actions: ['quarry'],
  },
];
export const quarry = {
  wheel: 'wheel',
  rest: 10000,
  setting: ['sunstone', 'sapphire', 'amethyst'],
  seams: {
    dawn: { rough: 'sunrock', gem: 'sunstone', gain: 15, level: 1, cost: 2, xp: 15, tier: 1 },
    tide: { rough: 'surfrock', gem: 'sapphire', gain: 18, level: 1, cost: 2, xp: 17, tier: 1 },
    gloam: { rough: 'duskrock', gem: 'amethyst', gain: 25, level: 2, cost: 2, xp: 25, tier: 2 },
  },
};
export const jewelOrders = {
  sunrock: {
    target: 12,
    price: 3,
    xp: 5,
    note: 'The lamplighter likes these just as they come from the seam.',
  },
  surfrock: { target: 10, price: 4, xp: 6, note: 'A little blue in the glazier’s next window.' },
  duskrock: { target: 8, price: 6, xp: 7, note: 'The weavers need crushed violet for dye.' },
  sunstone: { target: 6, price: 12, xp: 14, note: 'For a sun dial on the inn’s garden wall.' },
  sapphire: { target: 6, price: 15, xp: 16, note: 'A raindrop pendant for a spring wedding.' },
  amethyst: {
    target: 4,
    price: 22,
    xp: 20,
    note: 'A traveling astronomer wants a star for her telescope.',
  },
};
