import * as T from "./vendor/three.module.js";

// Floating colonies, not scenery solids. Azimuth, distance from the animal,
// height of the root and scale. Leave breaks facing the dock and last stop.
const gardens = {
  puffer: [
    [-2.62, 3.5, -1.96, 1.13],
    [1.59, 2.55, -1.78, 0.84],
    [2.16, 3.81, -1.26, 1.03],
    [0.86, 2.35, -2.76, 0.55],
  ],
  cuttle: [
    [-2.58, 2.9, -1.94, 1.2],
    [-3.14, 3.7, -0.89, 0.75],
    [1.14, 2.89, -1.87, 1.01],
    [0.53, 2.65, -2.7, 0.68],
    [2.36, 4.15, -2.66, 0.91],
  ],
  horse: [
    [-1.65, 2.91, -1.84, 1.16],
    [-2.15, 4.16, -1.41, 0.87],
    [2.32, 3.23, -2.26, 1.04],
    [1.76, 2.51, -2.91, 0.56],
    [-0.87, 2.45, -2.8, 0.62],
  ],
  dragon: [
    [-0.25, 3.11, -1.79, 1.24],
    [0.48, 3.5, -2.52, 0.75],
    [3.66, 3.44, -1.96, 1.1],
    [3.01, 3.07, -2.67, 0.76],
    [-1.18, 3.6, -1.21, 1.35],
  ],
};

const additive = {
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
  forceSinglePass: true,
};

