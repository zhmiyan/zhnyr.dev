// A dark botanical portrait. Only the positions move: all type stays upright.
const grid = `@@petals.txt@@`.split('\n');
const petals = ['#540b32','#800f3a','#b1073f','#dc103f','#ff1c49',
  '#ff385b','#ff6f83','#ff9fa6','#ffd0ba','#fff5ea'];
const leaves = ['#155350','#117258','#158960','#17a675','#2bc48b',
  '#49d695','#67e9aa','#97f3c9','#c8ffce','#f4ffe4'];
const canvas = document.querySelector('#bloom');
const pen = canvas.getContext('2d');
const sky = document.querySelector('#sky');
const night = sky.getContext('2d');
const sprites = document.createElement('canvas');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const points = [];
const turn = Math.PI * 2;
const period = 120000;
let playing = !reduced.matches, elapsed = 0, previous = 0, frame = 0;
let size, pitchY;

// The map has two ten-stop palettes: 0–9 for petals, a–j for the greens.
// The latter are also painted as 0–9; a dot is empty sky.
for (const [row, line] of grid.entries()) {
  for (const [col, glyph] of [...line].entries()) {
    if (glyph === '.') continue;
    const x = (col + .5) / line.length - .5;
    const y = (row + .5) / grid.length - .5;
    const ink = parseInt(glyph, 20);
    const depth = ink < 10 ? Math.sqrt(Math.max(0, 1 - 3.9 * x * x)) : 1 - Math.abs(x);
    points.push({ x, y, ink, depth });
  }
}

function prepareType() {
  pitchY = canvas.height * .89 / grid.length;
  size = Math.max(18, Math.ceil(pitchY));
  const step = 2 * size;
  sprites.width = 10 * step;
  sprites.height = 2 * step;
  const ink = sprites.getContext('2d');
  ink.font = `600 ${size * 1.22}px Plex, monospace`;
  ink.textAlign = 'center';
  const measure = ink.measureText('0');
  const base = size + (measure.actualBoundingBoxAscent - measure.actualBoundingBoxDescent) / 2;
  for (const [i, color] of [...petals, ...leaves].entries()) {
    const d = i % 10;
    ink.fillStyle = color;
    ink.shadowColor = color + (d <= 2 ? '65' : 'cf');
    ink.shadowBlur = size * .48;
    ink.fillText(String(d), d * step + size, base + (i < 10 ? 0 : step));
  }
}

function paint() {
  // Clockwise elliptical orbits give the petals parallax around the stem.
  // The root stays planted, never flipping the portrait over or edge-on.
  const angle = elapsed / period * turn - Math.PI / 2;
  const s = Math.sin(angle), c = Math.cos(angle);
  const w = canvas.width, h = canvas.height, step = size * 2;
  pen.clearRect(0, 0, w, h);
  for (const {x, y, ink, depth} of points) {
    const radius = (.5 - y) * (.025 + .033 * depth);
    const u = x * (.89 + .026 * s) + radius * c;
    const v = y * .89 + radius * (.29 * s + .44 * x * c);
    pen.drawImage(sprites, ink % 10 * step, ink < 10 ? 0 : step, step, step,
      (.5 + u) * w - pitchY, (.5 + v) * h - pitchY, 2 * pitchY, 2 * pitchY);
  }
}

// Seeded pinpricks and occasional diffraction spikes. No photographic sky.
function drawSky() {
  const scale = Math.min(2, devicePixelRatio);
  const w = sky.clientWidth, h = sky.clientHeight;
  sky.width = Math.round(w * scale);
  sky.height = Math.round(h * scale);
  night.scale(scale, scale);
  let state = 1843;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const count = Math.min(6200, Math.round(w * h / 680) + 210);
  for (let i = 0; i < count; i++) {
    const x = random() * w, y = random() * h;
    const brightness = random() ** 4;
    const color = ['#bfd6ff', '#ebf1ff', '#fff6e9', '#c3d3ff'][i % 4];
    const r = .32 + .85 * brightness;
    const center = Math.abs(x - w / 2) < canvas.clientWidth * .43;
    night.globalAlpha = (.23 + .74 * random()) * (center ? .48 : 1);
    if (brightness > .89) {
      const radius = r * (brightness > .98 ? 11 : 5);
      const halo = night.createRadialGradient(x, y, 0, x, y, radius);
      halo.addColorStop(0, color + 'ea');
      halo.addColorStop(.21, color + '46');
      halo.addColorStop(1, color + '00');
      night.fillStyle = halo;
      night.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      if (brightness > .98) {
        night.beginPath();
        night.moveTo(x, y - 8); night.lineTo(x, y + 8);
        night.moveTo(x - 5, y); night.lineTo(x + 5, y);
        night.strokeStyle = halo;
        night.lineWidth = .9;
        night.stroke();
      }
    }
    night.fillStyle = color;
    night.beginPath();
    night.arc(x, y, r, 0, turn);
    night.fill();
  }
}

function tick(now) {
  if (now - previous >= 1000 / 25) {
    elapsed = (elapsed + now - previous) % period;
    previous = now;
    paint();
  }
  frame = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame);
  previous = performance.now();
  if (playing && !document.hidden) frame = requestAnimationFrame(tick);
}
function resize() {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(2600 / rect.height, Math.max(2, devicePixelRatio));
  canvas.width = Math.round(rect.width * scale);
  canvas.height = Math.round(rect.height * scale);
  prepareType();
  drawSky();
  paint();
}
async function init() {
  await document.fonts.load('600 22px Plex').catch(() => {});
  resize();
  sync();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => { playing = !reduced.matches; sync(); });
  document.addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key.toLowerCase() === 'f') document.querySelector('#fullscreen').click();
    if (event.code === 'Space' && !event.target.closest('#player')) {
      event.preventDefault();
      playing = !playing;
      sync();
    }
  });
}
init();
