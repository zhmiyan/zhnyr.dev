import { existsSync, readFileSync } from 'node:fs';
const types = {
  js: 'text/javascript',
  css: 'text/css',
  html: 'text/html',
  webp: 'image/webp',
  woff2: 'font/woff2',
  txt: 'text/plain',
};
export function serve(path, res) {
  const match = path.match(/^\/shellbound\/([a-zA-Z0-9_.-]*)$/);
  if (!match) return false;
  const name = match[1] || 'index.html',
    type = types[name.split('.').pop()];
  if (!type || !existsSync(`dist/${name}`)) return false;
  res.setHeader('Content-Type', type);
  res.end(readFileSync(`dist/${name}`));
  return true;
}
