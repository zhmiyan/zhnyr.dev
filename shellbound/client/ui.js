import {
  createElement,
  Coffee,
  ChefHat,
  Flag,
  ZoomIn,
  Trophy,
  Zap,
  History,
  LockKeyhole,
  ArrowRight,
  Footprints,
  Cookie,
  Milk,
  Cat,
  Undo2,
  Pin,
  Mail,
  Sailboat,
  Wheat,
  Stamp,
  Crown,
  Anchor,
  Shovel,
  GlassWater,
  ShipWheel,
  CookingPot,
  Soup,
  Croissant,
  CakeSlice,
  Palette,
  CloudMoon,
  CloudLightning,
  LampCeiling,
  LayoutGrid,
  Vegan,
  Move,
  Award,
  Shell,
  Sparkle,
  CircleDot,
  Spool,
  Sprout,
  Map as MapIcon,
  Fish,
  Hammer,
  Backpack,
  BookOpen,
  Compass,
  Trees,
  Moon,
  Star,
  Sun,
  Leaf,
  Cloud,
  Snail,
  ChevronRight,
  X,
  Flower2,
  Heart,
  Gem,
  Users,
  Volume2,
  VolumeX,
  Menu,
  Wind,
  Home,
  Fullscreen,
  LogOut,
  Castle,
  Carrot,
  Droplets,
  Check,
  Sparkles,
  Waves,
  PawPrint,
  ArrowRightLeft,
  Apple,
  Mountain,
  TreePine,
  CloudRain,
  Armchair,
  Flame,
  ShoppingBasket,
  SunDim,
} from 'lucide';
export const $ = (sel) => document.querySelector(sel);
const icons = {
  cafe: Coffee,
  chef: ChefHat,
  flag: Flag,
  focus: ZoomIn,
  cup: Trophy,
  bolt: Zap,
  recap: History,
  locked: LockKeyhole,
  boot: Footprints,
  arrow: ArrowRight,
  roam: Footprints,
  camp: Flame,
  biscuit: Cookie,
  milk: Milk,
  cat: Cat,
  undo: Undo2,
  pin: Pin,
  tide: Mail,
  postbox: Mail,
  cove: Sailboat,
  stamp: Stamp,
  post: Stamp,
  conch: Shell,
  pearl: CircleDot,
  light: Anchor,
  sandbar: Shovel,
  shoals: Fish,
  corn: Wheat,
  crown: Crown,
  hats: ShipWheel,
  chowder: Soup,
  taffy: GlassWater,
  kitchen: CookingPot,
  pie: Croissant,
  bun: CakeSlice,
  tea: Droplets,
  soup: Soup,
  festival: LampCeiling,
  flight: LampCeiling,
  dyes: Palette,
  hollow: CloudMoon,
  storm: CloudLightning,
  arrange: LayoutGrid,
  mint: Vegan,
  move: Move,
  cap: TreePine,
  lily: Flower2,
  balloon: Wind,
  silk: Spool,
  award: Award,
  shell: Shell,
  Spark: Sparkle,
  dot: CircleDot,
  wind: Wind,
  garden: Sprout,
  map: MapIcon,
  fish: Fish,
  shop: Hammer,
  bag: Backpack,
  book: BookOpen,
  trail: Compass,
  wood: Trees,
  Moon,
  Star,
  Sun,
  Leaf,
  Cloud,
  snail: Snail,
  next: ChevronRight,
  close: X,
  meadow: Flower2,
  heart: Heart,
  opal: Gem,
  crew: Users,
  on: Volume2,
  off: VolumeX,
  menu: Menu,
  mill: Wind,
  home: Home,
  screen: Fullscreen,
  leave: LogOut,
  ruin: Castle,
  carrot: Carrot,
  honey: Droplets,
  check: Check,
  relic: Sparkles,
  lake: Waves,
  pet: PawPrint,
  swap: ArrowRightLeft,
  berry: Apple,
  peak: Mountain,
  grove: TreePine,
  rain: CloudRain,
  bench: Armchair,
  lamp: Flame,
  tent: ShoppingBasket,
  tower: SunDim,
  reed: Leaf,
  potato: Sprout,
};
export function icon(name) {
  return createElement(icons[name] || Star, {
    width: 22,
    height: 22,
    'stroke-width': 2.2,
    'aria-hidden': true,
  });
}
export function el(tag, cls, ...children) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.append(...children.filter((c) => c != null));
  return node;
}
export const line = (...nodes) => el('div', 'line', ...nodes);
export const row = (...nodes) => el('div', 'row', ...nodes);
export const note = (text) => el('p', 'note', text);
export const detail = (label, info) =>
  el('div', 'detail', el('strong', '', label), info ? el('small', '', info) : null);
export function button(text, fn, cls = '', name) {
  const b = el('button', cls, name ? icon(name) : null, text || null);
  b.onclick = fn;
  return b;
}
export function tool(text, fn, name) {
  const b = button(null, fn, 'tool', name);
  b.title = text;
  b.setAttribute('aria-label', text);
  return b;
}
export function link(label, panel, name) {
  const b = button(label, null, '', name);
  b.dataset.panel = panel;
  return b;
}
export function command(send) {
  return (label, type, data = {}, ok = true, cls = 'green') => {
    const b = button(label, () => send({ type, ...data }), cls);
    b.dataset.act = type;
    if (data.id != null) b.dataset.id = data.id;
    if (data.col != null) b.dataset.col = data.col;
    if (data.slot != null) b.dataset.slot = data.slot;
    b.disabled = !ok;
    return b;
  };
}
