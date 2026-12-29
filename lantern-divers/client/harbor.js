import * as T from "./vendor/three.module.js";
import { builder, piece } from "./models.js";
import { glowMap } from "./reef.js";
import { lamps } from "./shared/crossing.js";
import { lineOpen } from "./shared/world.js";

const tau = 2 * Math.PI,
  up = [0, 0, 0];
function light(parent, map, color, at, size, opacity) {
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  halo.scale.setScalar(size);
  halo.position.set(...at);
  parent.add(halo);
  return halo;
}
// The cabin, bell, brass rails, tiles, windows and pennants travel as one rig.
// Box segments give the hull its swept ends without a separate imported model.
function ferryboat(map) {
  const boat = new T.Group(),
    { add, beam, flush } = builder(boat);
  const trim = "#dca567",
    teal = "#176076",
    hull = "#133654",
    rust = "#a94432",
    wood = "#733330",
    cream = "#ffe6b5";
  const box = (color, x, y, z, w, h, l, a = 0, lit = false) =>
    add("box", color, [x, y, z], [w, h, l], [0, 0, a], lit);
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.32,
      t = i / 9,
      sweep = t ** 4,
      deep = 0.84 - 0.47 * sweep;
    box(hull, x, 0.015 + sweep * 0.24, 0, 0.333, 0.62 - sweep * 0.31, deep * 2);
    box(rust, x, -0.12 + sweep * 0.32, 0, 0.336, 0.159, deep * 2 + 0.02);
    box(trim, x, 0.37 + sweep * 0.18, 0, 0.336, 0.092, deep * 2 + 0.08);
    for (const s of [-1, 1]) {
      if (i % 2 === 0)
        add(
          "drum",
          wood,
          [x, 0.58 + sweep * 0.18, s * deep],
          [0.032, 0.41, 0.032],
        );
      if (i > -9) {
        const prev = ((i - 1) / 9) ** 4;
        beam(
          trim,
          [x - 0.32, 0.79 + prev * 0.18, s * (0.84 - 0.47 * prev)],
          [x, 0.79 + sweep * 0.18, s * deep],
          0.029,
        );
      }
    }
  }
  for (const s of [-1, 1]) {
    beam(wood, [s * 2.86, 0.26, 0], [s * 3.32, 0.85, 0], 0.135);
    beam(trim, [s * 2.87, 0.33, 0.08], [s * 3.32, 0.9, 0.08], 0.042, true);
    box(wood, -0.22, 1, 0.56 * s, 3.41, 1.16, 0.21);
    for (let i = 0; i < 6; i++) {
      const x = -1.6 + 0.55 * i;
      box(
        i % 2 ? "#ffc379" : "#ffe4a5",
        x,
        1.08,
        0.676 * s,
        0.431,
        0.72,
        0.03,
        0,
        true,
      );
      box(wood, x, 1.28, 0.704 * s, 0.44, 0.035, 0.05);
      box(trim, x - 0.23, 1.06, 0.709 * s, 0.028, 0.85, 0.04);
      if (i % 2 === 0)
        add("ring", cream, [x, 0.42, 0.897 * s], [0.152, 0.152, 0.15]);
    }
    add(
      "box",
      teal,
      [-0.22, 1.765, s * 0.48],
      [3.98, 0.15, 1.08],
      [s * 0.34, 0, 0],
    );
    for (let i = -6; i <= 6; i++)
      beam(
        "#3d878a",
        [i * 0.31 - 0.22, 2.02, 0],
        [i * 0.31 - 0.22, 1.66, 0.97 * s],
        0.036,
      );
    box(trim, -0.22, 1.59, 1.015 * s, 4.06, 0.075, 0.09);
    for (const end of [-1, 1])
      beam(
        trim,
        [-0.22 + end * 1.94, 1.58, s * 1.01],
        [-0.22 + end * 2.21, 1.79, s * 1.06],
        0.042,
      );
  }
  box(teal, -0.22, 1.26, 0, 3.38, 0.67, 1.04);
  box(trim, -0.22, 2, 0, 4.03, 0.082, 0.115);
  for (const [x, z] of [
    [-2.36, 0],
    [1.96, 0],
  ]) {
    const peak = x < 0 ? 2.68 : 2.97;
    beam(wood, [x, 0.4, z], [x, peak, z], 0.05);
    add("ball", cream, [x, peak + 0.04, z], [0.09, 0.105, 0.09], up, true);
    box(rust, x - 0.25, peak - 0.24, z, 0.46, 0.24, 0.045, -0.09);
    box(cream, x - 0.13, peak - 0.22, z, 0.033, 0.23, 0.05, 0, true);
  }
  for (const [y, r, h, c] of [
    [2.3, 0.17, 0.83, hull],
    [2.62, 0.19, 0.12, rust],
    [2.74, 0.215, 0.092, trim],
  ])
    add("drum", c, [-1.16, y, -0.24], [r, h, r]);
  // Arc of eight paper shades, interrupted at the smokestack.
  let last;
  for (let i = 0; i <= 9; i++) {
    const p = [
      -2.36 + 0.48 * i,
      2.66 + 0.025 * i - 0.36 * Math.sin((Math.PI * i) / 9),
      0.19,
    ];
    if (last) beam(wood, last, p, 0.019);
    last = p;
    if (i === 0 || i === 9) continue;
    const [x, y, z] = p;
    add(
      "ball",
      i % 2 ? "#ff9a4a" : "#ffde7d",
      [x, y - 0.14, z],
      [0.106, 0.146, 0.106],
      up,
      true,
    );
    box(wood, x, y - 0.29, z, 0.095, 0.05, 0.1);
  }
  // Mina's little cat on the bow, with a red scarf.
  add("ball", cream, [2.43, 0.73, 0.34], [0.19, 0.26, 0.16]);
  add("ball", cream, [2.46, 1.03, 0.35], [0.226, 0.187, 0.171]);
  for (const s of [-1, 1]) {
    add(
      "cone",
      cream,
      [2.46 + s * 0.137, 1.2, 0.36],
      [0.096, 0.19, 0.084],
      [0, 0, -s * 0.19],
    );
    add("ball", hull, [2.496 + s * 0.078, 1.044, 0.505], [0.027, 0.035, 0.02]);
  }
  add("drum", rust, [2.43, 0.873, 0.34], [0.19, 0.073, 0.188]);
  box(rust, 2.175, 0.82, 0.36, 0.28, 0.069, 0.048, 0.25);
  for (const x of [-2.36, 1.96]) {
    add("ball", "#ffcf71", [x, 1.48, 0.36], [0.164, 0.23, 0.175], up, true);
    for (const y of [1.25, 1.71])
      add("drum", wood, [x, y, 0.36], [0.097, 0.062, 0.097]);
    light(boat, map, "#ffac56", [x, 1.49, 0.51], 1.44, 0.66);
  }
  flush();
  return boat;
}
// Single full-screen dusk pass, rendered only during the optional closing scene.
// Keep the moon circular on both orientations. The water reflects the sky
// and the warm line of cabin windows; no camera feed or offscreen passes.
export function horizon(scene) {
  const uniforms = {
    seconds: { value: 0 },
    aspect: { value: 1 },
    boat: { value: 0 },
    tint: { value: new T.Vector3(1, 1, 1) },
  };
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.999,1.);}`,
      fragmentShader: `varying vec2 st;uniform float aspect,seconds,boat;uniform vec3 tint;
 float hash(vec2 v){return fract(sin(dot(v,vec2(71.151,23.731)))*41347.12);}
 void main(){
  float x=(st.x-.5)*aspect, y=st.y-.58;
  float mx=.29*aspect;
  vec3 gold=vec3(1.,.61,.21);
  vec3 c=mix(vec3(.98,.46,.37),vec3(.22,.23,.49),smoothstep(-.06,.2,y));
  c=mix(c,vec3(.018,.06,.18),smoothstep(.12,.44,y));
  float moon=length(vec2(x-mx,y-.226));
  c+=vec3(.68,.43,.26)*exp(-moon*10.);
  c=mix(c,vec3(1.,.95,.75),1.-smoothstep(.047,.049,moon));
  vec2 cell=vec2(x,y)*64.;float seed=hash(floor(cell));
  c+=step(.86,seed)*smoothstep(.035,.16,y)*(1.-smoothstep(.005,.093,length(fract(cell)-.5)))*(.72+.28*sin(seconds*1.4+seed*51.));
  float ridge=.043+.019*sin(x*11.)+.016*sin(25.*x+2.)+.003*sin(94.*x);
  if(y<ridge)c=vec3(.19,.19,.35);
  float village=.012+.035*hash(vec2(floor(x*28.),2.))+.023*abs(x);
  if(y<village){c=vec3(.045,.106,.205);if(y>.003&&fract(x*114.)<.39&&fract(y*85.)<.5&&hash(floor(vec2(x*114.,y*85.)))>.78)c+=gold*.89;}
  if(y<0.){
   float v=1./(.18-y),wave=sin(v*28.+x*3.5+seconds)+.38*sin(x*14.-v*42.+seconds*1.45)+.23*sin(x*45.+seconds*2.+v*66.);
   c=mix(vec3(.026,.09,.18),vec3(.10,.33,.43),smoothstep(-.59,0.,y));
   c+=.025*wave;
   float cool=exp(-abs(x-mx+.052*wave)*10.),warm=exp(-abs(x-boat+.08*wave)*4.);
   float glint=smoothstep(.78,1.22,wave);
   c+=(.19+glint)*(cool*vec3(.85,.76,.72)+warm*gold*.91);
   c+=vec3(.17,.32,.36)*glint;
  }
  gl_FragColor=vec4(c*tint,1.);
 }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  scene.add(sky);
  return uniforms;
}
function finale(map) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(44, 1, 0.1, 90),
    uniforms = horizon(scene);
  scene.add(new T.HemisphereLight("#ffe0c5", "#a3a1e6", 1.76));
  const key = new T.DirectionalLight("#ffdfa5", 2.1);
  key.position.set(4, 7, 6);
  scene.add(key);
  const flotilla = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshBasicMaterial(),
    40,
  );
  const dummy = new T.Object3D();
  flotilla.frustumCulled = false;
  scene.add(flotilla);
  for (let i = 0; i < 40; i++)
    flotilla.setColorAt(
      i,
      new T.Color(["#fff4a7", "#ffa251", "#ff7552"][i % 3]),
    );
  const fire = light(scene, map, "#ff9f50", [0, 1, 0.9], 4, 0.28);
  let start = null;
  return {
    scene,
    reset() {
      start = null;
    },
    paint(renderer, boat, aspect, t, reduced) {
      start ??= t;
      const age = reduced ? 6 : t - start;
      if (camera.aspect !== aspect) {
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      }
      const far = Math.max(7.65, 9.14 / aspect);
      camera.position.set(0, 2.55, far);
      camera.lookAt(0, 1.02 - far * (aspect < 0.84 ? 0.115 : 0.055), 0);
      boat.position.set(
        -Math.exp(-age * 0.52) * 0.75 * aspect + Math.sin(age * 0.48) * 0.14,
        0.05 + 0.047 * Math.sin(age * 1.73),
        0,
      );
      boat.rotation.set(
        0.014 * Math.cos(age * 1.52),
        -0.215 - 0.061 * Math.cos(0.43 * age),
        0.018 * Math.sin(age * 1.23),
      );
      fire.position.x = boat.position.x;
      uniforms.seconds.value = age;
      uniforms.aspect.value = aspect;
      uniforms.boat.value = boat.position.x / (far * 0.81);
      for (let i = 0; i < 40; i++) {
        const x = (((i * 0.618034) % 1) - 0.5) * far * aspect * 1.08,
          z = -0.4 - (i % 8) * 0.48;
        const y = (i * 0.726 + age * 0.198) % (far * 0.65);
        const size = 0.043 + 0.013 * (i % 4);
        dummy.position.set(x + 0.085 * Math.sin(i + age * 0.56), y, z);
        dummy.scale.set(size, size * 1.28, size);
        dummy.updateMatrix();
        flotilla.setMatrixAt(i, dummy.matrix);
      }
      flotilla.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
    },
  };
}

