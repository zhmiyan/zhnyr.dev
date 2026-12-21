// A point is a digit, not a pixel from an image. Rotate its location but keep
// the glyph upright so that a 6 never turns into a 9 during the orbit.
const grid = `@@petals.txt@@`.split('\n');
const colors = ['#7b2464','#9a1b5d','#be1655','#e71852','#ff2a54',
  '#ff5066','#ff8280','#ffb38e','#ffdeaf','#fffbea'];
const period = 120000;
const canvas = document.querySelector('#bloom');
const pen = canvas.getContext('2d');
const lens = document.querySelector('#lens');
const detail = lens.getContext('2d');
const stage = document.querySelector('main');
const pause = document.querySelector('#pause');
const magnify = document.querySelector('#magnify');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const points = [];
const half = (grid.length - 1) / 2;
for (const [y, row] of grid.entries()) {
  for (const [x, digit] of [...row].entries()) {
    if (digit !== '.') points.push({x: x - half, y: y - half, d: Number(digit)});
  }
}
const sprites = document.createElement('canvas');
const selected = {x: 0, y: 0};
let size = 0, elapsed = 0, previous = 0, request = 0;
let playing = !reduced.matches, clean = false;

// Small sprite strip: draw the type and its own halo just once per size.
function makeType() {
  size = Math.max(16, Math.ceil(canvas.width / (grid.length * 1.12)));
  const step = size * 2;
  sprites.width = 10 * step;
  sprites.height = step;
  const ink = sprites.getContext('2d');
  ink.font = `600 ${size * 1.18}px Plex, monospace`;
  ink.textAlign = 'center';
  const measure = ink.measureText('0');
  const base = size + (measure.actualBoundingBoxAscent - measure.actualBoundingBoxDescent) / 2;
  for (const [d, color] of colors.entries()) {
    ink.fillStyle = color;
    ink.shadowColor = color + (d < 3 ? '51' : 'db');
    ink.shadowBlur = size * .44;
    ink.fillText(String(d), d * step + size, base);
  }
}

function paint() {
  const a = elapsed * 2 * Math.PI / period;
  const cos = Math.cos(a), sin = Math.sin(a);
  const mid = canvas.width / 2, cell = canvas.width / (grid.length * 1.12);
  const step = size * 2;
  const zoom = lens.width / 11, center = lens.width / 2;
  pen.clearRect(0, 0, canvas.width, canvas.height);
  if (!lens.hidden) {
    detail.fillStyle = '#0a0309';
    detail.fillRect(0, 0, lens.width, lens.height);
  }
  for (const p of points) {
    const x = p.x * cos - p.y * sin;
    const y = p.x * sin + p.y * cos;
    pen.drawImage(sprites, p.d * step, 0, step, step,
      mid + (x - 1) * cell, mid + (y - 1) * cell, 2 * cell, 2 * cell);
    if (!lens.hidden && Math.abs(x - selected.x) < 7 && Math.abs(y - selected.y) < 7) {
      detail.drawImage(sprites, p.d * step, 0, step, step,
        center + (x - selected.x - 1) * zoom, center + (y - selected.y - 1) * zoom, 2 * zoom, 2 * zoom);
    }
  }
}

function tick(now) {
  if (now - previous >= 1000 / 32) {
    elapsed = (elapsed + now - previous) % period;
    previous = now;
    paint();
  }
  request = requestAnimationFrame(tick);
}

function sync() {
  cancelAnimationFrame(request);
  previous = performance.now();
  if (playing && !document.hidden) request = requestAnimationFrame(tick);
  const label = playing ? 'Pause' : 'Play';
  pause.querySelector('span').textContent = label;
  pause.title = label + ' (Space)';
  pause.setAttribute('aria-label', label);
  document.body.classList.toggle('still', !playing);
}

function inspect(x, y) {
  const rect = canvas.getBoundingClientRect();
  const cell = rect.width / (grid.length * 1.12);
  const dx = x - rect.left - rect.width / 2, dy = y - rect.top - rect.height / 2;
  const factor = Math.min(1, cell * (half - 2) / Math.hypot(dx, dy));
  selected.x = dx * factor / cell;
  selected.y = dy * factor / cell;
  lens.style.left = rect.left + rect.width / 2 + dx * factor + 'px';
  lens.style.top = rect.top + rect.height / 2 + dy * factor + 'px';
  if (!playing) paint();
}

function resize() {
  const width = canvas.getBoundingClientRect().width;
  canvas.width = canvas.height = Math.min(2200, Math.ceil(width * Math.min(3, Math.max(2, devicePixelRatio))));
  makeType();
  if (!lens.hidden) {
    lens.width = lens.height = Math.round(lens.getBoundingClientRect().width * 2);
    inspect(innerWidth / 2, innerHeight / 2);
  }
  paint();
}

function toggleLens() {
  lens.hidden = !lens.hidden;
  magnify.setAttribute('aria-pressed', String(!lens.hidden));
  if (!lens.hidden) resize();
}

function toggleLabels() {
  if (!lens.hidden) toggleLens();
  clean = !clean;
  document.body.classList.toggle('clean', clean);
  for (const part of document.querySelectorAll('header, footer')) part.inert = clean;
}

async function init() {
  for (const [d, color] of colors.entries()) {
    const number = document.createElement('span');
    number.style.color = color;
    number.textContent = d;
    document.querySelector('#digits').append(number);
  }
  await document.fonts.load('600 22px Plex').catch(() => {});
  resize();
  sync();
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('resize', resize);
  reduced.addEventListener('change', () => { playing = !reduced.matches; sync(); });
  pause.onclick = () => { playing = !playing; sync(); };
  document.querySelector('#hide').onclick = toggleLabels;
  magnify.onclick = toggleLens;
  stage.onclick = () => { if (lens.hidden) toggleLabels(); };
  for (const event of ['pointermove', 'pointerdown']) {
    stage.addEventListener(event, e => { if (!lens.hidden) inspect(e.clientX, e.clientY); });
  }
  document.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); pause.click(); }
    if (e.key.toLowerCase() === 'h' || (e.key === 'Escape' && clean)) toggleLabels();
    if (!clean && (e.key.toLowerCase() === 'm' || (e.key === 'Escape' && !lens.hidden))) toggleLens();
  });
}
init();
