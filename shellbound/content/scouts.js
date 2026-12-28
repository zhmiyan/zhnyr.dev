// Distances are in field units. Obstacles are [x,z,radius]; models and collisions agree.
const baby = (id, x, z, shell, clue) => ({
  id,
  name: id[0].toUpperCase() + id.slice(1),
  x,
  z,
  shell,
  clue,
});
export const fields = {
  meadow: {
    name: 'Dandelion Downs',
    grass: 0x98c85b,
    path: 0xf1cf80,
    tree: 0x348867,
    water: 0x67cdd3,
    sky: 0xffedb1,
    babies: [
      baby('pea', 6, 0, 0xf5ad30, 'Sleeps in an upside-down daisy.'),
      baby('purl', -7, -5, 0x25b8b1, 'Trails a blue thread through the grass.'),
      baby('rosie', -4, 7, 0xf17591, 'Stops to smell absolutely everything.'),
    ],
    pools: [
      [4, 5, 1.75],
      [-3, -6, 1.35],
    ],
    islands: [
      [3, -3, 1.15],
      [-5, 1, 1.1],
      [9, -4, 1.4],
      [8, 6, 0.9],
      [-9, 6, 1.2],
    ],
  },
  lake: {
    name: 'Waterlily Banks',
    grass: 0x7ebe93,
    path: 0xe1d79a,
    tree: 0x207975,
    water: 0x42b8e2,
    sky: 0xc4eeff,
    babies: [
      baby('pipette', -9, 0, 0x5a9ff3, 'Counts every raindrop twice.'),
      baby('boba', 4, -7, 0x995ec3, 'Makes bubbles in the shallows.'),
      baby('skip', 8, 5, 0xfe8b58, 'Collects flat pebbles.'),
    ],
    pools: [
      [-6, 4, 2.1],
      [6, -1, 2.32],
      [-4, -5, 2.25],
    ],
    islands: [
      [1, 6, 1.16],
      [-9, -5, 1],
      [10, -6, 1.22],
      [0, -4, 0.87],
    ],
  },
  grove: {
    name: 'Orchard Row',
    grass: 0xd8aa52,
    path: 0xffdc97,
    tree: 0xd85d33,
    water: 0x74bdd4,
    sky: 0xffc180,
    babies: [
      baby('toast', -6, 6, 0xd58547, 'Uses a crust for a pillow.'),
      baby('maple', -8, -4, 0xea4e43, 'Is best friends with a bumblebee.'),
      baby('nectar', 9, -1, 0xf4bc23, 'Leaves a sticky trail.'),
    ],
    pools: [
      [-1, -6, 1.45],
      [7, 5, 1.62],
    ],
    islands: [
      [-4, 0, 1.15],
      [-8, 2, 1.12],
      [3, -5, 1.15],
      [8, -5, 1.15],
      [2, 4, 1.13],
      [10, 7, 0.92],
    ],
  },
  peak: {
    name: 'Meteor Ridge',
    grass: 0x8987b7,
    path: 0xd8cbe8,
    tree: 0x55578e,
    water: 0x6a92cf,
    sky: 0xe3cafb,
    babies: [
      baby('lyra', 0, -7, 0x5aebdb, 'Wishes on falling snow.'),
      baby('comet', -10, 4, 0x7751aa, 'The fastest snail on this ridge.'),
      baby('ember', 8, 6, 0xfa7652, 'Warms cold paws in a pinch.'),
    ],
    pools: [
      [-5, -3, 1.64],
      [6, -4, 2.14],
    ],
    islands: [
      [-9, -6, 1.38],
      [-3, 6, 1.4],
      [4, 0, 1.16],
      [10, 1, 1.14],
      [2, 6, 1.03],
    ],
  },
  hollow: {
    name: 'Lantern Fen',
    grass: 0x327369,
    path: 0x8d99be,
    tree: 0x4562a1,
    water: 0x4073ac,
    sky: 0xbbc7fa,
    babies: [
      baby('miso', -6, -6, 0xf4b05c, 'Naps beneath a blue mushroom.'),
      baby('wisp', 9, -5, 0xef9cf6, 'Glows when you whisper.'),
      baby('fern', 1, 7, 0x47e5ab, 'Thinks every moss patch is a bed.'),
    ],
    pools: [
      [-5, 4, 2.16],
      [6, 3, 1.84],
    ],
    islands: [
      [-8, -1, 1.34],
      [0, -5, 1.24],
      [9, 7, 1.31],
      [-10, 6, 1.02],
      [5, -6, 1.06],
    ],
  },
  cove: {
    name: 'Shellglass Beach',
    grass: 0xe6c47b,
    path: 0xffedbd,
    tree: 0x24a588,
    water: 0x45c6d6,
    sky: 0xffebc9,
    babies: [
      baby('foam', -9, 5, 0x61d5e5, 'Listens to the surf inside a shell.'),
      baby('coral', -5, -7, 0xec5470, 'Builds castles at low tide.'),
      baby('dune', 10, 2, 0xfba14e, 'Hides in empty sand buckets.'),
    ],
    pools: [
      [1, 6, 2.05],
      [-7, -1, 1.98],
      [4, -5, 2.14],
    ],
    islands: [
      [10, -5, 1.08],
      [-10, -7, 1.1],
      [6, 6, 1.12],
      [-3, 5, 0.84],
    ],
  },
};
export const regions = Object.keys(fields);
export const babies = Object.fromEntries(
  regions.flatMap((place) => fields[place].babies.map((b) => [b.id, { ...b, place }])),
);
export const border = { x: 12, z: 9 };
export const homeFlag = { x: 0, z: 0 };
