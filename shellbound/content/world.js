export const crops = {
  potato: { name: 'Potato', seconds: 16 },
  carrot: { name: 'Carrot', seconds: 22 },
  berry: { name: 'Sunberry', seconds: 30 },
};
export const places = {
  meadow: {
    name: 'Clover Vale',
    meal: 'carrot',
    find: 'wood',
    buddy: 'Pip',
    treat: 'carrot',
    perk: 'An extra crop each harvest',
    sky: 'Clear',
  },
  lake: {
    name: 'Ripplemere',
    meal: 'potato',
    find: 'reed',
    buddy: 'Mochi',
    treat: 'fish',
    perk: 'Double the catch',
    sky: 'Showers',
  },
  grove: {
    name: 'Honeywood',
    meal: 'berry',
    find: 'honey',
    buddy: 'Fig',
    treat: 'honey',
    perk: 'Find an extra trail supply',
    sky: 'Sunset',
  },
  peak: {
    name: 'Starfall Crags',
    meal: 'fish',
    find: 'opal',
    buddy: 'Nova',
    treat: 'opal',
    perk: 'An extra spark in the ruins',
    sky: 'Starlight',
  },
};
export const items = {
  ...Object.fromEntries(Object.entries(crops).map(([id, c]) => [id, c.name])),
  wood: 'Driftwood',
  reed: 'Reed',
  honey: 'Honey',
  opal: 'Opal',
  fish: 'Moonfin',
  relic: 'Star shard',
};
export const plans = {
  bench: { name: 'Picnic bench', cost: { wood: 2, reed: 1 } },
  lamp: { name: 'Honey lanterns', cost: { wood: 1, honey: 2 } },
  mill: { name: 'Breeze mill', cost: { wood: 3, reed: 3 }, effect: 'Crops grow twice as fast.' },
  tent: { name: 'Tea shop', cost: { berry: 2, honey: 3, reed: 2 } },
  tower: {
    name: 'Star beacon',
    cost: { relic: 3, opal: 3, wood: 2 },
    effect: 'A guiding star for every lost traveler.',
  },
};
