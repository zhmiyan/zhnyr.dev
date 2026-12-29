import { ink, white, rose, honey, sides, group, ease, sat } from './clay.js';

const mint = 0x68ffd9, iris = 0x7765ec;
function face(p, color, y, z) {
  for (const d of sides) {
    p.bead(color, .103 * d, y, z, .037, .065, .034, -.48);
    p.bead(rose, .178 * d, y - .048, z - .039, .052, .029, .032);
  }
}

function bat(p) {
  p.ball([0x312052, iris], 0, 0, 0, .278, .261, .228);
  p.bead(0x525098, 0, -.171, -.079, .175, .159, .158);
  for (const d of sides) {
    p.drum(iris, .171 * d, .212, -.052, .019, .143, .362, -.12, 0, -.244 * d);
    p.gem(rose, .188 * d, .22, .027, .074, .123, .027, -.27, 0, -.244 * d);
    p.drum(white, .05 * d, -.058, .213, .03, 0, .072);
  }
  p.gem(mint, 0, .173, .169, .05, .072, .042, -.442);
  face(p, white, .043, .215);
}

function wing(p, d) {
  const sail = [[0, -.082], [.019, .059], [.173, .22], [.376, .248], [.544, .09],
    [.484, .092], [.389, .04], [.369, -.076], [.277, -.043], [.203, -.063], [.158, -.151], [.069, -.089]];
  p.cut([0x321d63, 0xb390ff], sail.map(([x, y]) => [x * d, y]), .048);
  p.line(iris, .037, [[0, .015, .046], [.191 * d, .202, .046], [.381 * d, .237, .046], [.545 * d, .094, .043]]);
  p.gem(mint, .375 * d, .22, .037, .052, .067, .056);
}

function cap(p) {
  p.ball(honey, 0, 0, 0, .419, .123, .368);
  p.ball([0x14778f, 0x50efbb], 0, .09, 0, .434, .261, .392);
  p.ball(white, -.033, .334, .038, .121, .026, .098);
  for (const d of sides) {
    p.bead(white, d * .211, .233, .236, .082, .041, .082, .521, .206, -.489 * d);
    p.bead(white, d * .284, .225, -.18, .066, .047, .072, -.491, 0, -.526 * d);
  }
}

function mushroom(p) {
  p.ball([0xffad69, 0xfff7af], 0, .316, 0, .272, .315, .25);
  for (const d of sides) {
    p.bead(0xb96936, d * .126, .075, .075, .122, .078, .142);
    p.bead(honey, .27 * d, .232, .046, .087, .102, .109);
  }
  face(p, ink, .321, .239);
}

function flame(p) {
  p.ball([0x4f86f4, 0xacfaff], 0, 0, 0, .269, .305, .261);
  p.drum([0x8aefff, white], .057, .298, -.158, .01, .181, .428, -.483, 0, -.27);
  p.ball(white, 0, .021, .173, .225, .197, .118, -.426);
  for (const d of sides) p.gem(mint, d * .289, .027, -.026, .105, .209, .111, -.72, 0, -.6 * d);
  face(p, ink, .063, .284);
}

export function makeFriend(stage, { piece }, { kind, id }) {
  const root = group(stage, `actor:${id}`);
  const body = group(root, kind);
  const flying = kind === 'bat', grounded = kind === 'mushroom';
  let top, wings;
  if (flying) {
    piece(body, 'pip', bat);
    wings = sides.map(d => {
      const mesh = piece(body, `wing${d}`, p => wing(p, d));
      mesh.position.set(d * .168, -.03, -.063);
      return mesh;
    });
  } else if (grounded) {
    piece(body, 'button', mushroom);
    top = piece(body, 'cap', cap);
  } else piece(body, 'flame', flame, 'flat');

  let age = id * 1.438, step = 0, kick = 0, sway = 0;
  function update(a, s, dt) {
    root.position.set(a.x, 0, a.z);
    age += dt;
    const run = sat(Math.hypot(a.vx, a.vz) / 4);
    step += (7 + run * 9) * dt;
    kick = Math.max(0, kick - dt * 3.7);
    if (s.events.some(e => e.source === id && (e.type === 'heal' || e.type === 'hit'))) kick = 1;
    sway = ease(sway, Math.max(-1, Math.min(1, a.vx / 4)), 10, dt);
    body.rotation.y = sway * .453;
    if (grounded) {
      const hop = .5 - .5 * Math.cos(step);
      body.position.y = .166 * run * hop;
      body.scale.y = 1 + .05 * Math.sin(age * 5) + .201 * kick + .193 * run * (hop - .5);
      top.position.set(0, .56, -.095);
      top.rotation.set(-.42 + .086 * Math.sin(step), 0, .142 * sway + .098 * Math.cos(step));
    } else {
      body.position.y = (flying ? .927 : .732) + .087 * Math.sin(age * 5) + .073 * kick;
      body.rotation.x = -.386 + .254 * run;
      body.rotation.z = -.194 * sway + .118 * Math.sin(age * 4);
      if (flying) {
        const flap = Math.sin(age * 19);
        body.position.y -= flap * .043;
        wings.forEach((wing, i) => wing.rotation.set(-.328, sides[i] * (.248 + run * .174), sides[i] * flap * .682));
      } else body.scale.y = 1 + .12 * Math.sin(age * 6.2);
    }
  }
  return { root, kind, update };
}
