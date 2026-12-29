import { Group } from 'three';
const cream = 0xfff6cf,
  ink = 0x211a38,
  orange = 0xff8b3c,
  blue = 0x82b6ee;
function kitten(parent, part, ginger) {
  const c = ginger ? orange : blue;
  const cat = part(parent, null, ({ orb, rod, cone, box }) => {
    orb(c, 0, 0, 0, 0.241, 0.204, 0.188);
    orb(cream, 0, -0.074, 0.052, 0.207, 0.128, 0.145);
    for (const s of [-1, 1]) {
      cone(c, s * 0.156, 0.168, 0, 0.105, 0.225, 0.099, -s * 0.26);
      cone(0xff9690, s * 0.169, 0.182, 0.051, 0.058, 0.148, 0.059, -s * 0.26);
      orb(ink, s * 0.087, -0.003, 0.182, 0.033, 0.048, 0.024);
      orb(cream, s * 0.087 - 0.007, 0.018, 0.198, 0.012);
      orb(0xff8592, s * 0.146, -0.054, 0.151, 0.047, 0.026, 0.019);
      rod(ink, [0, -0.065, 0.202], [s * 0.031, -0.076, 0.199], 0.009);
      orb(cream, s * 0.122, -0.189, 0.164, 0.063, 0.044, 0.064);
      for (let j = 0; j < 2; j++)
        rod(
          ink,
          [s * 0.178, -0.042 - j * 0.034, 0.122],
          [s * 0.254, -0.016 - j * 0.064, 0.11],
          0.006,
        );
    }
    orb(ink, 0, -0.041, 0.209, 0.022, 0.016, 0.014);
    box(ginger ? 0xd75e21 : 0x466cb7, 0, 0.13, 0.14, 0.04, 0.068, 0.021);
  });
  cat.name = ginger ? 'ginger' : 'sapphire';
  cat.rotation.x = -0.91;
  return cat;
}
export function origami(scene, part) {
  const boat = new Group();
  scene.add(boat);
  boat.name = 'origami';
  part(boat, null, ({ orb, box, rod, cone }) => {
    orb(0x093453, 0, 0.081, 0.073, 0.52, 0.015, 0.338);
    orb(0x71dbeb, 0, 0.106, 0.095, 0.563, 0.014, 0.306);
    orb(0x19607b, 0, 0.123, 0.082, 0.516, 0.014, 0.268);
    // Raised paper flaps with a crease from the center to each tip.
    box(0xffc97d, 0, 0.184, 0.137, 0.603, 0.088, 0.261);
    for (const s of [-1, 1]) {
      box(cream, s * 0.266, 0.292, 0.281, 0.509, 0.16, 0.057, s * 0.35, -0.24, s * 0.17);
      box(0xffdc9e, s * 0.236, 0.244, 0.312, 0.437, 0.077, 0.048, s * 0.27, -0.24, s * 0.17);
      rod(0xe36837, [0, 0.281, 0.327], [0.513 * s, 0.451, 0.202], 0.023);
      box(cream, s * 0.276, 0.326, -0.072, 0.495, 0.14, 0.049, s * 0.385, 0.23, -s * 0.338);
      rod(0xfff9e4, [0.465 * s, 0.32, 0.197], [0.541 * s, 0.493, 0.017], 0.041);
    }
    cone(cream, 0, 0.314, 0.295, 0.205, 0.27, 0.069);
    orb(0xf67b38, 0, 0.33, 0.359, 0.051);
  });
  const sailor = kitten(boat, part, false),
    guest = kitten(boat, part, true);
  const foam = part(boat, null, ({ orb }) => {
    for (let j = 0; j < 8; j++)
      for (const s of [-1, 1])
        orb(
          0x9bfff6,
          (0.233 + j * 0.021) * s,
          0.101,
          0.18 + j * 0.085,
          0.049 - j * 0.003,
          0.02,
          0.061 - j * 0.003,
        );
  });
  return {
    boat,
    seat(pair) {
      guest.visible = pair;
      sailor.position.set(pair ? -0.177 : 0, 0.475, 0.055);
      guest.position.set(0.177, 0.475, 0.055);
      for (const cat of [sailor, guest]) cat.scale.setScalar(pair ? 0.754 : 1);
    },
    bob(t, moving, angle) {
      boat.rotation.z = Math.sin(t * 3) * 0.042;
      boat.rotation.y = 0.09 * Math.cos(t * 1.91);
      foam.visible = moving;
      foam.rotation.y = angle;
      boat.position.y = 0.012 * Math.sin(t * 3.1);
    },
  };
}
