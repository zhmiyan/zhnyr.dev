// Each port has one collectible stamp. The matching delivery must be made in person.
export const routes = {
  meadow: {
    name: 'A mailbox for mice',
    cost: { wood: 1, carrot: 1 },
    ask: 'Could you spare a plank for our smallest mailbox? The carrot is my fee for supervising.',
    reply: 'I had to lie on the grass to post this. A mouse wrote back!',
  },
  lake: {
    name: 'The umbrella ferry',
    cost: { reed: 2, fish: 1 },
    ask: 'The little frogs keep missing the last ferry. I need reeds for a raft and supper for the skipper.',
    reply: 'Three frogs made it home in a rainstorm. They paid me in songs.',
  },
  grove: {
    name: 'Dawn rehearsal',
    cost: { honey: 1, berry: 1 },
    ask: 'Our bumblebee choir needs something sweet before the morning chorus.',
    reply: 'One bee hit a note so high the sunflowers turned around.',
  },
  peak: {
    name: 'A star in the window',
    cost: { opal: 2, relic: 1 },
    ask: 'A lost star keeps circling my window. Help me build a little runway in the snow.',
    reply: 'She took off at dawn and left one bright little footprint.',
  },
  hollow: {
    name: 'Second supper',
    cost: { cap: 1, pie: 1 },
    ask: 'One more pie, please. I found a moth hiding under a mushroom at the very end of the party.',
    reply: 'We split it into crumbs. The tiniest guest took the biggest one.',
  },
  cove: {
    name: 'The missing bell',
    cost: { conch: 1 },
    ask: 'My post boat lost its bell. Find me a conch and I’ll blow it when the mail comes in!',
    reply: 'The first blast startled a gull so much she delivered her egg by mistake.',
  },
};
export const hats = {
  aviator: { name: 'Cloud pilot', unlock: 'Wake three sky dragons', icon: 'wind' },
  chef: { name: 'Honeybell toque', unlock: 'Serve three different café orders', icon: 'kitchen' },
  none: { name: 'Bare head', stamps: 0, price: 0, icon: 'snail' },
  sailor: { name: 'Skipper cap', stamps: 1, price: 2, icon: 'cove' },
  flower: { name: 'Daisy wreath', stamps: 3, price: 4, icon: 'meadow' },
  crown: { name: 'Tide crown', stamps: 6, price: 8, icon: 'crown' },
};
export const wishes = {
  here: 'Saved you the best seat on my shell.',
  snacks: 'I packed us a picnic. Puddle ate the basket.',
  sky: 'Same stars tonight, even on different trails.',
  race: 'Race you to the lighthouse. See you next year!',
};
const errands = [
  { name: 'Soup kitchen', cost: { potato: 2 } },
  { name: 'Bunny burrow', cost: { carrot: 2 } },
  { name: 'Popcorn night', cost: { corn: 2 } },
  { name: 'Harbor café', cost: { fish: 1 } },
  { name: 'Jam jars', cost: { berry: 2 } },
  { name: 'Cool tea cart', cost: { mint: 2 } },
];
export const express = (day) => errands[(day - 1) % errands.length];
