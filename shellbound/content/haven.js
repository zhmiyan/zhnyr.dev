// Stable IDs in the journal. Roof choice is independent of a family's native region.
export const roofs = {
  cap: { name: 'Toadstool', color: 0xde4e3c },
  nut: { name: 'Acorn', color: 0xb96026 },
  bell: { name: 'Bluebell', color: 0x7765d4 },
};

// Each run traces a continuous channel on a row-major grid. Branches begin on an earlier run.
// The first cell is the spring. Digits describe how many quarter turns to scramble each tile.
export const paths = {
  meadow: {
    name: 'Daisy Lane',
    runs: [
      [3, 4, 5, 2, 1, 0],
      [4, 7, 6],
      [5, 8],
    ],
    spin: '030003013',
  },
  lake: {
    name: 'Raindrop Pier',
    runs: [
      [0, 3, 6, 7, 4, 1, 2],
      [4, 5],
      [7, 8],
    ],
    spin: '013023310',
  },
  grove: {
    name: 'Nectar Nook',
    runs: [
      [6, 3, 0, 1, 4, 5, 8],
      [1, 2],
      [4, 7],
    ],
    spin: '213301031',
  },
  peak: {
    name: 'Snowbell Rise',
    runs: [
      [12, 8, 4, 5, 9, 13, 14, 15, 11, 7, 3],
      [4, 0, 1, 2, 6],
      [9, 10],
    ],
    spin: '2312231233120213',
  },
  hollow: {
    name: 'Mosslight Fen',
    runs: [
      [15, 11, 7, 6, 5, 9, 8, 4, 0, 1],
      [6, 2, 3],
      [9, 10, 14, 13, 12],
    ],
    spin: '0332313232111230',
  },
  cove: {
    name: 'Seafoam Bay',
    runs: [
      [0, 1, 5, 4, 8, 12, 13, 9, 10, 6, 2, 3],
      [10, 14, 15],
      [6, 7, 11],
    ],
    spin: '0331313223123213',
  },
};

const wish = (item, ask, reply) => ({ item, ask, reply });
export const requests = {
  pea: wish(
    'potato',
    'I need a pillow that won’t blow away.',
    'Pea is asleep on a potato twice her size.',
  ),
  purl: wish(
    'wood',
    'I could wind my thread around a twig.',
    'Purl knitted a scarf for the mailbox.',
  ),
  rosie: wish(
    'carrot',
    'Do carrot tops smell like flowers?',
    'Rosie planted the top in a little blue cup.',
  ),
  pipette: wish(
    'reed',
    'Will you help me make a rain gauge?',
    'Pipette counted six drops. Then seven.',
  ),
  boba: wish('mint', 'I’m making bubbles that smell cool.', 'A mint bubble landed on Boba’s nose.'),
  skip: wish(
    'wood',
    'A little raft could carry my pebbles.',
    'Skip named the raft The Very Heavy Leaf.',
  ),
  toast: wish(
    'potato',
    'Can we roast something by my doorstep?',
    'Toast saved you the crispiest bit.',
  ),
  maple: wish(
    'honey',
    'A housewarming gift for my best bee.',
    'The bee left a tiny jar on the sill.',
  ),
  nectar: wish(
    'berry',
    'I need purple for my pawprint trail.',
    'Nectar discovered snails don’t have paws.',
  ),
  lyra: wish(
    'opal',
    'I’d like a star that doesn’t melt.',
    'Lyra hangs it above the bed every night.',
  ),
  comet: wish(
    'corn',
    'I need finish posts for a race.',
    'Comet set a new record: three kernels a minute.',
  ),
  ember: wish(
    'tea',
    'Three tiny cups, one chilly evening.',
    'Ember tucked the teapot under a blanket.',
  ),
  miso: wish(
    'cap',
    'A spare roof for rainy naps, please.',
    'Miso is already snoring underneath it.',
  ),
  wisp: wish(
    'honey',
    'Could I borrow a drop of sunlight?',
    'Wisp glows the color of marmalade now.',
  ),
  fern: wish(
    'reed',
    'My moss bed needs a headboard.',
    'Fern braided half a fence and fell asleep.',
  ),
  foam: wish(
    'conch',
    'How will I hear the waves this far inland?',
    'Foam holds the shell up to your ear.',
  ),
  coral: wish(
    'carrot',
    'My castle still needs a tower.',
    'Coral carved a spiral staircase inside.',
  ),
  dune: wish('bun', 'A pillow for the bottom of my bucket?', 'Dune ate the pillow. No regrets.'),
};
