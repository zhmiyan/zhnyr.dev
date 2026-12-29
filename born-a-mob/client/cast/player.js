import { LatheGeometry, Vector2 } from 'three';
import { group, sides, ink, rose, gold, honey, coral, sat, ease } from './clay.js';

function jelly(p) {
  // A drop pulled up from a flat footprint, not a floating sphere. Tint the
  // meniscus deep blue, the upper dome near-white mint.
  const profile = [[0, 0], [.38, 0], [.5, .022], [.605, .08], [.675, .17], [.704, .31], [.695, .46],
    [.657, .61], [.605, .745], [.531, .859], [.442, .958], [.323, 1.036], [.17, 1.09], [0, 1.107]];
  p.add(new LatheGeometry(profile.map(v => new Vector2(...v)), 36), [0x008997, 0x32ffd1]);
}

function leaf(p) {
  p.line(0x208449, .038, [[0, -.06, 0], [.03, .13, -.02], [.12, .22, -.1]]);
  for (const d of sides) {
    const y = .17 + .045 * d;
    p.ball(d > 0 ? [0x48b627, 0xeeff63] : [0x1c9347, 0x9af534], .15 * d, y, -.10, .213, .068, .125, .15, .33 * d, .41 * d);
    p.line(0xe3ff7b, .013, [[0, .184, -.055], [.135 * d, y + .055, -.09], [.283 * d, y + .077, -.149]]);
  }
}

function flares(p, form) {
  const ice = form === 'frost', fire = form === 'ember';
  const shade = ice ? [0x287ce2, 0xedffff] : fire ? [0xff4829, 0xffcf26] : [0x128f51, 0xd5f42f];
  for (const d of sides) {
    // Fins are on the back so the face stays legible through all forms.
    for (let i = 0; i < 3; i++) {
      const x = d * (.45 + .104 * i), y = .79 - .14 * i, z = -.31 + .143 * i;
      const len = .36 - .04 * i, angle = -d * (.69 + .3 * i);
      if (ice) p.gem(shade, x, y, z, .16, len, .17, -.28, .2, angle);
      else if (fire) {
        p.ball(shade, x, y, z, .156, len * .89, .15, -.32, 0, angle);
        p.drum(0xffb526, x + d * .102, y + .14, z - .11, 0, .122, .41, -.4, 0, angle * .41);
      } else {
        p.ball(shade, x, y, z, .153, len, .104, -.53, 0, angle);
        p.gem(0xffddd1, x + .188 * d, y + .156, z - .075, .072, .143, .076, -.33, 0, angle);
      }
    }
  }
}

function coronet(p) {
  p.rim(0xe1811e, 0, -.02, 0, .315, .068);
  p.rim(honey, 0, .035, 0, .33, .04);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = Math.sin(a), z = Math.cos(a);
    const h = i % 2 ? .19 : .28;
    p.cut([0xf99814, honey], [[-.177, .031], [0, h], [.177, .031]], .069,
      x * .3, 0, z * .3, 1, 1, 1, .18 * z, a);
    p.bead(gold, .34 * x, h, .34 * z, .052, .052, .052);
  }
  p.gem(coral, 0, .094, .374, .086, .11, .06);
}

