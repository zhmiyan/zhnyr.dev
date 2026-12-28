// Local rig offsets only. Clock and gesture ID are from the same server for both partners.
export function motion(book, move, now, reduce) {
  if (!move) return null;
  const { id, start, side = 1 } = move;
  const t = (now - start) / book.gestures[id].ms;
  if (t < 0 || t >= 1) return null;
  const f = reduce ? 0.35 : t;
  const a = Math.PI * 2 * f,
    w = Math.sin(4 * a),
    pulse = Math.sin(Math.PI * f),
    beat = Math.abs(w);
  const m = { left: [0, 0, 0], right: [0, 0, 0], dip: 0, turn: 0, tilt: 0, rise: 0, step: 0 };
  const both = (x, y, z) => {
    m.left = [x, -y, -z];
    m.right = [x, y, z];
  };
  switch (id) {
    case 'wave':
      m.left = [0.34, 0, -2.37 - 0.39 * w];
      m.tilt = 0.09;
      break;
    case 'bow':
      m.dip = -0.98 * pulse;
      both(-0.45 * pulse, 0, 0.08);
      break;
    case 'cheer':
      both(0.3, 0, 2.46 + 0.24 * w);
      m.rise = 0.21 * beat;
      break;
    case 'clap':
      both(1.33, 0, -0.4 - 0.59 * beat);
      break;
    case 'heart':
      both(1.95, 0, -0.89);
      m.tilt = 0.09 * Math.sin(a);
      break;
    case 'think':
      m.left = [1.95, 0, 0.66];
      m.right = [1.25, 0, -1];
      m.tilt = 0.17 * pulse;
      break;
    case 'stretch':
      both(0, 0, 1.3 + pulse * 1.43);
      m.tilt = 0.24 * Math.sin(a);
      break;
    case 'twirl':
      both(0.16, 0, 1.45);
      m.turn = 2 * a;
      m.rise = 0.08 * beat;
      break;
    case 'shuffle':
      both(0.82, 0, 0.9 + 0.4 * w);
      m.step = 0.65 * w;
      m.tilt = -0.18 * w;
      m.rise = 0.095 * beat;
      break;
    case 'curtsy':
      both(0.1, 0, 0.8);
      m.dip = -0.34 * pulse;
      m.rise = -0.14 * pulse;
      m.step = 0.65 * pulse;
      break;
    case 'salute':
      m.left = [2.28, 0, 0.24];
      m.dip = -0.16 * pulse;
      break;
    case 'flower':
      both(0.23, 0, 1.7 + 0.81 * Math.sin(3 * a));
      m.turn = a;
      m.tilt = 0.21 * w;
      m.rise = 0.15 * beat;
      break;
    case 'duet':
      both(1.22, 0, 0.85 + 0.38 * w);
      m.tilt = 0.19 * w * side;
      m.step = 0.52 * w * side;
      m.rise = 0.08 * beat;
      m.turn =
        side * (0.46 * Math.sin(2 * a) + Math.PI * 2 * Math.max(0, Math.min(1, (f - 0.4) * 4)));
      break;
  }
  if (reduce) {
    m.turn = 0;
    m.rise = 0;
    m.step = 0;
  }
  const strength = reduce ? 1 : Math.min(1, f * 10, (1 - f) * 10);
  for (const k of ['dip', 'tilt', 'rise', 'step']) m[k] *= strength;
  for (const arm of [m.left, m.right]) for (let i = 0; i < 3; i++) arm[i] *= strength;
  return m;
}
