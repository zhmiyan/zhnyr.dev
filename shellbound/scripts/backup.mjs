import { DatabaseSync, backup } from 'node:sqlite';
import { existsSync } from 'node:fs';
const [file, target] = process.argv.slice(2);
if (!file || !target || existsSync(target))
  throw Error('Specify a database and an unused backup path.');
process.umask(0o077);
const db = new DatabaseSync(file, { readOnly: true });
try {
  await backup(db, target);
} finally {
  db.close();
}
