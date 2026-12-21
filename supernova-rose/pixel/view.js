const canvas = document.querySelector('#bloom');
const pen = canvas.getContext('2d');
const sky = document.querySelector('#sky');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const period = 38000;
const palette = [null, '#892549', '#ae3157', '#d74a69', '#ed8fa3', '#438773', '#6aaa91'];
// Original 5 × 7 bitmap numerals. Rows are bit masks from top to bottom.
const font = [
  [14,17,19,21,25,17,14], [4,12,4,4,4,4,14], [14,17,1,2,4,8,31],
  [30,1,1,14,1,1,30], [2,6,10,18,31,2,2], [31,16,16,30,1,1,30],
  [6,8,16,30,17,17,14], [31,1,2,4,8,8,8], [14,17,17,14,17,17,14],
  [14,17,17,15,1,2,12]
];
let elapsed = 0, last = 0, frame = 0, moving = !reduced.matches;

function paint() {
  pen.clearRect(0, 0, canvas.width, canvas.height);
  const cell = canvas.height / 44;
  const pixel = cell / 9;
  for (const {x,y,digit,color} of pixelRose.cells(elapsed / period)) {
    const left = canvas.width / 2 + x * cell * .79 - pixel * 2.5;
    const top = (y + 2.5) * cell - pixel * 3.5;
    pen.fillStyle = palette[color];
    for (let row = 0; row < 7; row++) {
      const bits = font[digit][row];
      const y0 = Math.round(top + pixel * row), y1 = Math.round(top + pixel * (row + 1));
      for (let col = 0; col < 5; col++) {
        if (!(bits & (16 >> col))) continue;
        const x0 = Math.round(left + pixel * col), x1 = Math.round(left + pixel * (col + 1));
        pen.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
    }
  }
}

function stars() {
  const context = sky.getContext('2d');
  const w = sky.width, h = sky.height;
  let seed = 2137;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const count = Math.min(1600, 55 + sky.clientWidth * sky.clientHeight / 1180);
  const unit = Math.max(1, Math.round(w / sky.clientWidth));
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * w), y = Math.floor(random() * h);
    const sparkle = i % 21 === 0;
    const center = Math.abs(x - w / 2) < canvas.width * .45;
    const size = sparkle ? unit * 2 : Math.round(.5 + random() * unit);
    context.fillStyle = ['#cabdf6','#88b5de','#fbd1bf','#b4d4ef'][i % 4];
    context.globalAlpha = (.22 + .6 * random()) * (center ? .4 : 1);
    context.fillRect(x, y, size, size);
    if (sparkle) {
      for (const [a, b] of [[1,0],[-1,0],[0,-1],[0,1]]) {
        context.fillRect(x + a * size, y + b * size, size, size);
      }
    }
  }
}

function resize() {
  for (const layer of [sky, canvas]) {
    const bounds = layer.getBoundingClientRect();
    const scale = Math.min(3, Math.max(2, devicePixelRatio), 3100 / Math.max(bounds.width, bounds.height));
    layer.width = Math.round(bounds.width * scale);
    layer.height = Math.round(bounds.height * scale);
  }
  stars();
  paint();
}
function tick(now) {
  if (now - last >= 1000 / 15) {
    elapsed = (elapsed + now - last) % period;
    last = now;
    paint();
  }
  frame = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame);
  last = performance.now();
  if (moving && !document.hidden) frame = requestAnimationFrame(tick);
}
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', sync);
reduced.addEventListener('change', () => { moving = !reduced.matches; sync(); });
document.addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.key.toLowerCase() === 'f') document.querySelector('#fullscreen').click();
  if (event.code === 'Space' && !event.target.closest('#player')) {
    event.preventDefault();
    moving = !moving;
    sync();
  }
});
resize();
sync();
