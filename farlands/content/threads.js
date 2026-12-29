// IDs are permanent. Group controls which fields belong to a saved outfit.
const colors = (swatches) =>
  Object.fromEntries(
    Object.entries(swatches).map(([id, color]) => [
      id,
      { label: id[0].toUpperCase() + id.slice(1), color },
    ]),
  );
const cloth = colors({
  lagoon: '#27838b',
  rose: '#cb4262',
  pine: '#348259',
  sapphire: '#435aca',
  plum: '#87439b',
  honey: '#f6ae36',
  cloud: '#f9edd6',
  coal: '#322d43',
  poppy: '#e95d34',
  mint: '#75d9bd',
  blush: '#ff9da8',
  lilac: '#b1a0ef',
});
const field = (label, initial, options, group = 'outfit') => ({ label, initial, options, group });
export const threads = {
  gear: {
    hands: field('Gloves', 'none', {
      none: { label: 'Bare hands' },
      field: { label: 'Field gloves', xp: { gathering: 2 } },
      guild: {
        label: 'Guild gloves',
        xp: { gathering: 3, cooking: 4 },
        requires: { purchase: 'guild' },
      },
      oven: { label: 'Oven mitts', xp: { cooking: 3 } },
    }),
    charm: field('Charm', 'none', {
      none: { label: 'No charm' },
      bell: {
        label: 'Trail bell',
        conserve: { thirst: 15, sleep: 15 },
        requires: { purchase: 'bell' },
      },
      spring: { label: 'Spring drop', conserve: { thirst: 20 } },
      wheat: { label: 'Wheat sheaf', conserve: { hunger: 20 } },
      moon: { label: 'Moonstone', conserve: { sleep: 30 }, requires: { collection: true } },
    }),
  },
  fields: {
    skin: field(
      'Skin',
      'peach',
      colors({
        porcelain: '#ffdfc7',
        peach: '#f9bd88',
        golden: '#d89154',
        umber: '#af6343',
        cocoa: '#814835',
        espresso: '#522d28',
      }),
      'features',
    ),
    hair: field(
      'Hair',
      'bob',
      {
        bob: { label: 'Bob' },
        braids: { label: 'Braids' },
        bun: { label: 'Twin buns' },
        crop: { label: 'Crop' },
        curl: { label: 'Curls' },
        tail: { label: 'Ponytail' },
      },
      'features',
    ),
    shade: field(
      'Hair color',
      'ink',
      colors({
        ink: '#352734',
        acorn: '#73402a',
        copper: '#c55b32',
        wheat: '#f8c362',
        snow: '#fff4ed',
        blue: '#375db5',
        berry: '#bd437e',
        leaf: '#418d85',
      }),
      'features',
    ),
    face: field(
      'Face',
      'freckles',
      {
        freckles: { label: 'Freckles' },
        glasses: { label: 'Glasses' },
        blush: { label: 'Blush' },
        plain: { label: 'Plain' },
      },
      'features',
    ),
    cut: field('Clothes', 'trail', {
      trail: { label: 'Courier' },
      festival: { label: 'Festival' },
      sailor: { label: 'Sailor' },
      apron: { label: 'Baker' },
      wright: { label: 'Carpenter', requires: { skill: 'construction', level: 2 } },
      star: { label: 'Stargazer' },
      ranger: { label: 'Ranger', requires: { skill: 'gathering', level: 2 } },
    }),
    hat: field('Headwear', 'straw', {
      straw: { label: 'Straw hat' },
      bloom: { label: 'Bloom bonnet', requires: { skill: 'farming', level: 2 } },
      angler: { label: 'Reed hat', requires: { skill: 'fishing', level: 2 } },
      bare: { label: 'None' },
      ears: { label: 'Cat ears' },
      beret: { label: 'Beret' },
      wizard: { label: 'Mage' },
      bow: { label: 'Bow' },
      plume: { label: 'Merchant cap', requires: { skill: 'commerce', level: 2 } },
      coronet: { label: 'Copper coronet', requires: { purchase: 'coronet' } },
      chef: { label: 'Chef', requires: { skill: 'cooking', level: 2 } },
    }),
    back: field('Back', 'pack', {
      pack: { label: 'Rucksack' },
      parcel: { label: 'Parcel pack', requires: { purchase: 'parcel' } },
      cape: { label: 'Cape' },
      bushel: { label: 'Harvest basket', requires: { harvest: true } },
      fin: { label: 'Moonfin cape', requires: { angler: true } },
      ribbon: { label: 'Ribbon' },
      wings: { label: 'Petal wings', requires: { collection: true } },
      none: { label: 'None' },
    }),
    coat: field('Cloth', 'lagoon', cloth, 'dyes'),
    trim: field('Trim', 'poppy', cloth, 'dyes'),
    boots: field(
      'Boots',
      'chestnut',
      colors({
        chestnut: '#844632',
        ink: '#332638',
        ivory: '#f9ebce',
        brick: '#bc4034',
        marine: '#254864',
        rose: '#cb4262',
      }),
      'dyes',
    ),
    wreath: field('Meadow wreath', 'on', {
      on: { label: 'Wear if earned' },
      off: { label: 'Hide' },
    }),
  },
};
