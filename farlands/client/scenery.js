import * as T from '../vendor/three.module.js';
import { size, height, lane, random, mill } from '../world/terrain.js';
import { radiusAt } from '../world/starfall.js';
import { field } from '../content/garden.js';
import { nearLot, street } from '../world/street.js';
import { ground as bedHeight, shore } from '../world/pond.js';
import { roomAt } from '../world/village.js';
import { Shapes } from './shapes.js';

const { sin, cos, abs } = Math;
const greens = ['#437e52', '#528d4e', '#72a454', '#98ba55'];
const gold = ['#af643d', '#df8036', '#edab38', '#ffd458'];
const spruce = ['#225752', '#2f7260', '#3d8b66', '#5eaa70'];
const tint = (s, f) => new T.Color(s).multiplyScalar(f);

function tree(b, { x, z, tone, scale: s }, rnd) {
  const y = height(x, z),
    pine = tone < 0.35,
    palette = pine ? spruce : tone > 0.78 ? gold : greens;
  b.add('skirt', '#7b5037', x, y + 1.45 * s - 0.12, z, 0.245 * s, 3.4 * s, 0.235 * s);
  if (pine) {
    for (let i = 0; i < 4; i++)
      b.add(
        'cone',
        palette[i],
        x,
        y + (2.4 + i * 0.92) * s,
        z,
        (1.55 - 0.27 * i) * s,
        (2.55 - 0.16 * i) * s,
        (1.55 - 0.27 * i) * s,
        0,
        i,
      );
    return;
  }
  for (let n = 0; n < 5; n++) {
    const a = n * 2.4,
      t = n === 4 ? 0 : 1.1 * s,
      h = (n === 4 ? 4.62 : 3.2 + rnd() * 0.73) * s;
    b.add(
      'pole',
      '#805339',
      x + cos(a) * t * 0.51,
      y + 2.55 * s,
      z + sin(a) * t * 0.51,
      0.115 * s,
      1.98 * s,
      0.115 * s,
      sin(a) * 0.65,
      0,
      -cos(a) * 0.65,
    );
    b.add(
      'stone',
      palette[Math.min(3, Math.floor(n * 0.75))],
      x + t * cos(a),
      y + h,
      z + t * sin(a),
      1.37 * s,
      1.44 * s,
      1.48 * s,
      a * 0.2,
      a,
      0.12,
    );
  }
}
function ground(b, chunk, rnd) {
  const x0 = chunk.i * size,
    z0 = chunk.j * size;
  const point = (x, z) => {
    const v = abs(x - lane(z)),
      path = v < 1.02 + rnd() * 0.45 || street(x, z);
    const shade =
      sin(x * 0.4 + cos(z * 0.42)) * 0.1 + sin(z * 0.42) * 0.09 + cos(x * 0.18 + z * 0.13) * 0.09;
    const depth = radiusAt(x, z);
    const color = tint(
      depth < 1.13
        ? path
          ? '#d1a97d'
          : depth < 0.81
            ? shade > 0.07
              ? '#8983a3'
              : '#747392'
            : depth < 0.98
              ? '#575474'
              : '#a79082'
        : path
          ? '#e3bb79'
          : v < 1.85
            ? '#bbc260'
            : shade > 0.055
              ? '#9dc657'
              : '#83b655',
      0.91 + shade + rnd() * 0.11,
    );
    return [
      x,
      bedHeight(x, z, height(x, z)),
      z,
      shore(x, z) < 0.87 ? new T.Color('#d5ba76') : color,
    ];
  };
  let last;
  for (let j = 0; j <= size; j++) {
    const row = [];
    for (let i = 0; i <= size; i++) {
      row.push(point(x0 + i, z0 + j));
      if (!i || !j) continue;
      for (const p of [last[i - 1], row[i - 1], last[i], row[i - 1], row[i], last[i]])
        b.point(...p);
    }
    last = row;
  }
  // Short tuft triangles and clustered wildflowers. No texture requests per tile.
  for (let i = 0; i < 560; i++) {
    const x = x0 + rnd() * size,
      z = z0 + rnd() * size,
      y = height(x, z),
      d = abs(x - lane(z));
    if (
      radiusAt(x, z) < 1.15 ||
      (Math.abs(x - field.x) < 4 && Math.abs(z - field.z) < 2.2) ||
      shore(x, z) < 0.88 ||
      roomAt({ x, z }) ||
      nearLot(x, z, 2.8) ||
      street(x, z)
    )
      continue;
    if (d < 1.3) {
      if (rnd() < 0.22) b.add('bud', '#d3ac73', x, y + 0.018, z, 0.1, 0.04, 0.07);
      continue;
    }
    const h = 0.09 + rnd() * 0.19,
      col = rnd() > 0.49 ? '#cfdf68' : '#76a743';
    for (const k of [-1, 0, 1]) {
      b.point(x - 0.05 + k * 0.072, y - 0.065, z + k * 0.03, '#6d9e43');
      b.point(x + 0.03 + k * 0.072, y - 0.055, z - k * 0.03, '#7fb844');
      b.point(x + 0.14 * k + 0.046, y + h * (k ? 0.68 : 1), z + 0.055, col);
    }
    if (i < 40) {
      const petal = ['#fff2b3', '#ffc43a', '#fa8e86', '#fff6db'][i % 4];
      for (let n = 0; n < 3; n++)
        b.add(
          'bud',
          petal,
          x + (rnd() - 0.5) * 0.32,
          y + h * 0.88,
          z + (rnd() - 0.5) * 0.19,
          0.06,
          0.056,
          0.06,
        );
    }
  }
}
function shade(base, x, z, w, d) {
  const shadow = '#18321f';
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7,
      next = ((i + 1) * Math.PI) / 7;
    base.point(x, height(x, z) + 0.052, z, shadow);
    for (const t of [a, next]) {
      const px = x + w * cos(t),
        pz = z + d * sin(t);
      base.point(px, height(px, pz) + 0.052, pz, shadow);
    }
  }
}
const shadowMaterial = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.25,
  depthWrite: false,
  side: T.DoubleSide,
});
export function landscape(chunk) {
  const group = new T.Group(),
    b = new Shapes(),
    dark = new Shapes(),
    rnd = random(chunk.i, chunk.j, 152);
  ground(b, chunk, rnd);
  for (const t of chunk.trees) {
    tree(b, t, rnd);
    shade(dark, t.x + 0.65, t.z + 0.24, 2.1 * t.scale, 1.65 * t.scale);
    b.add('bud', '#929573', t.x + 0.38, height(t.x, t.z) + 0.14, t.z + 0.22, 0.44, 0.32, 0.36);
  }
  for (const site of chunk.sites) {
    const { x, z } = site,
      y = height(x, z);
    shade(dark, x, z, 0.98, 0.71);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.39;
      b.add(
        'stone',
        ['#387744', '#53963e', '#78ab40'][i % 3],
        x + 0.43 * cos(a),
        y + 0.36 + (i % 3) * 0.065,
        z + 0.34 * sin(a),
        0.44,
        0.42,
        0.44,
        a,
        a,
      );
    }
    b.add('stone', '#77af42', x, y + 0.58, z, 0.53, 0.49, 0.53);
  }
  group.add(b.mesh(), dark.mesh(shadowMaterial));
  return group;
}
export function berries(spot, item) {
  const b = new Shapes();
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      d = i === 12 ? 0 : i % 2 ? 0.66 : 0.43;
    const x = cos(a) * d,
      z = sin(a) * d,
      y = i === 12 ? 1.14 : i % 2 ? 0.72 : 0.91;
    b.add('stone', item.color, x, y, z, 0.145, item.shape === 'plum' ? 0.19 : 0.145, 0.145);
    if (item.shape === 'pear') b.add('bud', item.color, x, y + 0.12, z, 0.105, 0.15, 0.105);
    b.add('bud', '#ecfa96', x + 0.04, y + 0.16, z, 0.09, 0.032, 0.05, 0, a, 0.4);
  }
  const mesh = b.mesh();
  mesh.position.set(spot.x, height(spot.x, spot.z), spot.z);
  return mesh;
}
export function windmill(scene) {
  const b = new Shapes(),
    sails = new Shapes(),
    oak = '#644432',
    linen = '#fff1c9',
    tile = '#bf5039';
  b.add('skirt', linen, 0, 3.38, 0, 2.53, 7.54, 2.53)
    .add('disc', oak, 0, 6.98, 0, 1.91, 0.34, 1.91)
    .add('cone', tile, 0, 8.17, 0, 2.2, 2.32, 2.2)
    .add('stone', '#ffc849', 0, 9.49, 0, 0.22)
    .add('box', oak, 0, 1, 2.34, 1.28, 2.28, 0.28)
    .add('box', '#40837a', 0, 1, 2.51, 0.96, 1.94, 0.12)
    .add('box', tile, 0, 2.36, 2.46, 1.68, 0.18, 1, 0.18);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    b.add('box', oak, 1.99 * sin(a), 4.72, 1.99 * cos(a), 0.55, 1.07, 0.18, 0, a);
    b.add('box', '#ffca65', 2.09 * sin(a), 4.72, 2.09 * cos(a), 0.38, 0.77, 0.05, 0, a);
  }
  for (const dir of [-1, 1]) {
    sails
      .add('box', oak, 0, dir * 2.37, 0, 0.14, 4.74, 0.18)
      .add('box', linen, 0.48 * dir, dir * 3.06, 0, 0.83, 3.16, 0.11);
    sails
      .add('box', oak, dir * 2.37, 0, 0, 4.74, 0.14, 0.18)
      .add('box', linen, dir * 3.06, -0.48 * dir, 0, 3.16, 0.83, 0.11);
    for (let j = 0; j < 6; j++) {
      sails.add('box', oak, 0.45 * dir, dir * (1.56 + j * 0.6), 0.07, 0.96, 0.047, 0.08);
      sails.add('box', oak, dir * (1.56 + j * 0.6), -0.45 * dir, 0.07, 0.047, 0.96, 0.08);
    }
  }
  sails.add('stone', oak, 0, 0, 0, 0.46);
  const house = b.mesh(),
    fan = sails.mesh();
  house.position.set(mill.x, height(mill.x, mill.z), mill.z);
  fan.position.copy(house.position);
  fan.position.y += 6.78;
  fan.position.z += 2.22;
  scene.add(house, fan);
  return fan;
}

