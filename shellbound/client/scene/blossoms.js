import { walks } from '../../content/walks.js';

// Same specimen in the clearing and on the front of the player's shell.
export function bloom({ orb, rod }, id) {
  const tint = walks[id].tint,
    n = id === 'peak' ? 6 : id === 'cove' ? 4 : 5;
  rod(0x297743, [0, 0, 0], [0, 0.43, 0], 0.037);
  for (const side of [-1, 1])
    orb(side < 0 ? 0x4da849 : 0x7dcb54, side * 0.115, 0.13, 0, 0.078, 0.17, 0.055, -side * 1.04);
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n,
      x = Math.sin(a),
      y = Math.cos(a);
    orb(tint, x * 0.171, 0.443 + y * 0.171, 0, 0.13, 0.182, 0.086, -a);
    orb(0xffefba, x * 0.152, 0.443 + y * 0.152, 0.074, 0.048, 0.089, 0.021, -a);
  }
  orb(0x904126, 0, 0.443, 0.08, 0.14, 0.14, 0.07);
  orb(0xffcb32, 0, 0.45, 0.139, 0.107, 0.107, 0.053);
}
export function garland(deck, part, h) {
  const ids = Object.keys(walks),
    earned = h.flowers ?? Object.keys(h.press ?? {});
  for (const id of earned) {
    const x = [0.51, -0.26, 1.3, -0.99, 2.1, -2.46][ids.indexOf(id)];
    const bud = part(
      deck,
      'album',
      (g) => bloom(g, id),
      x,
      -0.36,
      2.16 * Math.sqrt(1 - (x / 3.65) ** 2),
    );
    bud.name = 'bloom:' + id;
    bud.rotation.x = -0.31;
    bud.scale.setScalar(0.94);
  }
  if (earned.length !== ids.length) return;
  const wings = part(deck, 'album', ({ orb, rod }) => {
    for (const s of [-1, 1]) {
      orb(0x633b69, 0.15 * s, 0.06, 0, 0.144, 0.231, 0.055, -s * 0.63);
      orb(0xffac3f, 0.15 * s, 0.06, 0.034, 0.125, 0.18, 0.043, -s * 0.63);
      orb(0xff7584, 0.11 * s, -0.097, 0.011, 0.111, 0.132, 0.034, s * 0.32);
      orb(0xfffaf3, s * 0.19, 0.14, 0.081, 0.033);
      rod(0x5e3b49, [0, -0.08, 0.055], [s * 0.056, 0.17, 0.055], 0.02);
    }
  });
  wings.name = 'butterflies';
  return (t) => {
    wings.position.set(
      1.16 + Math.cos(t) * 0.92,
      1.07 + 0.25 * Math.sin(t * 3),
      1.2 + Math.sin(t) * 0.48,
    );
    wings.rotation.z = Math.cos(t) * 0.32;
    wings.scale.x = 0.72 + 0.26 * Math.cos(t * 14);
  };
}
