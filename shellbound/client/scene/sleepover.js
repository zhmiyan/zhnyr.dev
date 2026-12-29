import { critter } from './puddle.js';
import { hatchlingDragon } from './dragons.js';
const ink = 0x391f31,
  cream = 0xfff4cf,
  white = 0xfffcf3,
  pink = 0xff937f;
function kitten(parent, part, pose, guest, paired) {
  const fur = guest ? 0xc7b1fb : cream,
    scarf = guest ? 0x395bc1 : 0xde332c,
    sleeping = pose === 'doze';
  const cat = part(parent, null, ({ orb, cone, rod, log }) => {
    orb(0x993f37, 0, 0.026, 0, 0.716, 0.029, 0.474);
    orb(fur, 0, 0.443, 0, 0.465, 0.452, 0.423);
    orb(white, 0, 0.364, 0.238, 0.318, 0.313, 0.243);
    orb(scarf, 0, 0.691, 0, 0.479, 0.138, 0.462);
    cone(scarf, -0.189, 0.526, 0.423, 0.2, 0.411, 0.061, 2.91);
    orb(0xffb231, 0, 0.654, 0.478, 0.075);
    orb(fur, 0, 1.152, 0, 0.673, 0.561, 0.574);
    orb(white, 0, 1.083, 0.359, 0.493, 0.324, 0.253);
    for (const s of [-1, 1]) {
      cone(fur, s * 0.421, 1.592, 0.006, 0.278, 0.676, 0.284, -s * 0.287);
      cone(pink, s * 0.425, 1.599, 0.103, 0.172, 0.457, 0.202, -s * 0.287);
      const x = 0.228 * s;
      if (sleeping) {
        for (const d of [-1, 1]) rod(ink, [x, 1.137, 0.574], [x + 0.092 * d, 1.18, 0.571], 0.021);
      } else {
        orb(ink, x, 1.177, 0.562, 0.082, 0.109, 0.058);
        orb(white, x - 0.021, 1.22, 0.612, 0.025);
      }
      orb(pink, 0.384 * s, 1.067, 0.487, 0.098, 0.052, 0.041);
      rod(ink, [0, 1.038, 0.616], [0.05 * s, 1.012, 0.62], 0.014);
      rod(ink, [0.05 * s, 1.012, 0.62], [0.101 * s, 1.039, 0.605], 0.014);
      for (const j of [-1, 1])
        rod(
          ink,
          [0.494 * s, 1.053 + j * 0.052, 0.372],
          [0.756 * s, 1.061 + j * 0.095, 0.368],
          0.013,
        );
      orb(fur, 0.305 * s, 0.176, 0.31, 0.199, 0.173, 0.198);
      if (pose === 'cocoa') orb(fur, s * 0.247, 0.464, 0.549, 0.127, 0.116, 0.141);
      else if (!(pose === 'wave' && s === (guest ? 1 : -1)))
        orb(fur, 0.393 * s, 0.424, 0.226, 0.136, 0.209, 0.157, 0.182 * s);
    }
    orb(ink, 0, 1.074, 0.616, 0.055, 0.034, 0.028);
    if (pose === 'cocoa') {
      log(scarf, 0, 0.457, 0.587, 0.216, 0.371);
      log(white, 0, 0.639, 0.587, 0.226, 0.057);
      log(0x6b3320, 0, 0.672, 0.587, 0.187, 0.021);
      for (const s of [-1, 1]) orb(white, s * 0.068, 0.688, 0.586, 0.057);
    }
    const sign = guest ? 1 : -1;
    rod(fur, [0.31 * sign, 0.176, -0.118], [0.746 * sign, 0.314, -0.218], 0.109);
    rod(fur, [0.746 * sign, 0.314, -0.218], [0.826 * sign, 0.571, -0.208], 0.109);
    orb(white, 0.826 * sign, 0.579, -0.208, 0.116);
  });
  cat.name = guest ? 'guest-cat' : 'keeper-cat';
  cat.position.set(paired ? (guest ? 0.704 : -0.704) : 0, 0.081, 0.515);
  cat.rotation.y = paired ? (guest ? 0.038 : 0.422) : 0.25;
  if (sleeping) {
    cat.rotation.x = 0.37;
    cat.scale.y = 0.848;
    cat.position.y = 0.245;
  }
  let arm;
  if (pose === 'wave') {
    const s = guest ? 1 : -1;
    arm = part(
      cat,
      null,
      ({ orb, rod }) => {
        rod(fur, [0, 0, 0], [0.285 * s, 0.544, 0.222], 0.113);
        orb(fur, 0.285 * s, 0.544, 0.222, 0.186);
        orb(pink, 0.285 * s, 0.524, 0.395, 0.069);
        for (let i = -1; i <= 1; i++) orb(pink, 0.285 * s + i * 0.075, 0.622, 0.353, 0.033);
      },
      s * 0.421,
      0.56,
      0.217,
    );
  }
  return (time) => {
    if (arm) arm.rotation.z = 0.291 * Math.sin(time * 5);
    cat.scale.y = (sleeping ? 0.848 : 1) + 0.011 * Math.sin(time * 2.15 + (guest ? 1.146 : 0));
  };
}
export function sleepover(parent, part, { poses, pet, dragon, rank }) {
  const tick = [];
  poses.forEach((pose, i) => {
    if (pose) tick.push(kitten(parent, part, pose, i === 1, poses.every(Boolean)));
  });
  if (pet) {
    const companion = critter(parent, part, pet);
    companion.position.set(-1.681, 0.124, 0.151);
    companion.rotation.y = 0.524;
    companion.scale.setScalar(1.172);
    companion.name = 'indoor-pet';
  }
  if (dragon) {
    const { root, flap } = hatchlingDragon(parent, part, dragon, rank);
    root.name = 'dragon:' + dragon;
    root.scale.setScalar(0.921);
    root.rotation.set(-0.258, 0.059, 0);
    tick.push((time) => {
      root.position.set(1.786, 1.951 + Math.sin(time * 1.81) * 0.146, -0.066);
      flap(time);
    });
  }
  return (t) => tick.forEach((f) => f(t));
}
