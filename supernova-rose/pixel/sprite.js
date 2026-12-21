// One number per pixel, on a fixed grid. A gap lets the sky show through.
// 1–4 are berry inks, 5–6 are the stem. No lighting model or gradients.
const pixelRose = (() => {
  const circle = 2 * Math.PI;
  const wrap = t => t - Math.floor(t);
  const widths = [3,6,8,9,9,9,10,10,11,12,13,13,12,11,11,10,9,8,6,4,2];
  const wing = [0,0,0,0,0,0,0,0,0,3,3,2,2,1,0,0,0,0,0,0,0];

  // A single graphic spiral. Positive phase turns the right edge down.
  function coil(x, y, phase) {
    const v = (y - 5) * 1.56;
    const radius = Math.hypot(x, v);
    if (radius < 1.3) return 4;
    const angle = Math.atan2(v, x) / circle;
    const roll = wrap(radius / 6.2 - (angle - phase));
    if (roll < .24) return 0;
    if (roll < .48) return 4;
    if (roll < .78) return 3;
    return 2;
  }

  // Two paper wraps. The lip nearest the viewer passes from right to left.
  function fold(x, y, width, phase) {
    const a = Math.acos(x / (width + .25)) / circle;
    const band = wrap(a - phase + (y - 7) * .025 + .06);
    const left = band < .53;
    const u = left ? band / .53 : (band - .53) / .47;
    const lip = 6 + (1 - u) * 7 + Math.sin(u * Math.PI) * 1.6;
    const gap = y - lip;
    if (gap < -1.2) return null;
    if (gap < 0) return 0;
    if (gap < 1.4) return 4;
    if (u < .055) return 0;
    if (u < .16 || y > 17) return 1;
    return left ? 3 : 2;
  }

  function cells(rotation) {
    const phase = wrap(rotation + .75);
    const out = [];
    function place(x, y, color, id) {
      if (color) out.push({ x, y, color, digit: (id * 7 + y * 3 + 101) % 10 });
    }
    // The tips and the roll are intentionally offset, like folded paper.
    // Stagger both tips so the silhouette changes as the wraps pass.
    const theta = phase * circle;
    const bend = Math.sin(theta);
    for (const [y, width] of widths.entries()) {
      const offset = Math.round(Math.max(0, 1 - y / 10) * bend * 1.6);
      const left = Math.round(1.4 * Math.sin(theta * 2 + .2));
      const right = Math.round(1.4 * Math.cos(theta * 2 + .4));
      const reach = side => Math.min(15, width + (wing[y + (side < 0 ? left : right)] || 0));
      const lo = -reach(-1) + offset, hi = reach(1) + offset;
      for (let x = lo; x <= hi; x++) {
        const u = x - offset;
        const edge = Math.min(x - lo, hi - x);
        const tip = Math.abs(u) - width;
        const wrapColor = y >= 6 ? fold(u, y, Math.max(width, Math.abs(u)), phase) : null;
        let color = wrapColor ?? (y < 12 ? coil(u, y, phase) : 1);
        if (y === 0 || edge === 0) color = 3;
        // Cut a notch between each flared outer corner and the rolled bud.
        const shoulder = y + (x < 0 ? left : right);
        if (shoulder >= 9 && shoulder < 14) {
          if (tip >= 1) color = tip === wing[shoulder] ? 4 : 3;
          if (tip === 0 && shoulder <= 11) color = 0;
        }
        if (y >= 18) color = y === 20 ? 1 : 2;
        place(x, y, color, x + 15 + (y * y % 13));
      }
    }
    for (let y = 21; y < 40; y++) {
      const t = (y - 20) / 20;
      const x = Math.round(1.27 * Math.sin(t * Math.PI) * Math.sin((t + rotation) * circle));
      place(x, y, y % 4 === 1 ? 6 : 5, (y * y + 2 * y) % 17);
    }
    return out;
  }
  return { cells };
})();
if (typeof module !== 'undefined') module.exports = pixelRose;
