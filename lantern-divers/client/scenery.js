import * as T from "./vendor/three.module.js";
import { inspectAt } from "./shared/navigation.js";
import { glowMap } from "./reef.js";
import { builder, piece, keepsake } from "./models.js";
function seed(s) {
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
}
export function buildDistrict(scene, d) {
  const r = seed(43746),
    { add, beam, flush } = builder(scene),
    up = [0, 0, 0];
  // A ring of floating houses leaves an open diving well in the centre of the dock.
  const deck = "#9a7453",
    trim = "#dac495",
    post = "#735840",
    roof = ["#9f5e49", "#467b78", "#836685"];
  function house(x, z, wide, paint, idx) {
    const y = 1.02,
      h = 2;
    add("box", deck, [x, 0.18, z], [wide + 1.3, 0.36, 3.8]);
    for (let k = -2; k <= 2; k++) {
      add(
        "box",
        trim,
        [x + k * (wide / 5), 0.4, z],
        [wide / 5 - 0.055, 0.09, 3.6],
      );
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        add(
          "drum",
          post,
          [x + a * (wide / 2 + 0.25), -1.1, z + b * 1.45],
          [0.18, 3.7, 0.18],
        );
      }
    add("box", paint, [x, y + 0.45, z], [wide, h, 2.6]);
    for (const a of [-1, 1])
      add(
        "box",
        roof[idx % 3],
        [x + a * wide * 0.26, 2.92, z],
        [wide * 0.64, 0.24, 3.25],
        [0, 0, -a * 0.43],
      );
    add("box", "#533e36", [x + 0.35, 1.25, z + 1.34], [0.7, 1.55, 0.1]);
    for (const a of [-1, 1]) {
      if (a === 1 && wide < 3) continue;
      add(
        "box",
        "#624c40",
        [x + a * (wide / 2 - 0.52), 1.7, z + 1.34],
        [0.72, 0.79, 0.09],
      );
      add(
        "box",
        "#ffcf83",
        [x + a * (wide / 2 - 0.52), 1.72, z + 1.41],
        [0.54, 0.59, 0.06],
        up,
        true,
      );
    }
    add("box", "#5a4b42", [x - wide * 0.31, 3.05, z - 0.46], [0.4, 1.2, 0.51]);
  }
  house(-6.3, 3.0, 3.7, "#e6cba4", 0);
  house(6.2, 0.5, 3.1, "#cfb090", 1);
  house(-5.0, -2.0, 2.6, "#9ebbb0", 2);
  house(7.4, 5.0, 2.6, "#eac8a1", 0);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++)
      add(
        "box",
        i % 3 ? deck : trim,
        [s * 3.15, 0.21, 2 + i * 0.49],
        [1.32, 0.24, 0.46],
      );
    for (const z of [2.3, 5.0, 7.3]) {
      add("drum", post, [s * 3.8, 0.69, z], [0.075, 1.15, 0.075]);
    }
    beam(trim, [s * 3.8, 1.08, 2.3], [s * 3.8, 1.08, 7.3], 0.045);
  }
  for (let i = 0; i < 10; i++)
    add("box", deck, [-2.88 + i * 0.64, 0.23, 7.8], [0.6, 0.2, 1.22]);
  for (const s of [-1, 1]) {
    add("drum", post, [s * 3.0, 1.64, 5.2], [0.09, 3.15, 0.09]);
  }
  beam("#6b6854", [-3, 3.05, 5.2], [0, 2.55, 5.2], 0.026);
  beam("#6b6854", [0, 2.55, 5.2], [3, 3.05, 5.2], 0.026);
  const fest = [];
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.08,
      y = 2.46 + Math.abs(i) * 0.16;
    add("drum", "#786448", [x, y + 0.16, 5.2], [0.11, 0.11, 0.11]);
    const l = piece(
      scene,
      "ball",
      i % 2 ? "#ffc979" : "#fff1b5",
      [x, y - 0.03, 5.2],
      [0.16, 0.24, 0.16],
      up,
      true,
    );
    fest.push(l);
  }
  // Solid keel, breached ribs and grotto geometry all come from the same collision data used by the server.
  for (const s of d.solids) {
    const col =
      { hull: "#46595b", rib: "#67513f", rock: "#42465d", pile: post }[
        s.kind
      ] || "#56706a";
    add("box", col, s.at, s.size);
    if (s.kind === "hull") {
      for (let i = 0; i < 11; i++)
        add(
          "box",
          i % 2 ? "#9b7355" : "#af8967",
          [s.at[0], s.at[1] + s.size[1] / 2 + 0.08, s.at[2] - 2.73 + i * 0.54],
          [s.size[0] - 0.16, 0.12, 0.48],
        );
    }
    if (s.kind === "rib") {
      for (let i = 0; i < 5; i++) {
        const z = s.at[2] - s.size[2] * 0.39 + i * s.size[2] * 0.195;
        add(
          "box",
          "#ad885d",
          [s.at[0], s.at[1], z],
          [s.size[0] + 0.075, s.size[1], 0.08],
        );
      }
    }
  }
  beam("#7b654d", [-1.25, -8.4, -11.5], [-2.0, -4.8, -12.3], 0.11);
  beam("#987949", [-3.0, -6.4, -12], [0.1, -6.4, -12.1], 0.075);
  add(
    "box",
    "#b0a490",
    [-1.0, -7.22, -12.2],
    [1.9, 1.5, 0.05],
    [0.14, 0, -0.18],
  );
  const arches = [];
  for (const q of d.requests.filter((q) => q.entry)) {
    const p = q.at,
      front = q.entry[2] - 0.9;
    const arch = new T.Group();
    scene.add(arch);
    for (const a of [-1, 1]) {
      piece(
        arch,
        "gem",
        q.lens === 2 ? "#e7bf75" : "#c39aff",
        [p[0] + a * 2.25, p[1] + 0.3, front],
        [0.12, 0.7, 0.12],
        up,
        true,
      );
    }
    arches.push([q.lens, arch]);
  }
  // The seabed, reef gardens and rising rock silhouettes give parallax at several depths.
  add("box", "#728a79", [0, -21.8, -5], [86, 1.2, 86]);
  for (let i = 0; i < 120; i++) {
    const x = (r() - 0.5) * 46,
      z = 14 - r() * 48,
      k = 0.2 + r() * 1.28;
    add(
      "gem",
      ["#54756e", "#647d77", "#746e74"][i % 3],
      [x, -21.12 + k * 0.24, z],
      [k * 1.4, k * 0.77, k],
      [r(), r() * 5, r() * 0.2],
    );
    if (i % 3 === 0) {
      for (let j = 0; j < 3; j++)
        add(
          "cone",
          i % 2 ? "#548a75" : "#33796c",
          [x + j * 0.22, -20.4 + r() * 0.6, z],
          [0.14, 0.8 + r() * 1.3, 0.21],
          [0.12, 0, (r() - 0.5) * 0.4],
        );
    }
  }
  for (let i = 0; i < 34; i++) {
    const a = (2 * Math.PI * i) / 34,
      rad = 28 + r() * 7,
      h = 3 + r() * 10;
    add(
      "gem",
      "#748982",
      [Math.cos(a) * rad, -1.6, Math.sin(a) * rad - 4],
      [3 + r() * 3, h, 3 + r() * 3],
      [0, a, 0],
    );
  }
  for (let i = 0; i < 24; i++) {
    const x = 6 + (r() - 0.5) * 5,
      z = -16 + (r() - 0.5) * 4;
    add(
      "gem",
      i % 2 ? "#b2c4a5" : "#ac99d7",
      [x, -19.0 + r(), z],
      [0.11, 0.38 + r() * 0.58, 0.11],
      [0, r() * 3, (r() - 0.5) * 0.7],
      true,
    );
  }
  const rimMaterial = new T.MeshBasicMaterial({
    color: "#81f8dd",
    transparent: true,
    opacity: 0.37,
    depthWrite: false,
  });
  for (const p of d.pockets) {
    const mat = new T.MeshBasicMaterial({
      color: "#95f1da",
      transparent: true,
      opacity: 0.13,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const dome = new T.Mesh(
      new T.SphereGeometry(p.r, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mat,
    );
    dome.position.set(...p.at);
    scene.add(dome);
    const rim = piece(
      scene,
      "ring",
      "#a4f4df",
      p.at,
      [p.r, p.r, 0.33],
      [Math.PI / 2, 0, 0],
      true,
    );
    rim.material = rimMaterial;
  }
  const moor = piece(
    scene,
    "ring",
    "#ffd98a",
    [d.dock[0], d.dock[1] - 0.93, d.dock[2]],
    [1.76, 1.76, 0.36],
    [Math.PI / 2, 0, 0],
    true,
  );
  moor.material = new T.MeshBasicMaterial({
    color: "#ffcf72",
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  });
  piece(scene, "drum", "#ad7151", [0.98, -0.02, 6.35], [0.21, 0.67, 0.21]);
  piece(
    scene,
    "ball",
    "#ffdb85",
    [0.98, 0.38, 6.35],
    [0.19, 0.27, 0.19],
    up,
    true,
  );
  const sea = new T.Mesh(
    new T.PlaneGeometry(120, 120),
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      vertexShader: `varying vec2 p; varying float depth; void main(){p=position.xy;vec4 v=modelViewMatrix*vec4(position,1.);depth=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 p; varying float depth;uniform float t;
       void main(){vec2 a=p+vec2(.31*sin(p.y*1.4+t*.65),.18*sin(p.x*1.1-t*.4));
       float v=sin(a.x*2.+a.y+t*.52)*sin(a.y*4.-t*.61)+.32*sin(a.x*3.-a.y*4.+t*.46);
       float glint=1.-smoothstep(.02,.13,abs(v-.34));
       vec3 c=mix(vec3(.055,.43,.53),vec3(.34,.85,.88),.5+.27*v);
       c+=glint*vec3(.31,.26,.19);float fog=1.-smoothstep(5.,23.,depth);
       gl_FragColor=vec4(c,(gl_FrontFacing?.39:.79)*fog);}`,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = 0.03;
  scene.add(sea);
  for (let i = 0; i < 52; i++) {
    const x = (r() - 0.5) * 42,
      z = (r() - 0.5) * 43;
    add(
      "box",
      "#a8d3bd",
      [x, 0.054, z],
      [0.32 + r() * 1.55, 0.016, 0.023],
      up,
      true,
    );
  }
  const items = new Map();
  for (const q of d.requests) {
    const k = keepsake(q.form);
    k.position.set(...q.at);
    scene.add(k);
    items.set(q.id, k);
  }
  flush();
  const bubbles = new Float32Array(3 * 60),
    geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(bubbles, 3));
  const cloud = new T.Points(
    geo,
    new T.PointsMaterial({
      map: glowMap(true),
      color: "#c0f6eb",
      size: 0.135,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  cloud.frustumCulled = false;
  scene.add(cloud);
  const fish = new T.InstancedMesh(
      new T.OctahedronGeometry(1),
      new T.MeshLambertMaterial({ color: "#b2cd97", flatShading: true }),
      20,
    ),
    dummy = new T.Object3D();
  fish.frustumCulled = false;
  scene.add(fish);
  const tails = new T.InstancedMesh(
    new T.ConeGeometry(1, 1, 3),
    new T.MeshLambertMaterial({ color: "#ffd171", flatShading: true }),
    20,
  );
  tails.frustumCulled = false;
  scene.add(tails);
  for (let i = 0; i < 20; i++)
    fish.setColorAt(i, new T.Color(i % 3 ? "#ffba4e" : "#9bfff5"));
  fish.material.color.set("#ffffff");
  const pin = piece(
    scene,
    "ring",
    "#9cfbe4",
    [0, 0, 0],
    [0.6, 0.6, 0.6],
    up,
    true,
  );
  pin.visible = false;
  return {
    items,
    tick(time, state, local, right, camera, racing, photographing) {
      sea.material.uniforms.t.value = time;
      const lens = state?.beam || 1,
        reach = d.lenses[Math.min(lens, d.lenses.length) - 1].reach;
      for (const [lev, a] of arches) a.visible = lev <= lens;
      fest.forEach(
        (m, i) => (m.visible = i < 2 + (state?.profile.completed.length || 0)),
      );
      for (const q of d.requests) {
        const mesh = items.get(q.id);
        mesh.position.fromArray(q.at);
        mesh.visible =
          !!state &&
          state.quest === q.id &&
          state.carrier === null &&
          lens >= q.lens &&
          mesh.position.distanceTo(local) < reach + 1.3;
        if (!mesh.visible) continue;
        const pose = inspectAt(d, local.toArray(), q.at, right.toArray());
        mesh.position.fromArray(pose);
        mesh.position.y += Math.sin(time * 1.8) * 0.08;
        if (pose !== q.at) mesh.lookAt(camera.position);
        else mesh.rotation.set(0, 0.35 + time * 0.85, 0);
      }
      moor.visible = !photographing && !racing && local.y > -5;
      for (let i = 0; i < 60; i++) {
        const p = d.pockets[i % d.pockets.length].at,
          a = i * 2.4 + time * 0.34;
        bubbles[3 * i] = p[0] + Math.cos(a) * (0.28 + (i % 6) * 0.11);
        bubbles[3 * i + 1] = p[1] - 0.75 + ((time * 0.8 + i * 0.43) % 3.7);
        bubbles[3 * i + 2] = p[2] + Math.sin(a) * 0.65;
      }
      geo.attributes.position.needsUpdate = true;
      for (let i = 0; i < 20; i++) {
        const a = time * 0.24 + i * 0.072,
          z = i < 10 ? -3 : -11;
        dummy.position.set(
          Math.sin(a) * 4.4 + (i % 3) * 0.33,
          -3.5 - (i < 10 ? 0 : 5) + Math.sin(a * 2 + i) * 0.32,
          z + Math.cos(a) * 2 + (i % 4) * 0.25,
        );
        dummy.rotation.set(
          0.03,
          Math.atan2(Math.cos(a) * 4.4, -Math.sin(a) * 2),
          0.07 * Math.sin(a),
        );
        dummy.scale.set(0.11, 0.135, 0.34);
        dummy.updateMatrix();
        fish.setMatrixAt(i, dummy.matrix);
        dummy.translateZ(-0.312);
        dummy.rotateX(Math.PI / 2);
        dummy.rotateZ(time * 3 + i);
        dummy.scale.set(0.073, 0.17, 0.161);
        dummy.updateMatrix();
        tails.setMatrixAt(i, dummy.matrix);
      }
      // The schooling fish pass straight through the puffer's display. Give
      // the portrait a clean silhouette without removing the shoal by day.
      fish.visible = tails.visible = !photographing;
      fish.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = true;
      pin.visible =
        !photographing && !!state?.beacon && state.beacon.by !== state.you;
      if (pin.visible) {
        pin.position.fromArray(state.beacon.at);
        pin.rotation.y = time;
        pin.scale.setScalar(0.42 + 0.09 * Math.sin(time * 4));
      }
    },
  };
}
