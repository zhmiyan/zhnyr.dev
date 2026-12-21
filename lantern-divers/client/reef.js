import * as T from "./vendor/three.module.js";
import { builder, piece } from "./models.js";
import { gates, wildlife } from "./shared/lantern.js";

// The three habitats stay fixed: an echo from a different browser always
// describes the same animal, regardless of frame rate or reduced motion.
function creature(species) {
  const root = new T.Group(),
    { add, beam, flush } = builder(root),
    fins = [];
  const gold = "#ffdc87",
    mint = "#7cfff3";
  if (species.id === "ray") {
    add("ball", "#1a436c", [0, 0, 0], [0.56, 0.215, 0.89]);
    add("ball", "#93dcd4", [0, -0.09, 0], [0.53, 0.139, 0.84]);
    for (const side of [-1, 1]) {
      add(
        "ball",
        "#277392",
        [side * 0.32, 0, 0.73],
        [0.116, 0.097, 0.37],
        [0.15, side * -0.21, 0],
      );
      add(
        "ball",
        mint,
        [side * 0.397, 0.08, 0.49],
        [0.045, 0.046, 0.05],
        undefined,
        true,
      );
      const wing = new T.Group();
      root.add(wing);
      fins.push(wing);
      const fan = builder(wing);
      fan.add(
        "gem",
        "#26629d",
        [side * 0.89, 0, 0.01],
        [1.12, 0.148, 0.59],
        [0, side * 0.29, 0],
      );
      for (let i = 0; i < 9; i++)
        fan.add(
          "gem",
          gold,
          [
            side * (0.45 + 0.14 * i),
            0.132 - 0.008 * i,
            0.22 * Math.cos(i * 0.68) - i * 0.055,
          ],
          [0.063, 0.058, 0.071],
          undefined,
          true,
        );
      fan.flush();
    }
    beam("#315974", [0, 0, -0.67], [0.22, 0.14, -2.39], 0.046, false, "twig");
    add("gem", gold, [0.22, 0.14, -2.39], [0.06, 0.05, 0.19], undefined, true);
  } else if (species.id === "jelly") {
    add("ball", "#9e6ed5", [0, 0.29, 0], [0.64, 0.49, 0.64]);
    add(
      "ring",
      "#f9afe8",
      [0, 0.14, 0],
      [0.62, 0.62, 0.62],
      [Math.PI / 2, 0, 0],
      true,
    );
    add("ball", "#ee98ff", [0, 0.06, 0], [0.44, 0.33, 0.44], undefined, true);
    for (let j = 0; j < 10; j++) {
      const a = j * 0.628,
        p = [0.41 * Math.sin(a), 0.12, 0.41 * Math.cos(a)],
        tip = [p[0] * 1.22, -0.74 - 0.36 * Math.sin(a * 3), p[2] * 1.22];
      beam(j % 2 ? "#ac80f1" : "#f2b3ee", p, tip, 0.023, true, "twig");
      add("gem", mint, tip, [0.04, 0.13, 0.04], undefined, true);
    }
  } else {
    add("ball", "#357c66", [0, 0, 0], [0.66, 0.29, 0.87]);
    add("ball", "#f9c473", [0, -0.11, 0], [0.66, 0.17, 0.88]);
    add("ball", "#87c696", [0, 0.03, 0.83], [0.251, 0.23, 0.338]);
    for (const side of [-1, 1]) {
      add(
        "ball",
        "#162c41",
        [side * 0.155, 0.112, 1.052],
        [0.052, 0.065, 0.05],
      );
      const fin = piece(
        root,
        "ball",
        "#6fb89a",
        [side * 0.689, -0.065, 0.28],
        [0.535, 0.086, 0.194],
        [0, side * 0.53, 0],
      );
      fins.push(fin);
      add(
        "ball",
        "#62a992",
        [side * 0.417, -0.08, -0.621],
        [0.32, 0.071, 0.184],
        [0, side * 0.66, 0],
      );
      for (let i = 0; i < 4; i++)
        add(
          "stone",
          i % 2 ? "#73b376" : "#9abd72",
          [side * 0.26, 0.216, -0.48 + i * 0.3],
          [0.186, 0.081, 0.167],
        );
    }
  }
  flush();
  root.position.fromArray(species.at);
  return {
    root,
    animate(t) {
      root.position.y = species.at[1] + Math.sin(t * 1.43) * 0.18;
      root.rotation.y = 0.56 + Math.sin(t * 0.51) * 0.47;
      if (species.id === "jelly")
        root.scale.setScalar(1 + 0.08 * Math.sin(t * 2.9));
      fins.forEach(
        (m, i) => (m.rotation.z = (i ? 1 : -1) * Math.sin(t * 2) * 0.28),
      );
    },
  };
}

