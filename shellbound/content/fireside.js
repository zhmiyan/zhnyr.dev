// Pantry IDs live only in a single bake. These are not bag ingredients.
export const pantry = {
  oat: { name: 'Oats', icon: 'corn' },
  berry: { name: 'Berry', icon: 'berry' },
  milk: { name: 'Milk', icon: 'milk' },
  mint: { name: 'Mint', icon: 'mint' },
  honey: { name: 'Honey', icon: 'honey' },
};
export const flavors = Object.keys(pantry);
export const batches = 5;

// One short account per heart. IDs are the original companion / biome keys.
export const diaries = {
  meadow: {
    charm: 'Brass acorn',
    perk: 'Four crops per harvest',
    pages: [
      'Pip buries half his biscuit under your seat. “For lean times.” He checks it twice before bedtime.',
      'There’s a map of the entire garden on your pillow. The big red cross is exactly where you sat last night.',
      'Pip digs up his emergency biscuit and breaks it in two. This time he eats the smaller half.',
    ],
  },
  lake: {
    charm: 'Raindrop',
    perk: 'Three Moonfin per catch',
    pages: [
      'Mochi asks if the sky has a bottom. You lean over the pond together and point to the clouds under your toes.',
      'Every puddle has a tiny paper boat. One has your name on it, spelled almost right.',
      'Mochi has saved the biggest boat for a trip across the sky. You launch it together in the rain.',
    ],
  },
  grove: {
    charm: 'Honey star',
    perk: 'Four supplies per gather',
    pages: [
      'Fig holds a biscuit to one ear. “Quiet. The bees are rehearsing.” You hear a very small sneeze.',
      'A program arrives on a leaf. It lists forty singers, one shy soloist, and you, on spoons.',
      'Fig finally sings. You miss your cue because you’re smiling. The bees start the song again for you.',
    ],
  },
  peak: {
    charm: 'Comet',
    perk: 'Two extra sparks when opening a vault',
    pages: [
      'Nova counts the stars every night. Tonight one is missing. You agree to search under the blanket.',
      'Something shines in the biscuit tin. Nova sets out a saucer of warm milk and two tiny mittens.',
      'A shooting star leaves the tin at dawn. Twice a year, Nova says, it’ll come back for breakfast.',
    ],
  },
  hollow: {
    charm: 'Moon drop',
    perk: 'Three servings per recipe',
    pages: [
      'Luma reads to the glowcaps after dark. You can’t follow the words yet, but you recognize a good cliffhanger.',
      'She hands you a book of blank pages. When you hold it up to a lantern, a little snail starts climbing the margin.',
      'The last page shows your campfire. “Your turn,” says Luma, and all the glowcaps lean in.',
    ],
  },
  cove: {
    charm: 'Bell pearl',
    perk: 'Two extra pearls per delivery',
    pages: [
      'Button has a letter addressed to “the person by the fire.” The envelope smells of salt and butter.',
      'Inside is a single grain of sand and a very official invitation to help build a castle.',
      'Button saves the highest tower for you. When the tide arrives, you carry the little flag home together.',
    ],
  },
};
