// Copy, never compile. A brand-new directory ensures a release cannot inherit unlisted files.
import { mkdir, copyFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { assets } from '../server/assets.js';
const dest = process.argv[2];
if (!dest) throw Error('Pass the destination directory');
await mkdir(dest);
for (const [name, file] of assets()) {
  const path = join(dest, name);
  await mkdir(dirname(path), { recursive: true });
  await copyFile(file, path);
}
