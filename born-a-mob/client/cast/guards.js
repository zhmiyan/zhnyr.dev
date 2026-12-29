import { group, sides, sat, ease, ink, plum, coral, wine, honey, gold, white } from './clay.js';
import { royalGuard } from './champion.js';

const steel = 0x8394bf, silver = 0xdce9fa;
const red = [wine, coral];

function tunic(p, kind) {
  const plate = kind === 'knight';
  p.drum(kind === 'mage' ? [0x562273, 0xbe497f] : red, 0, .221, 0, .25, .336, .52);
  p.ball(plate ? [0x474965, steel] : red, 0, .391, 0, .35, .309, .252);
  p.drum(plum, 0, .16, 0, .326, .337, .108);
  p.box(gold, 0, .16, .32, .157, .114, .049);
  // The swallowtail mantle and gold lozenge read from behind as well.
  for (const d of sides) {
    p.box(red, d * .156, .217, -.32, .37, .741, .094, .433, 0, d * .127);
    if (kind === 'archer') {
      p.drum(plum, .16 * d, .67, -.327, .028, .028, .665, -.43, 0, -.29 * d);
      p.gem(honey, .231 * d, .964, -.464, .077, .16, .071, -.43, 0, -.29 * d);
    }
  }
  p.gem(gold, 0, .24, -.38, .13, .19, .064, .433);
  p.ball(coral, 0, .583, 0, .395, .152, .351);
  p.gem(honey, 0, .526, .315, .099, .123, .075);
}

function hood(p, kind) {
  const mage = kind === 'mage', archer = kind === 'archer', heavy = kind === 'knight';
  p.ball(archer || mage ? red : [plum, steel], 0, .251, -.025, .431, .415, .41);
  p.ball(ink, 0, .223, .171, .367, .295, .286);
  for (const d of sides) {
    p.bead(honey, .134 * d, .222, .431, .045, .082, .026, -.08, .297 * d, -.12 * d);
    if (!archer && !mage) {
      p.box(heavy ? steel : silver, .32 * d, .163, .198, .16, .328, .262, .03, .51 * d);
      p.bead(gold, .415 * d, .281, .149, .07, .069, .063);
    }
  }
  if (mage) {
    p.ball([plum, 0x97428d], 0, .433, 0, .633, .094, .594);
    p.rim(gold, 0, .438, 0, .551, .037);
    p.drum([0xad3279, 0x55265d], 0, .66, -.045, .177, .405, .474, -.196, 0, .219);
    p.drum(coral, 0, .562, -.011, .353, .4, .125, -.196, 0, .219);
    p.gem(honey, 0, .575, .363, .089, .113, .059);
    p.drum([0x592758, 0xeb4986], -.163, .898, -.147, .018, .182, .428, -.65, 0, .994);
    p.bead(gold, -.346, .993, -.219, .087, .095, .085);
  } else if (archer) {
    p.ball([0xac273a, 0xff712a], 0, .477, -.096, .464, .28, .493, -.287);
    p.drum([coral, 0xffa13d], 0, .582, -.361, .034, .306, .541, -.964);
    p.box([0xff7b26, coral], 0, .446, .249, .677, .14, .369, -.061);
    p.gem(honey, 0, .447, .446, .094, .118, .047);
    p.ball(white, .329, .658, -.273, .097, .302, .092, -.574, 0, -.504);
  } else {
    p.ball(heavy ? [plum, steel] : [steel, silver], 0, .42, -.021, .469, .323, .438);
    p.drum(heavy ? gold : coral, 0, .382, 0, .457, .48, .108);
    p.box(heavy ? gold : silver, 0, .365, .414, .67, .112, .125);
    p.box(gold, 0, .48, .384, .092, .233, .13, -.22);
    p.drum(gold, 0, .732, -.057, .118, .161, .132);
    p.ball(red, 0, .794, -.219, .153, .184, .358, .129);
    p.ball([wine, coral], 0, .665, -.475, .132, .153, .268, -.729);
    if (heavy) {
      p.box(steel, 0, .108, .385, .5, .149, .176);
      for (const d of sides) {
        p.drum([gold, honey], .462 * d, .543, -.059, .01, .144, .457, -.3, 0, -.66 * d);
        p.box(ink, d * .07, .108, .473, .051, .098, .034);
      }
    }
  }
}

