import { build } from 'esbuild';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
const { metafile } = await build({
  entryPoints: ['client/main.js', 'client/style.css'],
  outdir: 'dist',
  format: 'esm',
  target: 'es2022',
  bundle: true,
  minify: true,
  splitting: true,
  metafile: true,
  entryNames: '[name]-[hash]',
  loader: { '.webp': 'file', '.woff2': 'file' },
});
let html = readFileSync('client/index.html', 'utf8');
for (const [file, meta] of Object.entries(metafile.outputs))
  if (meta.entryPoint) html = html.replace(meta.entryPoint, file.slice(5));
writeFileSync('dist/index.html', html);
writeFileSync(
  'dist/licenses.txt',
  ['three', 'lucide', '@fontsource-variable/fraunces', '@fontsource-variable/nunito']
    .map((name) => name + '\n' + readFileSync(`node_modules/${name}/LICENSE`, 'utf8'))
    .join('\n'),
);
