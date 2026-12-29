// IDs in this catalog persist in both kinds of journal.
export const recipes = {
  chowder: {
    name: 'Pier chowder',
    cost: { corn: 1, fish: 1 },
    effect: 'A bonus pearl on each of your next three successful reels.',
  },
  taffy: {
    name: 'Honey taffy',
    cost: { corn: 1, honey: 1 },
    effect: 'Your next two trips to familiar places cost no food.',
  },
  pie: {
    name: 'Pocket pie',
    cost: { potato: 1, carrot: 1 },
    effect: 'Feed one to Puddle to find Glowcap Hollow.',
  },
  tea: {
    name: 'Mint tea',
    cost: { mint: 1, berry: 1 },
    effect: 'Find two extra supplies on your next three gathers.',
  },
  bun: {
    name: 'Honey bun',
    cost: { potato: 1, honey: 1 },
    effect: 'Ripen every growing bed right now.',
  },
  soup: {
    name: 'Glow soup',
    cost: { cap: 1, fish: 1 },
    effect: 'Start your next ruin with two more sparks.',
  },
};
export const spots = {
  porch: 'Porch',
  bank: 'Creek',
  west: 'West',
  east: 'East',
  sky: 'Sky',
  ridge: 'Ridge',
};
export const dyes = {
  drift: {
    name: 'Opal tide',
    unlock: 'Bring the stars home on all twelve lakes',
    shell: 0x11799c,
    stripe: 0xa4ffdb,
    skin: 0xffbbe5,
    cost: {},
  },
  eclipse: {
    name: 'Solar eclipse',
    unlock: 'Match par on all twelve lakes',
    shell: 0x272044,
    stripe: 0xffb039,
    skin: 0xc3afff,
    cost: {},
  },
  victory: {
    name: 'Victory lap',
    unlock: 'Earn gold on all six Derby courses',
    shell: 0x164e63,
    stripe: 0xff6556,
    skin: 0xffdc79,
    cost: {},
  },
  rosewater: {
    name: 'Rosewater',
    unlock: 'Light one Snailhaven cottage',
    shell: 0xe54d70,
    stripe: 0xffde9c,
    skin: 0x89e1ca,
    cost: {},
  },
  firefly: {
    name: 'Firefly dusk',
    unlock: 'Light all six Snailhaven cottages',
    shell: 0x123e56,
    stripe: 0xffce43,
    skin: 0x84ced9,
    cost: {},
  },
  aurora: {
    name: 'Aurora ribbon',
    unlock: 'Guide all six families home',
    shell: 0x633da9,
    stripe: 0x89ffe2,
    skin: 0xf0acbd,
    cost: {},
  },
  classic: { name: 'Original', cost: {} },
  lagoon: {
    name: 'Sea glass',
    cost: { silk: 1 },
    shell: 0x138889,
    stripe: 0x97fadb,
    skin: 0x87d4ae,
  },
  blossom: {
    name: 'Peach blossom',
    cost: { silk: 3, berry: 2 },
    shell: 0xe55579,
    stripe: 0xffd5a3,
    skin: 0xffbfac,
  },
  moon: {
    name: 'Midnight comet',
    cost: { silk: 6, opal: 2, cap: 3 },
    shell: 0x453576,
    stripe: 0xffdc62,
    skin: 0xbca1ee,
  },
};