function gardens(scene, d) {
  const { add, beam, flush } = builder(scene);
  let n = 791;
  const rand = () =>
    (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
  // Clinging fans and encrusted timber. Keep the actual doorways and
  // the play corridor open; never add a new blocking volume on the client.
  function fan(x, y, z, size, hue) {
    const [stem, tip] = [
      ["#e95c49", "#ffb260"],
      ["#329884", "#81f4c9"],
      ["#a4579e", "#ec95eb"],
    ][hue];
    const base = [x, y, z];
    for (let i = -2; i <= 2; i++) {
      const a = [
        x + i * 0.175 * size,
        y + (0.36 + rand() * 0.18) * size,
        z + (rand() - 0.5) * size * 0.35,
      ];
      beam(stem, base, a, size * 0.055, false, "twig");
      for (const k of [-1, 1]) {
        const top = [
          a[0] + (i * 0.06 + k * 0.106) * size,
          a[1] + (0.12 + rand() * 0.26) * size,
          a[2] + (rand() - 0.5) * 0.16 * size,
        ];
        beam(stem, a, top, 0.037 * size, false, "twig");
        add(
          "gem",
          tip,
          top,
          [0.046 * size, 0.091 * size, 0.046 * size],
          undefined,
          true,
        );
      }
    }
  }
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = sign * 3.4,
        y = -1.35 - j * 1.45;
      add(
        "ring",
        "#b08c56",
        [x, y, 3],
        [0.352, 0.352, 0.352],
        [Math.PI / 2, 0, 0],
      );
      fan(x, y, 3.23, 0.75 + rand() * 0.62, j % 2);
    }
    for (let j = 0; j < 7; j++) {
      const z = -8 - j * 0.73;
      add("box", "#9a6237", [sign * 2.68, -11.02, z], [0.088, 3.2, 0.13]);
      add("box", "#663d2b", [sign * 1.31, -9.48, z], [2.69, 0.13, 0.15]);
      if (j % 2 === 0) {
        fan(sign * 2.52, -12.51, z, 0.96, j % 3);
        add(
          "ball",
          "#ffc076",
          [sign * 2.48, -10.06, z],
          [0.087, 0.173, 0.087],
          undefined,
          true,
        );
      }
    }
    for (let j = 0; j < 13; j++) {
      const x = 8 + sign * (2.92 + rand() * 0.4),
        z = -16 - rand() * 3.7,
        y = -15 - rand() * 3.54;
      add(
        "stone",
        j % 2 ? "#513e6a" : "#34365e",
        [x, y, z],
        [0.66, 0.91, 0.81],
        [0, rand(), 0.2],
      );
      if (j % 3 === 0) fan(x - sign * 0.61, y - 0.25, z, 0.83, 2);
    }
    for (let j = 0; j < 11; j++) {
      const x = sign * (15.85 + rand() * 3),
        z = 9 - j * 3.2,
        y = -8 - rand() * 8;
      add(
        "stone",
        j % 2 ? "#125966" : "#143e57",
        [x, y - 4, z],
        [3.5, 8, 4],
        [0, rand(), 0.12],
      );
      fan(x - sign * 2, y + 1, z, 2.5, j % 3);
    }
  }
  for (let j = 0; j < 9; j++) {
    const x = 5.64 + j * 0.59;
    add(
      "stone",
      "#454166",
      [x, -13.58, -14.92],
      [0.73, 0.73, 0.63],
      [0, rand(), 0.3],
    );
    add(
      "gem",
      "#bf97ff",
      [x, -14.18, -14.86],
      [0.11, 0.2 + rand() * 0.3, 0.11],
      undefined,
      true,
    );
  }
  for (let i = 0; i < 14; i++) {
    const x = -2.56 + i * 0.394;
    add(
      "box",
      i % 2 ? "#70432b" : "#815234",
      [x, -11.06, -12.39],
      [0.37, 2.99, 0.13],
    );
  }
  for (const x of [-1.55, 1.55]) {
    add("ring", "#dfaa60", [x, -10.85, -12.24], [0.42, 0.42, 0.42]);
    add(
      "drum",
      "#328fa2",
      [x, -10.85, -12.29],
      [0.395, 0.08, 0.395],
      [Math.PI / 2, 0, 0],
      true,
    );
    beam(
      "#47362c",
      [x - 0.39, -10.85, -12.21],
      [x + 0.39, -10.85, -12.21],
      0.026,
    );
    beam("#47362c", [x, -11.24, -12.21], [x, -10.46, -12.21], 0.026);
  }
  for (let j = 0; j < 14; j++) {
    const x = 5.91 + rand() * 4.1,
      z = -18.68 - rand() * 0.28;
    add(
      "gem",
      j % 2 ? "#8760c5" : "#73ddeb",
      [x, -17.25 - rand(), z],
      [0.16, rand() * 0.92 + 0.54, 0.16],
      [0, 0.3, (rand() - 0.5) * 0.7],
      true,
    );
  }
  for (const {
    at: [x, y, z],
  } of d.pockets) {
    for (let i = 0; i < 9; i++)
      add(
        "stone",
        "#285265",
        [
          x + Math.sin(i * 0.698) * 0.83,
          y - 1.42,
          z + Math.cos(i * 0.698) * 0.83,
        ],
        [0.38, 0.23 + rand() * 0.32, 0.4],
      );
    fan(x - 0.72, y - 1.22, z, 0.88, 1);
  }
  flush();
}
// A single small radial texture for light scattering, or an annulus for air.
export function glowMap(ring = false) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d"),
    g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [r, a] of ring
    ? [
        [0, 0.03],
        [0.68, 0.18],
        [0.8, 0.92],
        [0.89, 0.3],
        [1, 0],
      ]
    : [
        [0, 1],
        [0.22, 0.52],
        [0.51, 0.14],
        [1, 0],
      ])
    g.addColorStop(r, `rgba(255,255,255,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
function atmosphere(scene) {
  const map = glowMap();
  function glow(color, size, opacity) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    m.scale.setScalar(size);
    scene.add(m);
    return m;
  }
  const haze = glow("#ff9d39", 1.52, 0.72),
    light = glow("#ffe789", 2.55, 0.53);
  const positions = [];
  for (let i = 1; i < 440; i++)
    positions.push(
      ((i * 17.137) % 31) - 15,
      -((i * 8.72) % 23),
      11 - ((i * 3.971) % 37),
    );
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const dust = new T.Points(
    g,
    new T.PointsMaterial({
      map,
      size: 0.12,
      color: "#aefff4",
      transparent: true,
      opacity: 0.87,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(dust);
  // Narrow shafts fade lengthwise and across their edges. Depth testing lets
  // wreck timbers cut off the light and avoids an expensive postprocessing pass.
  const plane = new T.PlaneGeometry(1, 1);
  const sun = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { t: { value: 0 } },
    vertexShader: `varying vec2 st;varying float depth;
 void main(){st=uv;vec4 v=modelViewMatrix*vec4(position,1.);depth=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 st;varying float depth;uniform float t;
 void main(){float x=st.x+.024*sin(t+st.y*8.);float f=sin(clamp(x,0.,1.)*3.14159);
 float shafts=.67+.21*cos(24.*x+t)+.12*cos(57.*x-t*.64);
 gl_FragColor=vec4(.34,.86,1.,.21*f*f*shafts*st.y*smoothstep(0.,2.,depth)*(1.-smoothstep(7.,20.,depth)));}`,
  });
  for (const [x, z, w] of [
    [-2, 1, 1.6],
    [0.6, -1, 2.8],
    [3.4, -4, 1.2],
    [-5, -7, 3.2],
    [6, -9, 2.3],
    [-1, -12, 3.1],
  ]) {
    const ray = new T.Mesh(plane, sun);
    ray.position.set(x, -7.5, z);
    ray.rotation.set(0, 0.35, 0.36);
    ray.scale.set(w, 16, 1);
    scene.add(ray);
  }
  return (time, local, camera, target) => {
    sun.uniforms.t.value = time * 0.41;
    dust.position.y = 0.62 * Math.sin(time * 0.32);
    haze.position.copy(local);
    haze.position.y -= 0.45;
    haze.position.x += 0.51 * camera.matrixWorld.elements[0];
    haze.position.z += 0.51 * camera.matrixWorld.elements[2];
    light.visible = !!target;
    if (target) light.position.fromArray(target);
  };
}
export function reef(scene, d) {
  gardens(scene, d);
  const wildlifeMeshes = wildlife.map((a) => {
    const m = creature(a);
    scene.add(m.root);
    return m;
  });
  const oceanLight = atmosphere(scene);
  const gate = new T.Group();
  scene.add(gate);
  piece(gate, "ring", "#ffce67", [0, 0, 0], [1.72, 1.72, 0.4], undefined, true);
  for (let i = 0; i < 8; i++)
    piece(
      gate,
      "gem",
      "#fff6d5",
      [Math.sin(i * 0.7854) * 1.93, Math.cos(i * 0.7854) * 1.93, 0],
      [0.075, 0.17, 0.075],
      [0, 0, -i * 0.7854],
      true,
    );
  const ripple = new T.Mesh(
    new T.TorusGeometry(1, 0.013, 5, 64),
    new T.MeshBasicMaterial({
      color: "#88ffee",
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(ripple);
  let stamp = null,
    start = 0;
  return {
    tick(t, s, local, camera, guide, reduced) {
      for (const m of wildlifeMeshes) m.animate(t);
      gate.visible = !!guide.run;
      if (gate.visible) {
        gate.position.fromArray(gates[guide.run.index]);
        gate.lookAt(camera.position);
        gate.rotateZ(0.24 * t);
      }
      const q =
        s.carrier === null &&
        d.requests.find((a) => a.id === s.quest && a.lens <= s.beam);
      const at = q?.at || (!s.quest && guide.lead?.at);
      oceanLight(t, local, camera, at);
      if (s.beacon && s.beacon.until !== stamp) {
        stamp = s.beacon.until;
        start = t;
        ripple.position.fromArray(s.beacon.at);
      }
      const phase = (t - start) / 1.5;
      ripple.visible = !!s.beacon && !reduced && phase < 1;
      if (ripple.visible) {
        ripple.quaternion.copy(camera.quaternion);
        ripple.scale.setScalar(0.35 + phase * 5);
        ripple.material.opacity = (1 - phase) * 0.42;
      }
    },
  };
}
