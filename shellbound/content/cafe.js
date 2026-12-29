// Each tray is a base, a sauce and a finish, in that order. The ingredient comes from the player's garden or trail.
export const layers = [
  { name: 'Base', choices: { stack: 'Pancakes', tart: 'Tart', scoop: 'Sundae' } },
  { name: 'Sauce', choices: { gold: 'Honey', pink: 'Berry', dark: 'Cocoa' } },
  { name: 'Finish', choices: { star: 'Star', bloom: 'Flower', leaf: 'Leaf' } },
];
export const awnings = {
  poppy: { name: 'Poppy', need: 0, tint: 0xde5142 },
  jade: { name: 'Matcha', need: 1, tint: 0x289585 },
  plum: { name: 'Wisteria', need: 6, tint: 0x8657b5 },
  sea: { name: 'Blueberry', need: 12, tint: 0x31599d },
};
export const pantry = {
  meadow: 'carrot',
  lake: 'potato',
  grove: 'berry',
  cove: 'corn',
  peak: 'mint',
  hollow: 'honey',
};
function order(guest, name, recipe, ask, reply) {
  return { guest, name, recipe: recipe.split(' '), ask, reply, crop: pantry[guest] };
}
export const menu = {
  dawn: order(
    'meadow',
    'Sunrise stack',
    'stack gold star',
    'Fluffy pancakes, honey from the hive and one little star.',
    'I saved the top pancake for Puddle!',
  ),
  posy: order(
    'meadow',
    'Garden party',
    'tart pink bloom',
    'A crisp pastry shell, rosy berry sauce and a flower.',
    'A whole garden in one bite!',
  ),
  burrow: order(
    'meadow',
    'Cool burrow',
    'scoop dark leaf',
    'Something frozen with cocoa and a green leaf.',
    'My ears are cold all the way to the tips.',
  ),
  pond: order(
    'lake',
    'Ripple cup',
    'scoop pink star',
    'Ice cream with berries. Make a star float on my pond!',
    'One tiny star, two spoons. Sit with me?',
  ),
  basket: order(
    'lake',
    'Picnic basket',
    'tart gold leaf',
    'Fill a pastry crust with honey and add a leaf.',
    'Just right for the long ferry ride.',
  ),
  pebble: order(
    'lake',
    'Skipping stones',
    'stack dark bloom',
    'A pile of pancakes, a chocolate river and a blossom.',
    'I almost skipped one across the lake.',
  ),
  shade: order(
    'grove',
    'Orchard shade',
    'stack pink leaf',
    'Pancakes with jam and a single leaf for shade.',
    'The jam left me a second smile.',
  ),
  truffle: order(
    'grove',
    'Truffle nest',
    'tart dark star',
    'A little pastry nest, dark cocoa, a star on top.',
    'I could smell this from three trees away.',
  ),
  nectar: order(
    'grove',
    'Bee picnic',
    'scoop gold bloom',
    'Ice cream drizzled with honey and a blossom for the bees.',
    'Not a drop left on the spoon.',
  ),
  pearl: order(
    'cove',
    'Seashell pie',
    'tart gold star',
    'A crumbly shell with golden honey and a starfish shape.',
    'Both claws up!',
  ),
  foam: order(
    'cove',
    'Sea foam',
    'scoop pink bloom',
    'A chilly sundae, red berry waves and a pink flower.',
    'The tide brought me here just in time.',
  ),
  kelp: order(
    'cove',
    'Driftwood raft',
    'stack dark leaf',
    'A raft of pancakes with cocoa and a leafy sail.',
    'All aboard the good ship Crumb!',
  ),
  frost: order(
    'peak',
    'Snowcap',
    'scoop gold leaf',
    'A snowy scoop, amber honey and a sprig of green.',
    'You found a leaf in all that snow!',
  ),
  orbit: order(
    'peak',
    'Red moon',
    'stack pink star',
    'Round pancakes in a berry sky with a star above.',
    'I named that star after you.',
  ),
  dusk: order(
    'peak',
    'Alpine rose',
    'tart dark bloom',
    'A crust of pastry under dark chocolate and a flower.',
    'A flower that blooms after sunset.',
  ),
  glow: order(
    'hollow',
    'Glowcake',
    'stack gold bloom',
    'A warm stack with honey and the brightest blossom.',
    'Look, even the fireflies came for tea.',
  ),
  moss: order(
    'hollow',
    'Moss basket',
    'tart pink leaf',
    'A tart full of berry jam, tucked under a leaf.',
    'I love the tiny veins on that leaf.',
  ),
  midnight: order(
    'hollow',
    'Midnight wish',
    'scoop dark star',
    'A frozen scoop of night, chocolate and a wishing star.',
    'I wished the café would come back tomorrow.',
  ),
};
export const tickets = Object.keys(menu);