export function backdrop(scene) {
  const b = new Shapes(),
    rnd = random(6, 71);
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4,
      r = 172 + rnd() * 40,
      x = r * cos(a),
      z = r * sin(a),
      h = 28 + rnd() * 55;
    b.add('cone', r > 194 ? '#b1bec4' : i % 2 ? '#92afba' : '#809da8', x, 1, z, 54, h, 54, 0, a);
    if (h > 59) b.add('cone', '#fffff2', x, h * 0.408, z, 10, h * 0.188, 10, 0, a);
  }
  for (let i = 0; i < 23; i++) {
    const x = rnd() * 270 - 135,
      y = rnd() * 26 + 15,
      z = rnd() * 270 - 135;
    for (let n = 0; n < 5; n++)
      b.add('stone', '#fff4e0', x + n * 4, y + rnd() * 2, z, 6 + rnd() * 5, 1 + rnd() * 3, 5);
  }
  // Low-detail terrain under the detailed streamed patches, so a chunk edge never exposes the sky.
  const hills = new Shapes();
  for (let i = -180; i < 180; i += 5)
    for (let j = -180; j < 180; j += 5) {
      for (const [x, z] of [
        [i, j],
        [i, j + 5],
        [i + 5, j],
        [i, j + 5],
        [i + 5, j + 5],
        [i + 5, j],
      ]) {
        hills.point(x, bedHeight(x, z, height(x, z)) - 0.52, z, '#96ba64');
      }
    }
  scene.add(hills.mesh());
  const far = b.mesh(new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
  scene.add(far);
  // Sunlit haze wraps the far hills but leaves the peaks visible.
  const uniforms = { light: { value: 1 }, dusk: { value: 0 }, phase: { value: Math.PI } };
  const sky = new T.Mesh(
    new T.SphereGeometry(330, 32, 26),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;uniform float light,dusk,phase;
      float seed(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec3 d=normalize(dir);
        vec3 sunAxis=normalize(vec3(.58*sin(phase),-.49*cos(phase)+.12,-1.));
        vec3 moonAxis=normalize(vec3(-.48*sin(phase)+.26,.42*cos(phase)-.04,-1.));
        float s=max(0.,dot(d,sunAxis)),m=max(0.,dot(d,moonAxis));
        float gradient=smoothstep(-.08,.46,d.y);
        vec3 noon=mix(vec3(.99,.89,.66),vec3(.23,.64,.88),gradient);
        vec3 evening=mix(vec3(1.,.54,.28),vec3(.27,.21,.52),gradient);
        vec3 night=mix(vec3(.32,.34,.54),vec3(.043,.087,.206),gradient);
        vec3 c=mix(mix(night,noon,light),evening,dusk*.94);
        vec2 uv=vec2(atan(d.z,d.x),asin(d.y))*95.;
        float star=seed(floor(uv));
        c+=vec3(.86,.95,1.)*(1.-light)*step(.979,star)*(1.-smoothstep(.022,.19,length(fract(uv)-.5)));
        c+=light*(vec3(.55,.34,.16)*pow(s,18.)+vec3(1.,.86,.56)*smoothstep(.998,.9984,s));
        c+=(1.-light)*vec3(.75,.86,1.)*(.22*pow(m,60.)+smoothstep(.9984,.9987,m));
        gl_FragColor=vec4(c,1.);}`,
    }),
  );
  scene.add(sky);
  const night = new T.Color('#42527f'),
    day = new T.Color('#ffffff'),
    sundown = new T.Color('#ffb080');
  return (camera, clock) => {
    uniforms.light.value = clock.light;
    uniforms.dusk.value = clock.dusk;
    uniforms.phase.value = clock.phase;
    far.material.color
      .copy(night)
      .lerp(day, clock.light)
      .lerp(sundown, clock.dusk * 0.5);
    sky.position.copy(camera.position);
    far.position.x = camera.position.x;
    far.position.z = camera.position.z;
  };
}
