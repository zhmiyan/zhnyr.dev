// Ten muted inks for the petal folds and ten for the bare stem.
const petals = ['#58142a','#761933','#922041','#ac2447','#c12b50',
  '#d33a58','#df4c66','#ec6478','#ed7c8d','#efa4a9'];
const greens = ['#0e302b','#143932','#19463d','#205b4a','#277357',
  '#368564','#469879','#5aa889','#7dbea3','#91ceb6'];
const canvas = document.querySelector('#bloom');
const pen = canvas.getContext('2d');
const sky = document.querySelector('#sky');
const night = sky.getContext('2d');
const sprites = document.createElement('canvas');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const model = makeRose();
const view = model.petals.map(() => ({ x: 0, y: 0, z: 0 }));
const turn = Math.PI * 2;
const period = 38000;
let playing = !reduced.matches, elapsed = 0, previous = 0, frame = 0;
let size, pitchY;

function prepareType() {
  pitchY = canvas.height / 100;
  size = Math.max(18, Math.ceil(pitchY));
  const step = 2 * size;
  sprites.width = 10 * step;
  sprites.height = 2 * step;
  const ink = sprites.getContext('2d');
  ink.font = `600 ${size * 1.16}px Plex, monospace`;
  ink.textAlign = 'center';
  const measure = ink.measureText('0');
  const base = size + (measure.actualBoundingBoxAscent - measure.actualBoundingBoxDescent) / 2;
  for (const [i, color] of [...petals, ...greens].entries()) {
    const d = i % 10;
    ink.fillStyle = color;
    ink.shadowColor = color + '62';
    ink.shadowBlur = size * .39;
    ink.fillText(String(d), d * step + size, base + (i < 10 ? 0 : step));
  }
}

function digit(x, y, ink, alpha) {
  const step = size * 2;
  pen.globalAlpha = alpha;
  pen.drawImage(sprites, ink % 10 * step, ink < 10 ? 0 : step, step, step,
    canvas.width / 2 + (x - 1) * pitchY, (y - 1) * pitchY, 2 * pitchY, 2 * pitchY);
}

// Bin the projected points once per frame. The closest folds hide the ones
// behind, with a narrow fade where two glyphs would otherwise collide.
const stride = 72;
const heads = new Int32Array(stride * 54);
const next = new Int32Array(view.length);
const offsets = [-stride-1, -stride, -stride+1, -1, 0, 1, stride-1, stride, stride+1];
function bin(p) { return Math.floor(p.x + 36) + stride * Math.floor(p.y * .86 + 2); }

function visibility(i) {
  const p = view[i];
  let alpha = 1;
  const index = bin(p);
  for (const offset of offsets) {
    for (let k = heads[index + offset]; k !== -1; k = next[k]) {
      const q = view[k];
      if (q.z <= p.z) continue;
      const dx = (q.x - p.x) / .85, dy = (q.y - p.y) / 1.1;
      const distance = dx * dx + dy * dy;
      if (distance >= 1) continue;
      const cover = Math.min(1, (q.z - p.z) * 2) * Math.min(1, (1 - distance) * 2.1);
      alpha = Math.min(alpha, 1 - cover);
      if (alpha <= .04) return 0;
    }
  }
  return alpha;
}

function paint() {
  const angle = elapsed % period / period * turn;
  pen.clearRect(0, 0, canvas.width, canvas.height);
  for (const p of model.stem) {
    const q = project(p, angle);
    digit(q.x + p.side * .4, q.y, p.ink, .9);
  }
  heads.fill(-1);
  for (let i = 0; i < view.length; i++) {
    const index = bin(project(model.petals[i], angle, view[i]));
    next[i] = heads[index];
    heads[index] = i;
  }
  for (let i = 0; i < view.length; i++) {
    const visible = visibility(i);
    if (!visible) continue;
    const p = view[i];
    const point = model.petals[i];
    digit(p.x, p.y, point.ink, visible * (point.rim ? 1 : .92));
  }
  pen.globalAlpha = 1;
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
