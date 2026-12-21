import { createService } from './app.js';
const port = Number(process.env.PORT || 18783);
const production = process.env.NODE_ENV === 'production';
if (production && (!process.env.SAVE_DB || !process.env.PUBLIC_ORIGIN))
  throw Error('Missing deployment settings');
const serve = production ? undefined : (await import('../scripts/preview.mjs')).serve;
createService({
  origin: process.env.PUBLIC_ORIGIN,
  dbPath: process.env.SAVE_DB || 'local.sqlite',
  serve,
}).listen(port, '127.0.0.1');