export function blade(p, x, y, z, large) {
  p.drum(plum, x, y, z, .052, .052, .392, .22);
  p.gem(gold, x, y - .205, z - .046, .082, .092, .082);
  p.box(gold, x, y + .158, z + .035, large ? .53 : .406, .103, .14, .22);
  p.gem(coral, x, y + .172, z + .124, .081, .084, .05);
  p.cut([steel, white], [[-.079, 0], [-.109, .565], [0, .756], [.109, .565], [.079, 0]], .072,
    x, y + .186, z + .04, large ? 1.39 : 1, large ? 1.27 : 1, 1, .22);
  p.gem(white, x, y + .47, z + .221, .036, .292, .034, .22);
}

export function shield(p, x, y, z) {
  const kite = [[-.303, .241], [0, .317], [.303, .241], [.283, -.105], [0, -.379], [-.283, -.105]];
  p.cut([0xd27321, honey], kite, .111, x, y, z);
  p.cut(red, kite, .081, x, y, z + .069, .81, .81);
  p.gem(honey, x, y, z + .153, .128, .194, .073);
}

function arm(p, kind, d) {
  const heavy = kind === 'knight';
  const bow = d < 0 && kind === 'archer';
  const x = .102 * d, y = bow ? -.092 : -.287, z = bow ? .293 : .17;
  p.box(plum, .049 * d, y * .5, z * .5, .175, .37, .19, bow ? -1.25 : -.479, 0, .286 * d);
  p.ball(heavy ? [steel, silver] : red, .018 * d, -.023, .006, .193, .166, .189);
  p.bead([plum, wine], x, y, z, .138, .139, .138);
  if (d === 1) {
    if (heavy) shield(p, x + .113, y + .039, z + .169);
    if (kind === 'squire') {
      p.drum(gold, x, y, z + .13, .224, .236, .11, Math.PI / 2);
      p.ball(coral, x, y, z + .171, .184, .184, .08);
      p.bead(honey, x, y, z + .252, .069, .069, .037);
    }
  } else if (kind === 'archer') {
    p.line(gold, .06, [[x, y + .589, z - .234], [x, y + .39, z + .05], [x, y, z + .136],
      [x, y - .39, z + .05], [x, y - .589, z - .234]]);
    p.drum(white, x, y, z - .233, .017, .017, 1.16);
    p.drum(plum, x, y + .122, z + .158, .026, .026, .865, Math.PI / 2);
    p.gem(white, x, y + .12, z + .579, .095, .087, .169);
  } else if (kind === 'mage') {
    p.drum(0x813748, x, y + .18, z, .053, .069, 1.285);
    p.drum(gold, x, y + .763, z, .17, .076, .19);
    p.gem([0x9625d5, 0xffb7fb], x, y + 1.01, z, .197, .28, .196);
    p.bead(white, x - .062, y + 1.062, z + .11, .044, .073, .046);
  } else blade(p, x, y, z, heavy);
}

function boot(p) {
  p.box(plum, 0, -.131, 0, .197, .346, .218);
  p.box([ink, wine], 0, -.317, .055, .256, .226, .363);
  p.box(ink, 0, -.404, .055, .266, .072, .365);
  p.box(gold, 0, -.239, .156, .134, .069, .062);
}

// Each step covers the same ground as the sim: the stance foot travels back
// linearly for half a cycle and the free foot lifts and swings through.
export function stride(phase) {
  const t = (phase % (2 * Math.PI)) / Math.PI;
  return t < 1 ? { travel: .218 - .436 * t, lift: 0 }
    : { travel: .218 * Math.cos(Math.PI * t), lift: -.167 * Math.sin(Math.PI * t) };
}

