import { DatabaseSync, backup } from "node:sqlite";
import { open, unlink } from "node:fs/promises";
import { resolve } from "node:path";
const [source, dest] = process.argv.slice(2);
if (!source || !dest || resolve(source) === resolve(dest))
  throw Error("Usage: node scripts/backup.mjs SOURCE_DB NEW_BACKUP");
process.umask(0o077);
const db = new DatabaseSync(source, { readOnly: true });
let own = false;
try {
  if (db.prepare("PRAGMA user_version").get().user_version !== 1)
    throw Error("Unsupported database schema");
  const f = await open(dest, "wx", 0o600);
  own = true;
  await f.close();
  await backup(db, dest);
  const check = new DatabaseSync(dest, { readOnly: true });
  try {
    if (check.prepare("PRAGMA quick_check").get().quick_check !== "ok")
      throw Error("Backup integrity check failed");
  } finally {
    check.close();
  }
  console.info("Journal backup verified.");
} catch (e) {
  if (own) await unlink(dest).catch(() => {});
  throw e;
} finally {
  db.close();
}
