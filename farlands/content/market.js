// The town ID is the permanent key for this branch of the bank.
// One funded request per product. The bakery sells a full batch before reordering.
export const market = {
  id: 'vale',
  station: 'nell',
  capacity: 300,
  turnaround: 45000,
  shop: {
    bell: { slot: 'charm', cost: 5, note: 'A tiny brass bell. Thirst and sleep drain 15% slower.' },
    parcel: {
      slot: 'back',
      cost: 12,
      note: 'A stack of ribbon-tied parcels and a letter with a wax seal.',
    },
    coronet: { slot: 'hat', cost: 18, note: 'Hammered copper set with little blue stones.' },
    guild: {
      slot: 'hands',
      cost: 28,
      note: 'One pair for field and kitchen. +3 Gathering XP per pick, +4 Cooking XP per serving.',
    },
  },
  orders: {
    sunberry: {
      target: 6,
      price: 5,
      xp: 10,
      note: 'For the jam pots. I keep the first jar for the baker.',
    },
    dewplum: {
      target: 5,
      price: 6,
      xp: 10,
      note: 'The inn needs a jug of cordial for the next coach.',
    },
    bellpear: {
      target: 4,
      price: 7,
      xp: 12,
      note: 'Choose the golden ones for the bakery window.',
    },
    roast: { target: 4, price: 9, xp: 15, note: 'Warm skewers for the overnight mill crew.' },
    tea: {
      target: 4,
      price: 16,
      xp: 22,
      note: 'Mara serves a cup to every guest on rainy mornings.',
    },
    stew: {
      target: 3,
      price: 19,
      xp: 24,
      note: 'Something sweet for the fiddlers after the dance.',
    },
    tart: { target: 3, price: 24, xp: 30, note: 'A little extra for a proper stove-baked crust.' },
    sprat: { target: 8, price: 6, xp: 9, note: 'The fishmonger is short of silver sprats.' },
    perch: { target: 6, price: 7, xp: 10, note: 'Fresh for the mill cook. Leave the scales on.' },
    trout: { target: 5, price: 10, xp: 13, note: 'An ember trout makes a fine supper for two.' },
    koi: { target: 3, price: 16, xp: 21, note: 'The lily pond catch for the evening ferry.' },
    skewer: {
      target: 6,
      price: 11,
      xp: 16,
      note: 'Smoked sprats for the road. No utensils needed.',
    },
    fillet: {
      target: 5,
      price: 13,
      xp: 18,
      note: 'A plate for the clerk at the end of her shift.',
    },
    glaze: { target: 4, price: 23, xp: 24, note: 'Nell likes her trout lacquered with sunberry.' },
    chowder: {
      target: 3,
      price: 33,
      xp: 32,
      note: 'A special for the inn tonight. Use a proper stove.',
    },
  },
};