// One indexed mesh per habitat. Folded leaves and camera-facing light scatter
// share a batch; only loose plankton (negative size) drift off their anchors.
function colony({ id, at, color, radius }, clock) {
  const xyz = [],
    rgba = [],
    uv = [],
    size = [],
    faces = [];
  const ink = new T.Color("#3056bf"),
    sea = new T.Color("#27e5f3"),
    hue = new T.Color(color),
    pearl = hue.clone().lerp(new T.Color("#fffde3"), 0.68);
  function vertex(p, tint, alpha, u = 0, v = 0, r = 0) {
    xyz.push(p.x, p.y, p.z);
    rgba.push(tint.r, tint.g, tint.b, alpha);
    uv.push(u, v);
    size.push(r);
  }
  function spark(p, r, tint = hue, alpha = 1) {
    const i = size.length;
    for (const v of [-1, 1])
      for (const u of [-1, 1]) vertex(p, tint, alpha, u, v, r);
    faces.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  }

  for (const [index, [a, r, y, k]] of gardens[id].entries()) {
    const sin = Math.sin(a),
      cos = Math.cos(a),
      sign = index % 2 ? -1 : 1;
    // Work in each plant's vertical plane. Its face looks into the shoal.
    function point(x, h, z = 0) {
      return new T.Vector3(
        sin * (r + k * z) + cos * k * x,
        y + k * h,
        cos * (r + k * z) - sin * k * x,
      );
    }
    const normal = new T.Vector3(sin, 0, cos);
    function blade(path, width, tint = hue, stem = false, steps = 8) {
      const edge = new T.Vector3(),
        ridge = new T.Vector3(),
        tone = new T.Color();
      for (let j = 0; j <= steps; j++) {
        const t = j / steps,
          p = path.getPoint(t),
          i = size.length;
        const w = k * width * (stem ? 1 - 0.53 * t : Math.sin(Math.PI * t));
        edge.crossVectors(path.getTangent(t), normal).normalize();
        tone.copy(ink).lerp(tint, t);
        vertex(
          ridge.copy(p).addScaledVector(edge, -w),
          tone,
          stem ? 0.4 : 0.06,
        );
        vertex(
          ridge.copy(p).addScaledVector(normal, -0.47 * w),
          tone,
          stem ? 0.74 : 0.29 + 0.49 * t,
        );
        vertex(ridge.copy(p).addScaledVector(edge, w), tone, stem ? 0.4 : 0.19);
        if (j)
          for (let q = i; q < i + 2; q++)
            faces.push(q - 3, q - 2, q, q, q - 2, q + 1);
      }
    }
    const frond = (p, b, q, ...args) =>
      blade(new T.QuadraticBezierCurve3(p, b, q), ...args);
    const root = point(0, 0);
    // Paired leaf blades and filaments trailing beneath the drifting roots.
    for (const side of [-1, 1]) {
      frond(
        root,
        point(0.21 * side, 0.82, -0.5),
        point(0.91 * side, 1.07, 0.08),
        0.18,
        sea,
      );
      const tip = point(0.34 * side, -0.69 - 0.23 * side, 0.18);
      frond(root, point(-0.18 * side, -0.54, -0.29), tip, 0.019, sea, true);
      spark(tip, 0.072 * k, sea);
    }
    if (id === "puffer") {
      // Honey lanterns: a warm seed suspended in a calyx of curling petals.
      for (const j of [-1, 0, 1]) {
        const h = 2.4 - 0.75 * Math.abs(j) + 0.24 * j,
          x = 0.79 * j,
          z = j ? 0.29 : -0.18;
        const cup = point(x, h, z);
        frond(root, point(0.21 * sign, 1.31, 0.33), cup, 0.039, sea, true);
        for (let b = 0; b < 6; b++) {
          const dx = Math.cos((b * Math.PI) / 3),
            dz = Math.sin((b * Math.PI) / 3);
          frond(
            cup,
            point(x + 0.43 * dx, h + 0.28, z + 0.43 * dz),
            point(x + 0.16 * dx, h + 0.57, z + 0.16 * dz),
            0.075,
          );
        }
        spark(point(x, h + 0.31, z), 0.54 * k, hue, 0.86);
        spark(point(x, h + 0.29, z), 0.24 * k, pearl, 0.88);
        spark(point(x, h + 0.78, z), 0.092 * k);
      }
    } else if (id === "cuttle") {
      // A pleated sea fan with a string of pearls on its scalloped hem.
      for (let j = -6; j <= 6; j++) {
        const angle = 0.205 * j,
          h = 2.47 + 0.2 * Math.cos(j * 2.1) + sign * j * 0.04;
        const outer = point(
          1.28 * Math.sin(angle),
          h * Math.cos(0.79 * angle),
          0.35 * Math.sin(j * 1.5),
        );
        frond(root, point(0.088 * j + 0.39 * sign, 1.32, -0.35), outer, 0.135);
        spark(outer, k * (j % 3 ? 0.084 : 0.19), j % 3 ? hue : pearl, 0.86);
      }
    } else if (id === "horse") {
      // Comet ferns echo the curl of the seahorse's tail.
      const spiral = [root, point(-0.37 * sign, 0.74, -0.1)];
      for (let j = 0; j <= 22; j++) {
        const theta = j * 0.337 - 1.19,
          w = 0.82 - 0.03 * j;
        const tip = point(
          sign * w * Math.sin(theta),
          2.06 + w * Math.cos(theta),
          -0.026 * j,
        );
        spiral.push(tip);
        if (j < 15) {
          const leaf = point(
            sign * (w + 0.55) * Math.sin(theta - 0.18),
            2.06 + (w + 0.55) * Math.cos(theta - 0.18),
            -0.52,
          );
          frond(
            tip,
            point(
              sign * (w + 0.29) * Math.sin(theta),
              2.06 + (w + 0.29) * Math.cos(theta),
              -0.27,
            ),
            leaf,
            0.092,
          );
          spark(leaf, 0.082 * k);
        }
      }
      blade(new T.CatmullRomCurve3(spiral), 0.061, sea, true, 32);
      spark(spiral.at(-1), 0.34 * k, pearl);
    } else {
      // Star lilies: long split crowns, their inner stamens tipped in ice.
      for (let j = 0; j < 9; j++) {
        const angle = 2.4 * j,
          x = Math.cos(angle),
          z = Math.sin(angle);
        const h = 1.77 + 0.18 * j;
        frond(
          root,
          point(0.25 * x, 1.65, 0.39 * z),
          point(1.16 * x, h, 1.03 * z),
          0.17,
        );
        const tip = point(0.78 * x, h + 0.21, 0.68 * z);
        frond(root, point(0.64 * x, 0.66, 0.63 * z), tip, 0.016, sea, true);
        spark(tip, k * (j % 2 ? 0.14 : 0.23), j % 2 ? hue : pearl, 0.82);
      }
    }
    for (let j = 1; j <= 17; j++) {
      const angle = 2.4 * j + index;
      spark(
        point(1.41 * Math.cos(angle), j * 0.25, 0.88 * Math.sin(angle)),
        -(0.045 + 0.021 * (j % 4)),
        j % 3 ? hue : sea,
        0.74,
      );
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("tint", new T.Float32BufferAttribute(rgba, 4));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("bloom", new T.Float32BufferAttribute(size, 1));
  g.setIndex(faces);
  g.computeBoundingSphere();
  g.boundingSphere.radius += 1;
  const mat = new T.ShaderMaterial({
    ...additive,
    uniforms: { clock, radius: { value: radius } },
    vertexShader: `
      uniform float clock, radius;
      attribute vec4 tint;
      attribute float bloom;
      varying vec4 light;
      varying vec2 disc;
      void main(){
        vec3 p=position;
        float phase=clock*.87+p.x*.8-p.z*.56;
        p.xz+=.027*max(0.,p.y+3.)*vec2(sin(phase+.63*p.y),cos(.76*phase));
        if(bloom<0.) p.y+=.32*sin(phase+p.y*2.);
        vec3 v=(modelViewMatrix*vec4(p,1.)).xyz;
        // Fade across the sightline, not a fixed hole in the garden: the
        // camera can orbit the animal or pass through any of the plants.
        vec3 center=modelViewMatrix[3].xyz;
        float along=max(0.,dot(v,center)/max(.01,dot(center,center)));
        float gap=length(v-center*along)-radius*max(1.,along)-abs(bloom)*.6;
        float veil=smoothstep(-.05,.54,gap)*smoothstep(.75,2.6,-v.z);
        veil*=mix(.68,1.,smoothstep(.3,1.35,along));
        veil*=1.-smoothstep(10.,17.,length(center));
        light=vec4(tint.rgb,tint.a*veil*(.82+.15*sin(phase-p.y*2.)));
        v.xy+=uv*abs(bloom);
        disc=uv;
        gl_Position=projectionMatrix*vec4(v,1.);
      }`,
    fragmentShader: `
      varying vec4 light;
      varying vec2 disc;
      void main(){
        float r=dot(disc,disc);
        float halo=max(0.,1.-r);
        float a=.23*halo*halo*halo+.77*(1.-smoothstep(.006,.085,r));
        gl_FragColor=vec4(light.rgb,light.a*a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.position.fromArray(at);
  return mesh;
}

// A short world-space history, shared by both fins. Sample by distance so a
// slow frame doesn't stretch a kick, and store heading so turns leave a curl.
function aurora(scene) {
  const capacity = 40,
    lifetime = 0.52;
  const history = Array.from({ length: capacity }, () => ({
    p: new T.Vector3(),
    axis: new T.Vector3(),
    t: 0,
  }));
  const position = new T.BufferAttribute(
    new Float32Array(capacity * 4 * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const flow = new T.BufferAttribute(
    new Float32Array(capacity * 4 * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  const g = new T.BufferGeometry(),
    faces = [];
  for (let i = 4; i < capacity * 4; i += 2)
    faces.push(i - 4, i - 3, i, i, i - 3, i + 1);
  g.setIndex(faces);
  g.setAttribute("position", position);
  g.setAttribute("flow", flow);
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      ...additive,
      vertexShader: `
      attribute vec3 flow;
      varying vec3 ribbon;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        ribbon=flow;
        ribbon.z*=smoothstep(1.,2.1,-v.z);
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader: `
      varying vec3 ribbon;
      void main(){
        float x=ribbon.x, age=ribbon.y;
        vec3 col=mix(vec3(.12,1.,.81),vec3(.29,.54,1.),smoothstep(.07,.45,age));
        col=mix(col,vec3(1.,.36,.75),smoothstep(.39,.86,age));
        float core=1.-smoothstep(.03,.36,abs(x));
        float lace=1.-smoothstep(.02,.14,abs(x-.53));
        float glow=1.-smoothstep(.05,1.,abs(x));
        float alpha=(.58*core+.36*lace+.21*glow)*ribbon.z;
        gl_FragColor=vec4(col,alpha*(1.-smoothstep(.23,1.,age)));
      }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const right = new T.Vector3(),
    delta = new T.Vector3(),
    edge = new T.Vector3();
  let head = 0,
    count = 0;
  return (t, camera, local, enabled) => {
    mesh.visible = false;
    if (!enabled) {
      count = 0;
      return;
    }
    const last = history[head],
      step = delta.subVectors(local, last.p).length();
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    if (!count || step > 1.35 || t < last.t || t - last.t > lifetime) {
      last.p.copy(local);
      last.axis.copy(right);
      last.t = t;
      count = 1;
      return;
    }
    if (step >= 0.055) {
      // On a strafe, bank the pair instead of drawing the two in one line.
      right.y += (1.35 * Math.abs(delta.dot(right))) / step;
      right.normalize();
      const n = Math.max(1, Math.round(step / 0.085));
      for (let j = 1; j <= n; j++) {
        head = (head + 1) % capacity;
        const node = history[head];
        node.p.lerpVectors(last.p, local, j / n);
        node.axis.lerpVectors(last.axis, right, j / n).normalize();
        node.t = last.t + ((t - last.t) * j) / n;
        count = Math.min(capacity, count + 1);
      }
    }
    if (count < 3) return;
    let length = 0;
    for (let i = 0; i < count; i++) {
      const slot = (head - i + capacity) % capacity,
        node = history[slot];
      if (i) length += node.p.distanceTo(history[(slot + 1) % capacity].p);
      const age = Math.max((t - node.t) / lifetime, length / 2.55);
      if (age >= 1) {
        count = i;
        break;
      }
      const fade = Math.min(1, i / 4, (count - 1 - i) / 3);
      for (let side = -1; side <= 1; side += 2) {
        const wave = age * 8 - t * 4 + side;
        const spread = 0.17 + 0.35 * age + 0.061 * Math.sin(wave);
        const width = 0.065 + 0.066 * Math.sin(age * Math.PI);
        for (let u = -1; u <= 1; u += 2) {
          const j = i * 4 + side + 1 + (u + 1) / 2;
          edge
            .copy(node.p)
            .addScaledVector(node.axis, side * (spread + width * u));
          edge.y += -0.52 + 0.19 * age + 0.065 * Math.cos(wave);
          position.setXYZ(j, edge.x, edge.y, edge.z);
          flow.setXYZ(j, u, age, fade);
        }
      }
    }
    if (count < 3) return;
    g.setDrawRange(0, (count - 1) * 12);
    position.needsUpdate = flow.needsUpdate = true;
    mesh.visible = true;
  };
}

export function nightReef(scene, subjects) {
  const clock = { value: 0 };
  const beds = subjects.map((subject) => colony(subject, clock));
  scene.add(...beds);
  const trail = aurora(scene);
  return function tick(t, camera, local, night, wake, reduced) {
    clock.value = reduced ? 0 : t;
    for (const bed of beds)
      bed.visible =
        night && bed.position.distanceToSquared(camera.position) < 17 * 17;
    trail(t, camera, local, wake && !reduced);
  };
}
