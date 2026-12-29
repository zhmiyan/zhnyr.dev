// Each row is a squad, in clockwise order around a seeded entry bearing.
export const waves = [
  { name: 'Pest Patrol', theme: 'Mossgate', packs: [
    ['squire', 'squire', 'squire'],
    ['squire', 'squire', 'archer'],
    ['squire', 'archer', 'squire'],
  ] },
  { name: 'Crossfire', theme: 'Mossgate', packs: [
    ['archer', 'squire', 'archer', 'squire'],
    ['archer', 'squire', 'squire', 'archer'],
    ['squire', 'archer', 'squire', 'squire'],
  ] },
  { name: 'Cinder Choir', theme: 'Ember Vault', packs: [
    ['mage', 'squire', 'mage', 'squire'],
    ['archer', 'squire', 'mage', 'squire', 'squire'],
    ['mage', 'archer', 'squire', 'mage', 'squire'],
  ] },
  { name: 'Iron March', theme: 'Ember Vault', packs: [
    ['knight', 'squire', 'archer', 'squire'],
    ['knight', 'mage', 'knight', 'squire'],
    ['archer', 'squire', 'knight', 'squire'],
    ['knight', 'mage', 'knight', 'archer'],
  ] },
  { name: 'Royal Escort', theme: 'Moonkeep', packs: [
    ['knight', 'mage', 'archer', 'mage', 'squire'],
    ['squire', 'archer', 'squire', 'knight', 'squire'],
    ['mage', 'knight', 'archer', 'mage'],
    ['knight', 'archer', 'knight', 'archer', 'mage'],
  ] },
  { name: 'The Last Raid', theme: 'Moonkeep', packs: [
    ['squire', 'squire', 'archer', 'squire', 'squire', 'archer'],
    ['mage', 'knight', 'archer', 'knight', 'mage'],
    ['champion', 'knight', 'archer', 'mage', 'squire'],
    ['squire', 'archer', 'mage', 'knight', 'squire', 'archer'],
  ] },
];

export const heroes = {
  squire:   { hp: 32, r: 0.5,  wind: 0.66, range: 1.55, speed: 2.85, reach: 1.9, rest: 1.2, damage: 13 },
  archer:   { hp: 28, r: 0.48, wind: 0.63, range: 0.2, speed: 2.45, reach: 10.5, rest: 1.6, damage: 12, lead: 0.72, stop: 6 },
  mage:     { hp: 42, r: 0.51, wind: 0.98, range: 2.25, speed: 2.25, reach: 11.5, rest: 1.9, damage: 15, lead: 0.81, stop: 6 },
  knight:   { hp: 78, r: 0.62, wind: 0.76, range: 1.95, speed: 3.4, reach: 5.5, rest: 1.5, damage: 18, lead: 0.36 },
  champion: { hp: 360, r: 0.8, wind: 0.88, range: 2.7, speed: 3.9, reach: 8, rest: 1.55, damage: 24, lead: 0.49 },
};

const recruits = [
  { id: 'bat', title: 'Bramble Bat', desc: 'Dives at the nearest hero for a 13-damage bite.' },
  { id: 'mushroom', title: 'Mallow Cap', desc: 'Puffs spores around you and heals 8 HP every 6s.' },
  { id: 'wisp', title: 'Lantern Wisp', desc: 'Fires sparks and blocks arrows as it orbits.' },
];

const elements = [
  { id: 'ember', title: 'Ember Slime', desc: 'Spit explodes for splash damage. Herd heroes together.' },
  { id: 'frost', title: 'Frost Slime', desc: 'Spit chills heroes. Slam shatters them for +24 damage.' },
  { id: 'thorn', title: 'Thorn Slime', desc: 'Spit pierces every hero in a line. Dash fires thorns.' },
];

const forge = [
  { id: 'fork', title: 'Split Pea', desc: 'Spit two smaller elemental shots beside the main one.' },
  { id: 'spring', title: 'Coil Tail', desc: 'Dash every second. Tear through heroes for +12 damage.' },
  { id: 'quake', title: 'Bell Hammer', desc: 'Wider Slams. Recharge in 2.5 seconds.' },
];

const bond = { id: 'bond', title: 'Soul Link', desc: 'Keep one friend. Its attacks and heals recharge 40% sooner.' };

const crowns = [
  { id: 'fury', title: 'Fury Crown', desc: 'Spit hits for 50% more damage. Slam sends a royal volley.' },
  { id: 'feast', title: 'Feast Crown', desc: 'Pull in all loot. Gold heals 2 HP. Slam fires a volley.' },
  { id: 'fortress', title: 'Iron Crown', desc: 'Gain 40 max HP and heal fully. Slam fires a volley.' },
];

export function offers(s) {
  if (s.wave === 4) return [...recruits.filter(c => c.id !== s.allies[0].kind), bond];
  if (s.wave === 5) return crowns;
  return [recruits, elements, forge][s.wave - 1];
}
