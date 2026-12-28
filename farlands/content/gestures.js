// Durations belong to the world, not to an inbound request or animation frame.
export const gestures = {
  wave: { label: 'Wave', ms: 3200 },
  bow: { label: 'Bow', ms: 2800 },
  cheer: { label: 'Cheer', ms: 3400 },
  clap: { label: 'Clap', ms: 3800 },
  heart: { label: 'Heart', ms: 3700 },
  think: { label: 'Ponder', ms: 4600 },
  stretch: { label: 'Stretch', ms: 4000 },
  twirl: { label: 'Twirl', ms: 3200 },
  shuffle: { label: 'Shuffle', ms: 5800 },
  curtsy: { label: 'Curtsy', ms: 3000 },
  salute: { label: 'Salute', ms: 2900 },
  flower: { label: 'Petal dance', ms: 6000, requires: { collection: true } },
  duet: { label: 'Maypole step', ms: 9200, paired: true },
};
