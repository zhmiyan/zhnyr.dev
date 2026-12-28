import { hearts } from '../../core/camp.js';
export const wearsCharm = (h) => h.charm ?? hearts(h) >= 2;
// Keep heart counts and reading progress out of the visitor projection.
export function charm(pet, part, h) {
  if (!wearsCharm(h)) return;
  const id = h.pet,
    y = id === 'cove' ? 0.168 : 0.344,
    z = id === 'cove' ? 0.493 : id === 'hollow' ? 0.408 : 0.268;
  const gold = 0xffbe38,
    light = 0xfff1ac;
  const piece = part(
    pet,
    'camp',
    ({ rod, orb, cone, log }) => {
      for (const s of [-1, 1]) rod(0x1b736b, [s * 0.19, 0.08, -0.078], [0, 0, 0], 0.027);
      if (id === 'peak' || id === 'grove') {
        for (let i = 0; i < 5; i++) {
          const a = (i * 2 * Math.PI) / 5;
          cone(gold, 0.07 * Math.sin(a), 0.07 * Math.cos(a), 0.024, 0.062, 0.134, 0.042, -a);
        }
        orb(light, 0, 0, 0.056, 0.049);
        if (id === 'peak') rod(light, [0, 0, 0.035], [0.155, 0.08, 0.03], 0.016);
      } else if (id === 'meadow') {
        orb(gold, 0, -0.026, 0.019, 0.087, 0.105, 0.05);
        log(0xb65d25, 0, 0.038, 0.016, 0.095, 0.056, 0.054);
        rod(0x854021, [0, 0.044, 0], [0.019, 0.114, 0], 0.016);
      } else {
        const tint = id === 'lake' ? 0x58e7ff : id === 'cove' ? 0xffdf9e : 0xddaeff;
        orb(gold, 0, 0, 0.013, 0.109, 0.116, 0.061);
        orb(tint, 0, 0, 0.05, 0.087, 0.095, 0.048);
        orb(0xffffff, -0.022, 0.032, 0.091, 0.023);
        if (id !== 'cove') cone(tint, 0, 0.065, 0.044, 0.074, 0.13, 0.038);
      }
    },
    0,
    y,
    z,
  );
  piece.name = 'keepsake';
}
