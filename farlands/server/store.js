import { DatabaseSync } from 'node:sqlite';

export function openStore(file) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=2000;
    CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, state TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS plots (lot TEXT PRIMARY KEY, owner TEXT UNIQUE, rev INTEGER NOT NULL, state TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS markets (town TEXT PRIMARY KEY, version INTEGER NOT NULL, state TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS delays (site TEXT PRIMARY KEY, until INTEGER NOT NULL);`);
  const land = db.prepare('SELECT lot,owner,rev,state FROM plots');
  const post = db.prepare(`INSERT INTO plots(lot,owner,rev,state) VALUES(?,?,?,?)
   ON CONFLICT(lot) DO UPDATE SET owner=excluded.owner, rev=excluded.rev,state=excluded.state WHERE plots.rev=excluded.rev-1`);
  const branch = db.prepare('SELECT version,state FROM markets WHERE town=?');
  const writeBranch = db.prepare(
    'INSERT OR REPLACE INTO markets(town,version,state) VALUES(?,?,?)',
  );
  function market(town) {
    const row = branch.get(town);
    return row
      ? { version: row.version, record: JSON.parse(row.state) }
      : { version: 0, record: {} };
  }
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
    // One final turn can earn ore for several present players. Commit the whole crew or none.
    saveCrew(receipts) {
      db.exec('BEGIN IMMEDIATE');
      try {
        for (const [id, player] of receipts) save(id, player);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    plots() {
      return Object.fromEntries(
        land.all().map((r) => [r.lot, { ...JSON.parse(r.state), owner: r.owner, rev: r.rev }]),
      );
    },
    build(id, player, lot, { owner, rev, ...state }) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const prior = read.get(id);
        if (
          !prior ||
          (JSON.parse(prior.state).ledger?.revision ?? 0) !== player.ledger.revision - 1 ||
          !post.run(lot, owner, rev, JSON.stringify(state)).changes
        ) {
          db.exec('ROLLBACK');
          return false;
        }
        save(id, player);
        db.exec('COMMIT');
        return true;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    market,
    // Player receipt, consumed goods and public stock share a single commit.
    settle(id, player, town, version, record) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const row = read.get(id);
        const current = row && JSON.parse(row.state);
        if (
          !current ||
          (current.ledger?.revision ?? 0) !== player.ledger.revision - 1 ||
          (record && (branch.get(town)?.version ?? 0) !== version)
        ) {
          db.exec('ROLLBACK');
          return false;
        }
        if (record) writeBranch.run(town, version + 1, JSON.stringify(record));
        save(id, player);
        db.exec('COMMIT');
        return true;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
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