function pendant(group, at, color, map) {
  const rig = new T.Group();
  group.add(rig);
  rig.position.fromArray(at);
  const { add, beam, flush } = builder(rig);
  beam("#755039", [0, 0.36, 0], [0, 1.35, 0], 0.017);
  add("ball", color, [0, 0, 0], [0.3, 0.38, 0.3], up, true);
  for (const y of [-0.35, 0.35])
    add("drum", "#623234", [0, y, 0], [0.179, 0.115, 0.179]);
  for (let i = 0; i < 6; i++) {
    const x = Math.sin((i * tau) / 6),
      z = Math.cos((i * tau) / 6);
    for (const side of [-1, 1])
      beam(
        "#ffe8bc",
        [x * 0.305, 0, z * 0.305],
        [x * 0.145, side * 0.33, z * 0.145],
        0.013,
        true,
      );
  }
  add("gem", color, [0, -0.56, 0], [0.089, 0.18, 0.089], up, true);
  flush();
  light(rig, map, color, [0, 0, 0], 2.32, 0.59);
  return rig;
}
// Three permanent dock lights, one traveling beacon and one batched trail.
// The current only follows a clear leg, never drawing a line through the keel.
export function harbor(scene, d) {
  const map = glowMap(),
    boat = ferryboat(map),
    postcard = finale(map);
  const pier = lamps.map((l, i) =>
    pendant(scene, [(i - 1) * 1.62, -1.35, 7.5], l.color, map),
  );
  const hoop = new T.Group();
  scene.add(hoop);
  const circle = piece(
    hoop,
    "ring",
    "#ffffff",
    [0, 0, 0],
    [1.54, 1.54, 0.46],
    up,
    true,
  );
  circle.material = circle.material.clone();
  const gems = builder(hoop);
  for (let i = 0; i < 12; i++)
    gems.add(
      "gem",
      "#fff6c8",
      [Math.sin((i * tau) / 12) * 1.68, Math.cos((i * tau) / 12) * 1.68, 0],
      [0.072, i % 3 ? 0.112 : 0.22, 0.074],
      [0, 0, (-i * tau) / 12],
      true,
    );
  gems.flush();
  const flame = light(hoop, map, "#ffe49d", [0, 0, 0], 3, 0.7);
  const beads = new T.InstancedMesh(
    new T.OctahedronGeometry(0.074),
    new T.MeshBasicMaterial({ color: "#ffdf8a" }),
    16,
  );
  beads.frustumCulled = false;
  scene.add(beads);
  const start = new T.Vector3(),
    direction = new T.Vector3(),
    dummy = new T.Object3D();
  const toggle = document.getElementById("path-lights");
  let lastSnapshot, bearing;
  function trail(local, guide, s, t) {
    beads.visible = false;
    if (!toggle.checked || guide.run) return;
    // The route graph depends on the snapshot, not on animation time.
    if (lastSnapshot !== s) {
      bearing = guide.target(s);
      lastSnapshot = s;
    }
    const tar = bearing,
      boat = guide.ferry;
    if (
      !tar.air &&
      tar.meet == null &&
      !guide.bloom.pin &&
      !guide.fox.pinned &&
      !guide.twins.pinned &&
      !s.quest &&
      !boat.active &&
      !guide.nets.pin &&
      !guide.song.pin &&
      !guide.lead
    )
      return;
    start.copy(local);
    direction.fromArray(tar.at).sub(start);
    const gap = direction.length();
    if (gap < 2.1 || !lineOpen(d, start.toArray(), tar.at)) return;
    direction.normalize();
    beads.visible = true;
    beads.material.color.set(
      tar.air
        ? "#70fff4"
        : tar.meet != null
          ? "#91dfff"
          : tar.fox
            ? guide.fox.current.color
            : tar.twin
              ? tar.twin.endsWith("Moon")
                ? "#88edff"
                : tar.twin.endsWith("Sun")
                  ? "#ffd485"
                  : guide.twins.current?.tint || "#fff0b6"
              : boat.current?.color ||
                (!s.quest && guide.bloom.pin?.color) ||
                (!s.quest && guide.nets.pin?.color) ||
                (!s.quest && guide.song.pin?.color) ||
                guide.sky.tint ||
                "#ffde80",
    );
    const span = Math.min(10, gap - 0.88),
      count = Math.min(16, Math.ceil(span / 0.56));
    beads.count = count;
    for (let i = 0; i < count; i++) {
      const a = (i + ((t * 1.42) % 1)) / count;
      dummy.position.copy(start).addScaledVector(direction, 0.49 + span * a);
      dummy.position.y += 0.09 * Math.sin(i * 1.2 + t);
      dummy.scale.setScalar(
        (0.75 + 0.43 * Math.cos(i * 0.86 - t * 2.6)) *
          Math.min(1, 6 * a, 6 * (1 - a)),
      );
      dummy.rotation.set(t * 0.6, 0, 0.58);
      dummy.updateMatrix();
      beads.setMatrixAt(i, dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
  }
  return {
    arrival(renderer, aspect, t, reduced) {
      if (boat.parent !== postcard.scene) postcard.scene.add(boat);
      boat.visible = true;
      postcard.paint(renderer, boat, aspect, t, reduced);
    },
    tick(s, guide, local, camera, t, hidden) {
      if (boat.parent !== scene) scene.add(boat);
      postcard.reset();
      const f = guide.ferry,
        lamp = f.current;
      boat.visible = s.chapterDone && (f.active || f.arrived);
      if (boat.visible) {
        const stops = [
            [-5, -20],
            [0, -15],
            [2, -9],
            [0, -4.9],
          ],
          step = f.active ? f.step : 3;
        const [x, z] = stops[step];
        boat.position.set(x, 0.31 + Math.sin(t * 1.2) * 0.038, z);
        boat.rotation.set(0, -1.27, Math.sin(t) * 0.01);
        if (boat.position.distanceTo(camera.position) < 3.2)
          boat.visible = false;
      }
      for (let i = 0; i < pier.length; i++) {
        const p = pier[i];
        p.visible =
          s.profile.completed.includes(d.requests[2 - i].id) &&
          p.position.distanceTo(camera.position) > 1.1;
        p.rotation.z = 0.057 * Math.sin(t + i);
      }
      hoop.visible = !!lamp && !hidden;
      if (hoop.visible) {
        hoop.position.fromArray(lamp.at);
        hoop.quaternion.copy(camera.quaternion);
        hoop.scale.setScalar(f.until ? 1 + 0.024 * Math.sin(t * 5) : 0.56);
        circle.material.color.set(f.until ? "#a2ffed" : lamp.color);
        flame.material.color.set(lamp.color);
        flame.material.opacity = f.until ? 0.25 : 0.75;
      }
      if (hidden) beads.visible = false;
      else trail(local, guide, s, t);
    },
  };
}
