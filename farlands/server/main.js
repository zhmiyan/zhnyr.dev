import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { launch } from './app.js';

const file = process.env.SAVE_DB || 'state/vale.sqlite';
if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
const app = await launch({
  port: Number(process.env.PORT || 17991),
  file,
  origin: process.env.PUBLIC_ORIGIN,
  revision: process.env.REVISION,
});
console.info(`Farlands listening on http://127.0.0.1:${app.port}/farlands/`);
let stopping = false;
for (const signal of ['SIGTERM', 'SIGINT'])
  process.once(signal, async () => {
    if (!stopping) {
      stopping = true;
      await app.close();
    }
  });