export function makePlayer(parent, { piece, materials }) {
  const root = group(parent, 'player');
  const squash = group(root, 'squash');
  const body = group(squash, 'bounce');
  const dew = piece(body, 'dew', jelly, 'dew');
  // Features sit on the upper, camera-facing slope of the dome. Solid ink
  // rather than lit ink keeps the expression intact under any stage key.
  piece(body, 'shine', p => {
    p.ball(0xf1fff9, -.323, .972, .233, .14, .058, .072, .55, -.5, .46);
    p.bead(0xe0fffc, -.484, .855, .224, .047, .046, .048);
    p.bead(0x8cfff1, .398, .928, .225, .069, .038, .037, .48, .26, -.61);
    for (const d of sides) p.ball(rose, d * .344, .69, .525, .104, .052, .031, -.48, .61 * d);
  }, 'flat');
  const eyes = piece(body, 'eyes', p => {
    for (const d of sides) {
      p.ball(ink, d * .2, 0, 0, .069, .116, .048, 0, .27 * d);
      p.bead(0xffffff, d * .2 - .013, .048, .043, .022, .024, .019);
    }
  }, 'flat');
  eyes.position.set(0, .802, .548);
  eyes.rotation.x = -.65;
  const mouth = piece(body, 'dimple', p => {
    p.line(ink, .02, [[-.066, .018, 0], [0, -.02, 0], [.066, .018, 0]]);
  }, 'flat');
  mouth.position.set(0, .697, .642);
  mouth.rotation.x = -.53;
  const pout = piece(body, 'pout', p => {
    p.ball(ink, 0, 0, 0, .065, .086, .045);
    p.bead(rose, 0, -.03, .036, .04, .032, .017);
  }, 'flat');
  pout.position.copy(mouth.position);
  pout.rotation.copy(mouth.rotation);
  const sprout = piece(body, 'sprout', leaf);
  sprout.position.set(0, 1.061, -.2);
  let fins, crown, element, age, step, run, spit, hurt, slam, evolve, lean;
  function reset() {
    age = step = run = spit = hurt = slam = evolve = lean = 0;
    element = undefined;
  }
  reset();

  function pose(s, dt) {
    const p = s.player, crowned = p.form === 'crown', lost = s.phase === 'lost';
    const won = s.phase === 'won';
    root.position.set(p.x, 0, p.z);
    if (!crowned) element = p.form === 'bud' ? undefined : p.form;
    else element = p.element || element;
    if (element !== fins?.name) {
      fins?.removeFromParent();
      fins = element ? piece(body, element, pen => flares(pen, element)) : undefined;
    }
    if (crowned && !crown) crown = piece(root, 'crown', coronet);
    if (!crowned && crown) { crown.removeFromParent(); crown = undefined; }
    root.scale.setScalar(crowned ? 1.28 : element ? 1.13 : 1);
    age += dt;
    spit = Math.max(0, spit - dt * 7);
    hurt = Math.max(0, hurt - dt * 4);
    slam = Math.max(0, slam - dt * 3.5);
    evolve = Math.max(0, evolve - dt * 1.9);
    for (const ev of s.events) {
      if (ev.type === 'shot' && !ev.bad && (ev.source ?? 0) === p.id) spit = 1;
      if (ev.type === 'hurt') hurt = 1;
      if (ev.type === 'slam') slam = 1;
      if (ev.type === 'evolve') evolve = 1;
    }
    const speed = Math.hypot(p.vx, p.vz), dash = p.dashing > 0 ? 1 : 0;
    run = ease(run, sat(speed / 5.6), 19, dt);
    step += dt * (8 + 12 * run);
    lean = ease(lean, Math.max(-1, Math.min(1, p.vx / 5.6)), 12, dt);
    const hop = .5 - .5 * Math.cos(step);
    const pulse = Math.sin(evolve * Math.PI);
    const height = lost ? .38 : 1 + .026 * Math.sin(age * 4) + run * (hop - .5) * .20
      + .16 * pulse - .19 * hurt - .3 * slam * Math.cos((1 - slam) * 6) - .24 * dash - .05 * spit;
    const width = 1 / Math.sqrt(height);
    const axis = dash ? Math.atan2(p.vx, p.vz) : 0;
    squash.rotation.y = axis;
    squash.scale.set(width * (1 - dash * .29), height, width * (1 + dash * .34));
    squash.position.y = lost ? 0 : pulse * .28 + (won ? .23 * Math.abs(Math.sin(age * 6)) : run * hop * .105);
    body.rotation.y = -axis + lean * .28;
    eyes.scale.y = lost ? .12 : Math.max(.1, 1 - .96 * Math.max(hurt, sat(1 - Math.abs(age % 3.4 - 2.8) * 14)));
    mouth.rotation.z = lost || hurt > .05 ? Math.PI : 0;
    pout.visible = !lost && spit > 0;
    mouth.visible = !pout.visible;
    dew.material = hurt > .78 ? materials.flash : materials.dew;
    sprout.visible = !crowned;
    sprout.rotation.z = lean * .49 + .125 * Math.sin(age * 3.7) + .18 * run * Math.sin(step - .5);
    sprout.rotation.x = -.12 - .3 * run - slam;
    if (fins) fins.rotation.x = .032 * Math.sin(age * 7) - .086 * run;
    if (crown) {
      crown.position.set(-lean * .118, 1.48 + Math.sin(age * 4) * .065 + squash.position.y + .19 * pulse, -.237);
      crown.rotation.set(-.43, Math.sin(age * 2) * .2, -.096 + lean * .22);
    }
  }
  return { root, pose, reset };
}
