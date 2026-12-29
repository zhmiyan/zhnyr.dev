// Build-time only. The OpenGame license permits use inside this finished game,
// NOT publishing these bytes (including the adaptation) as source or stock.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier as meshopt } from 'three/addons/libs/meshopt_simplifier.module.js';

const source = 'https://characters.opengame.io/p/tobias-pennywhistle.93a83c05c40b7fa4.glb?via=api';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const output = new URL('../.open-game/knight.glb', import.meta.url);

// Keep the work off the player's GPU: even a compressed 4K JPEG can occupy
// ~85 MiB of mipmapped RGBA. No intermediate source files are written.
function downsample(jpeg) {
  return execFileSync('python3', ['-B', '-c', `
from io import BytesIO
import sys
from PIL import Image
with Image.open(BytesIO(sys.stdin.buffer.read())) as image:
    image.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
    image.save(sys.stdout.buffer, 'JPEG', quality=89, subsampling=0, optimize=True)
`], { input: jpeg, timeout: 30000 });
}

export async function prepareKnight(input) {
  if (digest(input) !== '93a83c05c40b7fa4fbb0cec8ec841e0214758526e8b337151fc18e3f9efee808') {
    throw new Error('OpenGame knight checksum mismatch; refusing to use an unknown source.');
  }
  // Layout is specific to the pinned GLB: one indexed, interleaved skinned mesh.
  const end = 20 + input.readUInt32LE(12);
  const g = JSON.parse(input.toString('utf8', 20, end));
  const view = i => {
    const { byteOffset, byteLength } = g.bufferViews[i];
    return input.subarray(end + 8 + byteOffset, end + 8 + byteOffset + byteLength);
  };
  const indices = view(4), vertices = view(5);
  const stride = g.bufferViews[5].byteStride;
  const xyz = new Float32Array(vertices.buffer, vertices.byteOffset, vertices.length / 4);
  const uv = new Float32Array(g.accessors[2].count * 2);
  for (let i = 0; i < uv.length; i += 2) {
    const off = i / 2 * stride + 24;
    uv[i] = vertices.readUInt16LE(off) / 65535;
    uv[i + 1] = vertices.readUInt16LE(off + 2) / 65535;
  }
  await meshopt.ready;
  const [tri] = meshopt.simplifyWithAttributes(
    new Uint32Array(indices.buffer, indices.byteOffset, indices.length / 4), xyz, stride / 4,
    uv, 2, [0.2, 0.2], null, 16000 * 3, 0.025, ['Permissive', 'Prune'],
  );
  const [remap, count] = meshopt.compactMesh(tri);
  if (count >= 65536 || tri.length > 90000) throw new Error('Knight exceeds arena budget');
  const compact = Buffer.alloc(count * stride);
  for (let i = 0; i < remap.length; i++) {
    if (remap[i] < count) vertices.copy(compact, remap[i] * stride, i * stride, (i + 1) * stride);
  }
  const parts = [view(3), Buffer.from(new Uint16Array(tri).buffer), compact, downsample(view(0))];
  // Keep skin weights, original bones and painted albedo. Tiny armor needs no
  // normal or ORM maps; our lit enamel and new regalia are applied in-game.
  g.images = [g.images[0]];
  g.images[0].bufferView = 3;
  g.textures = [g.textures[0]];
  g.materials = [{ name: 'Pocket knight', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0 } }];
  g.accessors[0].bufferView = 0;
  Object.assign(g.accessors[1], { bufferView: 1, componentType: 5123, count: tri.length });
  for (const a of g.accessors.slice(2)) Object.assign(a, { bufferView: 2, count });
  let size = 0;
  g.bufferViews = parts.map(part => {
    const v = { buffer: 0, byteOffset: size, byteLength: part.length };
    size += (part.length + 3) & ~3;
    return v;
  });
  g.bufferViews[2].byteStride = stride;
  g.buffers[0].byteLength = size;
  const json = Buffer.from(JSON.stringify(g));
  const length = (json.length + 3) & ~3;
  const bin = 28 + length;
  const glb = Buffer.alloc(bin + size);
  glb.write('glTF');
  glb.writeUInt32LE(2, 4);
  glb.writeUInt32LE(glb.length, 8);
  glb.writeUInt32LE(length, 12);
  glb.write('JSON', 16);
  glb.fill(32, 20, 20 + length);
  json.copy(glb, 20);
  glb.writeUInt32LE(size, 20 + length);
  glb.write('BIN', 24 + length);
  parts.forEach((part, i) => part.copy(glb, bin + g.bufferViews[i].byteOffset));
  return glb;
}

export async function ensureKnight() {
  const cached = await readFile(output).catch(e => { if (e.code !== 'ENOENT') throw e; });
  if (cached && digest(cached) === '03d9bbb55a98049ca23f3cd5aff1b9e6d0198fba49dfa7da3415a5dabc599b27') return output;
  const response = await fetch(source, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`OpenGame knight: HTTP ${response.status}`);
  const glb = await prepareKnight(Buffer.from(await response.arrayBuffer()));
  await mkdir(new URL('.', output), { recursive: true });
  await writeFile(output, glb);
  console.log(`Prepared OpenGame pocket knight (${glb.length} bytes) for Born a Mob.`);
  return output;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await ensureKnight();