export function toyGuard(root, { piece, materials }, kind) {
  const large = kind === 'champion';
  if (large) kind = 'knight';
  const heavy = kind === 'knight', ranged = kind === 'archer', mage = kind === 'mage';
  root.scale.setScalar(large ? 1.38 : heavy ? 1.107 : mage ? .986 : .954);
  const hip = piece(root, `${kind}-coat`, p => tunic(p, kind));
  const head = piece(hip, `${kind}-helm`, p => hood(p, kind));
  head.position.set(0, .61, .023);
  const arms = [], legs = [];
  for (const d of sides) {
    const hand = piece(hip, `${kind}-arm${d}`, p => arm(p, kind, d));
    hand.name = d < 0 ? 'weapon' : 'guard';
    hand.position.set(.34 * d, .438, .049);
    arms.push(hand);
    legs.push(piece(root, 'boot', boot));
  }
  const pieces = [hip, head, ...legs, ...arms];
  function pose({ beat, breathe, gait, draw, thrust, recoil, hit, walk }) {
    const swing = gait * Math.cos(beat);
    hip.position.set(.038 * swing, .437 + .046 * gait * Math.abs(Math.sin(beat)) + breathe * .018 - .085 * draw, .067 * thrust);
    hip.rotation.set(.13 * gait - .17 * draw + .32 * thrust - .29 * hit, -.148 * swing - .44 * draw + .6 * thrust, -.064 * swing + .19 * hit);
    head.rotation.set(-.237 - .098 * gait + .21 * draw - .16 * hit, -.54 * hip.rotation.y, .044 * breathe);
    arms[0].rotation.set((ranged ? -.57 : .13) + .44 * swing - (ranged ? .45 : 1.18) * draw + (ranged ? .1 : 1.03) * thrust - .21 * recoil,
      -.11 - .24 * draw + .41 * thrust, (mage ? .16 : ranged ? .27 : .393) + .31 * draw - .35 * thrust);
    arms[1].rotation.set(-.273 - .404 * swing - .499 * draw + .351 * thrust, -.251 + .51 * draw, -.13 - .21 * draw);
    for (let i = 0; i < 2; i++) {
      const { travel, lift } = stride(beat + i * Math.PI);
      legs[i].position.set(.166 * sides[i], .44 + lift * gait, travel * gait * walk);
      legs[i].rotation.x = -lift * gait * 1.46;
    }
    for (const mesh of pieces) mesh.material = hit > .61 ? materials.flash : materials.enamel;
  }
  return { pose, hip, head, arms, legs };
}

export function makeGuard(stage, kit, f) {
  const root = group(stage, `actor:${f.id}`);
  const rig = f.kind === 'champion' && kit.knight
    ? royalGuard(root, kit, { blade, shield, stride }) : toyGuard(root, kit, f.kind);
  let first = true, age = f.id * 2.39996, beat = age, gait = 0, hit = 0, thrust = 0, recoil = 0, winding = false;
  function update(e, s, dt) {
    root.position.set(e.x, 0, e.z);
    age += dt * 4;
    const ready = e.wind > 0;
    const angle = Math.atan2((ready ? e.tx : s.player.x) - e.x, (ready ? e.tz : s.player.z) - e.z);
    const delta = angle - root.rotation.y;
    root.rotation.y = first ? angle : root.rotation.y + ease(0, Math.atan2(Math.sin(delta), Math.cos(delta)), ready ? 24 : 13, dt);
    first = false;
    const speed = Math.hypot(e.vx, e.vz);
    gait = ease(gait, sat(speed / 1.23), 22, dt);
    const walk = (e.vx * Math.sin(angle) + e.vz * Math.cos(angle)) < 0 ? -1 : 1;
    beat += dt * speed * Math.PI / (.436 * root.scale.x);
    const draw = ready ? .26 + .74 * sat(1 - e.wind / e.windMax) : 0;
    thrust = Math.max(0, thrust - 4.1 * dt);
    hit = Math.max(0, hit - 6 * dt);
    recoil = Math.max(0, recoil - 5 * dt);
    if (winding && !ready) thrust = 1;
    winding = ready;
    for (const ev of s.events) {
      if (ev.type === 'hit' && ev.target === e.id) hit = 1;
      if (ev.source === e.id && (ev.type === 'strike' || ev.type === 'shot')) thrust = recoil = 1;
    }
    rig.pose({ beat, breathe: Math.sin(age), gait, draw, thrust, recoil, hit, walk });
  }
  return { root, rig, kind: f.kind, update, dispose: rig.dispose };
}
