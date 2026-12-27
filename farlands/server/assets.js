import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

export const base = '/farlands/';
const mime = {
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
  '.webp': 'image/webp',
};
export function assets() {
  const paths = new Map();
  for (const dir of ['client', 'content', 'core', 'world']) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      if (f.isFile() && /^[a-z0-9-]+\.(js|css|webp)$/.test(f.name))
        paths.set(`${dir}/${f.name}`, `${dir}/${f.name}`);
    }
  }
  for (const f of ['three.module.js', 'three.core.js'])
    paths.set(`vendor/${f}`, `node_modules/three/build/${f}`);
  paths.set('vendor/three.txt', 'node_modules/three/LICENSE');
  for (const family of ['fraunces', 'nunito-sans']) {
    const src = `node_modules/@fontsource-variable/${family}`;
    paths.set(`vendor/${family}.woff2`, `${src}/files/${family}-latin-wght-normal.woff2`);
    paths.set(`vendor/${family}.txt`, `${src}/LICENSE`);
  }
  return paths;
}

// Only the browser manifest is public. Production nginx serves the same files from a versioned directory.
export function frontend(revision) {
  const paths = assets(),
    prefix = `${base}ui/${revision}/`;
  return async (url, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    if (url === base) {
      const html = await readFile('index.html', 'utf8');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy':
          "default-src 'self'; script-src 'self'; img-src 'self' data:; style-src 'self'; connect-src 'self' wss://zhnyr.dev; base-uri 'none'; object-src 'none'; frame-ancestors 'none'",
      });
      res.end(html.replaceAll('./ui/dev/', `./ui/${revision}/`));
      return;
    }
    const file = url.startsWith(prefix) && paths.get(url.slice(prefix.length));
    if (!file) {
      res.writeHead(404).end();
      return;
    }
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(url)] }).end(data);
  };
}
