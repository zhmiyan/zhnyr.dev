// Model units are hundredths of the canvas height. The camera is slightly
// above the rim so the front remains visible along with the spiral inside.
const tilt = 20 * Math.PI / 180;
const up = Math.cos(tilt), forward = Math.sin(tilt);
const neck = 44;

function project(point, angle, target = {}) {
  // Looking down the stem, the right edge moves towards the viewer.
  const c = Math.cos(angle), s = Math.sin(angle);
  const depth = point.x * s + point.z * c;
  target.x = point.x * c - point.z * s;
  target.y = neck - point.y * up + depth * forward;
  target.z = point.y * forward + depth * up;
  return target;
}

// Grow from a small, tightly furled heart to open, rolled-back outer petals.
// u runs across a petal, t follows it up from the base to its lip.
function petalPoint(index, u, t) {
  const open = index / 17;
  const size = 2.1 + 23.7 * open ** .86;
  const arc = 1.66 - .78 * open;
  const edge = Math.abs(u);
  const angle = .51 + index * 2.39996 + u * arc + (t - 1) * (.76 - .38 * open);
  const curl = Math.max(0, (t - .72) / .28);
  const roll = curl * curl;
  const fold = Math.sin(u * 4 + index) + .36 * Math.cos(9 * u - index);
  const radius = size * (.055 + .85 * Math.sin(t * 1.78) + (.27 * open - .15) * roll)
    * (1 + .19 * u - .13 * edge ** 3 + .043 * fold * t);
  const height = 37 - 16.8 * open ** 2.05 + 1.45 * Math.sin(2.2 * index);
  const crest = height * (1 - (.14 + .26 * open) * edge ** 2.4 + .08 * u) + (1 + open) * fold;
  const y = crest * Math.sin(t * 1.58) - roll * (1.2 + 2.8 * open);
  return { x: radius * Math.cos(angle), y, z: radius * Math.sin(angle) };
}

function makeRose() {
  const petals = [], stem = [];
  let state = 17;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  for (let i = 0; i < 18; i++) {
    const open = i / 17;
    const rows = Math.round(34 - 5 * open);
    for (let row = 0; row <= rows; row++) {
      const t = row / rows;
      // Outer petals hide the lower part of the inner whorls.
      if (open < .72 && t < .43) continue;
      const middle = petalPoint(i, 0, t);
      const span = 2 * Math.hypot(middle.x, middle.z) * (1.66 - .78 * open);
      const columns = Math.max(3, Math.round(span / .88));
      for (let j = 0; j <= columns; j++) {
        const u = 2 * j / columns - 1;
        const p = petalPoint(i, u, t);
        // Keep the edge legible in silhouette. Fade the recessed faces instead
        // of filling the cup with equally bright numbers.
        const lip = Math.max(0, 1 - (rows - row) / 4);
        const light = 2.15 + 2.85 * t + 3.85 * lip + .85 * Math.sin(u * 3 + i) + (random() - .5) * 2.1;
        p.ink = Math.min(9, Math.max(0, Math.round(light)));
        p.rim = row === rows;
        petals.push(p);
      }
    }
  }
  // Nothing sprouts from this stem. Its slight bend is in the same rotating
  // coordinate system as the flower, and the tip stays on the axis.
  for (let i = 0; i <= 43; i++) {
    const t = i / 43;
    const x = -1.8 * Math.sin(t * 2 * Math.PI) * Math.sin(t * Math.PI);
    const z = .8 * Math.sin(t * Math.PI);
    for (const side of [-1, 1]) {
      stem.push({ x, y: 1.3 - 54.7 * t, z, side, ink: 13 + Math.floor(random() * 5) });
    }
  }
  return { petals, stem };
}

if (typeof module !== 'undefined') module.exports = { makeRose, project };
