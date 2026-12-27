import { DatabaseSync } from 'node:sqlite';

export function openStore(file) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=2000;
    CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, state TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS delays (site TEXT PRIMARY KEY, until INTEGER NOT NULL);`);
  const read = db.prepare('SELECT state FROM players WHERE id=?');
  const write = db.prepare('INSERT OR REPLACE INTO players(id,state) VALUES(?,?)');
  const pending = db.prepare('SELECT site,until FROM delays WHERE until>?');
  const claim = db.prepare(`INSERT INTO delays(site,until) VALUES(?,?)
    ON CONFLICT(site) DO UPDATE SET until=excluded.until WHERE delays.until<=?`);
  function save(id, player) {
    write.run(id, JSON.stringify(player));
  }
  return {
    save,
    load(id) {
      const row = read.get(id);
      if (!row) return null;
      const data = JSON.parse(row.state);
      if (data.v !== 1) throw Error('Unsupported player save version');
      return data;
    },
    delays(now) {
      return new Map(pending.all(now).map((r) => [r.site, r.until]));
    },
    commit(id, player, site, until, now) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const won = claim.run(site, until, now).changes === 1;
        if (won) save(id, player);
        db.exec('COMMIT');
        return won;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close() {
      db.close();
    },
  };
}
