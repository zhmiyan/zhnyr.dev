// Each reusable fly targets one species. Lengths are whole millimeters.
export const pond = { x: -20, z: 5, r: 8.8, water: -0.45 };
export const piers = [
  {
    id: 'reed',
    kind: 'pier',
    name: 'Reed Pier',
    x: -13.4,
    z: 5,
    reach: 2.35,
    dx: -1,
    dz: 0,
    actions: ['fish'],
  },
  {
    id: 'lily',
    kind: 'pier',
    name: 'Lily Pier',
    x: -20,
    z: 11.6,
    reach: 2.35,
    dx: 0,
    dz: -1,
    actions: ['fish'],
  },
];
export const fishing = {
  album: ['sprat', 'perch', 'trout', 'koi'],
  window: 3600,
  relaxed: 30000,
  species: {
    sprat: {
      pier: 'reed',
      fly: 'Willow tuft',
      level: 1,
      xp: 15,
      pulls: 1,
      min: 95,
      max: 210,
      tip: 'The silver flashes gather under the first few planks.',
    },
    trout: {
      pier: 'reed',
      fly: 'Copper wing',
      level: 2,
      xp: 22,
      pulls: 2,
      min: 230,
      max: 570,
      tip: 'A quick flash of coral, then two short runs.',
    },
    perch: {
      pier: 'lily',
      fly: 'Moss bead',
      level: 1,
      xp: 17,
      pulls: 1,
      min: 170,
      max: 325,
      tip: 'Look between the lilies for a striped golden fin.',
    },
    koi: {
      pier: 'lily',
      fly: 'Moon feather',
      level: 3,
      xp: 35,
      pulls: 3,
      min: 420,
      max: 840,
      tip: 'Three runs. Give it slack between each one.',
    },
  },
};
const fish = (name, color) => ({ name, color, shape: 'fish', raw: true, limit: 30, effects: [] });
export const catches = {
  sprat: fish('Silver sprat', '#49a7bc'),
  trout: fish('Ember trout', '#dd6948'),
  perch: fish('Honey perch', '#e1a128'),
  koi: fish('Moon koi', '#9773d9'),
};
