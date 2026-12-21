import { DatabaseSync, backup } from 'node:sqlite';
import { fresh, restore } from '../core/save.js';
export function openStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS journals (id TEXT PRIMARY KEY, body TEXT NOT NULL)`);
  const get = db.prepare('SELECT body FROM journals WHERE id=?');
  const put = db.prepare(
    'INSERT INTO journals VALUES(?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body',
  );
  return {
    load(key, now) {
      const row = get.get(key);
      return row ? restore(JSON.parse(row.body)) : fresh(now);
    },
    save(keys, homes) {
      db.exec('BEGIN IMMEDIATE');
      try {
        keys.forEach((key, i) => put.run(key, JSON.stringify(restore(homes[i]))));
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    backup: (target) => backup(db, target),
    close: () => db.close(),
  };
}
