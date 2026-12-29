// Facing +1 looks south towards the street. Lot keys survive renaming and changing order.
const lot = (id, name, x, face = 1) => ({
  id,
  name,
  x,
  z: face === 1 ? -2.5 : 7.5,
  face,
  reach: 4.6,
  kind: 'plot',
  actions: ['workshop'],
});
export const lots = [
  lot('alder', 'Alder', 12),
  lot('willow', 'Willow', 18, -1),
  lot('birch', 'Birch', 24),
  lot('hazel', 'Hazel', 30, -1),
  lot('cedar', 'Cedar', 32),
  lot('elm', 'Elm', 38, -1),
  lot('linden', 'Linden', 45),
  lot('rowan', 'Rowan', 46, -1),
];
export const workshop = {
  lots,
  fee: 2,
  cottageCost: 6,
  paints: {
    pine: '#257566',
    plum: '#885489',
    marigold: '#e49c39',
    clay: '#bf5139',
    lake: '#437cac',
    cream: '#ffe2a6',
  },
  parts: {
    floor: { label: 'Oak floor', cost: 1, form: 'deck' },
    wall: { label: 'Timber wall', cost: 1, form: 'wall', edge: true, w: 1.7, d: 0.14 },
    window: { label: 'Flower window', cost: 2, form: 'window', edge: true, w: 1.7, d: 0.14 },
    bench: { label: 'Rest bench', cost: 2, form: 'bench', w: 1.3, d: 0.6, action: 'rest' },
    stove: { label: 'Brick stove', cost: 4, form: 'stove', w: 1.08, d: 0.85, action: 'cook' },
    box: { label: 'Planter', cost: 1, form: 'box', w: 1.18, d: 0.54, action: 'farm' },
    rug: { label: 'Woven rug', cost: 1, form: 'rug' },
    lamp: { label: 'Lantern', cost: 2, form: 'lamp', w: 0.34, d: 0.34 },
  },
};
