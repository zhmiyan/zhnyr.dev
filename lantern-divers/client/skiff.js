import * as T from "./vendor/three.module.js";
import { horizon } from "./harbor.js";
import { builder, piece } from "./models.js";
import { glowMap } from "./reef.js";

// A tiny pilot, its bell and a string of brass-framed portholes. Batched once;
// this is the same sea as the ferry, not a second WebGL context.
function boat() {
  const g = new T.Group(),
    { add, beam, flush } = builder(g);
  const night = "#122b48",
    sea = "#138183",
    rim = "#f6c66a",
    cream = "#fff1ca";
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.145,
      tip = (i / 6) ** 4;
    for (const [y, h, c] of [
      [0.08, 0.24, night],
      [0.21, 0.1, sea],
      [0.28, 0.041, rim],
    ])
      add("box", c, [x, y + tip * 0.17, 0], [0.153, h, 0.45 - tip * 0.13]);
    if (i % 2 === 0)
      add(
        "ball",
        rim,
        [x, 0.12 + 0.17 * tip, 0.233],
        [0.031, 0.031, 0.02],
        undefined,
        true,
      );
  }
  for (const s of [-1, 1]) {
    beam(rim, [0.92 * s, 0.38, 0], [1.06 * s, 0.57, 0], 0.032);
    add(
      "gem",
      cream,
      [1.06 * s, 0.59, 0],
      [0.052, 0.079, 0.05],
      undefined,
      true,
    );
    add(
      "cone",
      cream,
      [0.159 * s, 0.884, 0.05],
      [0.125, 0.225, 0.137],
      [0, 0, -s * 0.15],
    );
    add(
      "cone",
      "#ff9c80",
      [0.159 * s, 0.884, 0.096],
      [0.083, 0.166, 0.105],
      [0, 0, -s * 0.15],
    );
  }
  add("ball", cream, [0, 0.414, 0], [0.198, 0.28, 0.158]);
  add("ball", cream, [0, 0.673, 0.035], [0.272, 0.228, 0.193]);
  add("drum", "#d93536", [0, 0.46, 0.02], [0.214, 0.083, 0.198]);
  beam("#d93536", [-0.164, 0.46, 0.081], [-0.474, 0.57, 0.084], 0.043);
  for (const s of [-1, 1]) {
    add("ball", night, [s * 0.101, 0.674, 0.212], [0.026, 0.04, 0.026]);
    add("ball", "#ff9e82", [s * 0.16, 0.617, 0.19], [0.045, 0.018, 0.016]);
    add("ball", cream, [s * 0.135, 0.347, 0.18], [0.076, 0.082, 0.08]);
    for (let k = 0; k < 2; k++)
      beam(
        "#94645a",
        [s * 0.18, 0.61 + k * 0.027, 0.197],
        [s * 0.318, 0.59 + k * 0.063, 0.168],
        0.005,
      );
  }
  add("gem", "#ae5c46", [0, 0.62, 0.23], [0.029, 0.02, 0.021]);
  beam(night, [0.61, 0.26, 0], [0.61, 1.02, 0], 0.025);
  beam(night, [0.54, 0.989, 0], [0.91, 0.989, 0], 0.027);
  add(
    "ball",
    "#ffda62",
    [0.81, 0.768, 0],
    [0.118, 0.168, 0.118],
    undefined,
    true,
  );
  for (const y of [0.608, 0.925])
    add("drum", night, [0.81, y, 0], [0.074, 0.041, 0.074]);
  flush();
  return g;
}
function jewel() {
  const shape = new T.Shape();
  for (let i = 0; i <= 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.48 : 1;
    shape[i ? "lineTo" : "moveTo"](r * Math.sin(a), r * Math.cos(a));
  }
  return new T.ExtrudeGeometry(shape, {
    depth: 0.13,
    bevelSize: 0.052,
    bevelThickness: 0.028,
    bevelSegments: 1,
  });
}
const palettes = [
  [1.09, 0.93, 0.91],
  [0.63, 1.19, 1.08],
  [0.84, 0.77, 1.24],
];
export function skiff() {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.z = 6;
  const water = horizon(scene),
    wash = glowMap(),
    craft = boat(),
    gem = jewel();
  const key = new T.DirectionalLight("#ffdaa8", 2);
  key.position.set(4, 5, 5);
  scene.add(craft, key, new T.HemisphereLight("#fff5df", "#648bd3", 1.86));
  function halo(parent, size, alpha, color) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: wash,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color,
        opacity: alpha,
      }),
    );
    sprite.scale.setScalar(size);
    parent.add(sprite);
    return sprite;
  }
  halo(craft, 1.13, 0.81, "#ff9028").position.set(0.81, 0.77, 0.14);
  const wake = piece(
    scene,
    "ball",
    "#95f6f6",
    [0, 0, -0.1],
    [1, 1, 1],
    undefined,
    true,
  );
  const field = piece(
    scene,
    "ring",
    "#aaffef",
    [0, 0, -0.2],
    [1, 1, 1],
    undefined,
    true,
  );
  const ring = piece(
    scene,
    "ring",
    "#ffe088",
    [0, 0, 0.05],
    [1, 1, 1],
    undefined,
    true,
  );
  const meteorMaterial = new T.MeshBasicMaterial({ color: "#fff1a1" });
  const drops = Array.from({ length: 4 }, () => {
    const group = new T.Group();
    scene.add(group);
    const star = new T.Mesh(gem, meteorMaterial);
    group.add(star);
    const light = halo(group, 6.7, 0.78, "#ffad42");
    light.position.z = -0.24;
    for (let n = 1; n <= 5; n++)
      piece(
        group,
        "gem",
        "#ffca6b",
        [0, 1.05 + n * 0.54, -0.2],
        [0.18 / n, 0.45 / n, 0.1],
        undefined,
        true,
      );
    return { group, star, light };
  });
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ color: "#fff1a2" }),
    18,
  );
  sparks.frustumCulled = false;
  const dummy = new T.Object3D();
  scene.add(sparks);
  return (renderer, aspect, sky, reduced, short) => {
    if (camera.right !== aspect) {
      camera.left = -aspect;
      camera.right = aspect;
      camera.updateProjectionMatrix();
    }
    const t = sky.time,
      fx = reduced ? 0 : t,
      wave = sky.wave;
    const base = short ? -0.39 : -0.535,
      scale = Math.min(0.17 * aspect, 0.288),
      x = sky.x * aspect;
    water.seconds.value = fx;
    water.aspect.value = aspect;
    water.boat.value = x * 0.5;
    water.tint.value.set(...palettes[sky.index]);
    craft.position.set(x, base + 0.009 * Math.cos(fx * 3), 0);
    craft.scale.setScalar(scale);
    craft.rotation.set(0.09, -0.1, 0.039 * Math.sin(fx * 3.6));
    wake.position.set(x, base - 0.012, -0.25);
    wake.scale.set(scale * 1.24, 0.013, 0.017);
    field.visible = sky.field > 0;
    field.position.set(x, base + 0.041, -0.13);
    field.scale.set(0.49 * aspect, 0.063 + sky.field * 0.09, 0.064);
    ring.visible = !!sky.next;
    if (sky.next) {
      ring.position.set(sky.next.x * aspect, base - 0.018, 0.34);
      ring.scale.set(
        Math.min(0.135 * aspect, 0.19),
        0.023 + 0.006 * Math.sin(fx * 7),
        0.03,
      );
    }
    for (const it of drops) it.group.visible = false;
    let used = 0;
    for (const event of sky.stars) {
      const remaining = (event.at - t) / wave.fall;
      if (remaining <= 0 || remaining > 1 || used >= drops.length) continue;
      const { group, star, light } = drops[used++];
      group.visible = true;
      const pull =
        sky.field > 0 && Math.abs(sky.x - event.x) < 0.49
          ? Math.max(0, 1 - remaining * 6)
          : 0;
      const px =
        (event.x + event.drift * remaining) * (1 - pull) + sky.x * pull;
      group.position.set(
        px * aspect,
        base + scale * 0.64 + remaining * (0.81 - base - scale * 0.64),
        0.52,
      );
      group.scale.setScalar(Math.min(0.08 * aspect, 0.064));
      group.rotation.z = -Math.atan((event.drift * aspect) / (0.81 - base));
      star.rotation.z = fx * 1.46 + event.index;
      light.material.color.set(wave.color);
    }
    const last = sky.recent,
      age = last ? t - last.at : 10;
    sparks.visible = !reduced && age < 0.7 && sky.phase === "sailing";
    if (sparks.visible) {
      sparks.material.color.set(last.hit ? wave.color : "#abebfd");
      for (let i = 0; i < sparks.count; i++) {
        const dir = i * 2.39996,
          r = (0.2 + (i % 4) * 0.12) * age;
        dummy.position.set(
          last.x * aspect + Math.cos(dir) * r,
          base + Math.sin(dir) * r + 0.72 * age - age * age,
          0.43,
        );
        dummy.scale.setScalar(0.019 * (1 - age / 0.7));
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  };
}
