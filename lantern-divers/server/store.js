import { DatabaseSync } from "node:sqlite";
import { randomBytes, createHash } from "node:crypto";
import { fresh, checkProfile } from "../domain/progress.js";
const hash = (t) => createHash("sha256").update(t).digest("hex");
export class Store {
  constructor(file) {
    this.db = new DatabaseSync(file);
    this.db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=2500;");
    const v = this.db.prepare("PRAGMA user_version").get().user_version;
    if (v === 0)
      this.db.exec(
        "BEGIN; CREATE TABLE saves (guest TEXT PRIMARY KEY, journal TEXT NOT NULL, updated INTEGER NOT NULL); PRAGMA user_version=1; COMMIT;",
      );
    else if (v !== 1) {
      this.db.close();
      throw Error("Unsupported database version");
    }
    this.get = this.db.prepare("SELECT journal FROM saves WHERE guest=?");
    this.add = this.db.prepare("INSERT INTO saves VALUES(?,?,?)");
    this.put = this.db.prepare(
      "UPDATE saves SET journal=?,updated=? WHERE guest=?",
    );
  }
  create() {
    const token = randomBytes(32).toString("base64url"),
      key = hash(token),
      profile = fresh();
    this.add.run(key, JSON.stringify(profile), Date.now());
    return { token, key, profile };
  }
  byKey(key) {
    const row = this.get.get(key);
    return row ? { key, profile: checkProfile(JSON.parse(row.journal)) } : null;
  }
  session(token) {
    if (typeof token !== "string" || !/^[-_a-zA-Z0-9]{43}$/.test(token))
      return null;
    return this.byKey(hash(token));
  }
  commit(changes) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      for (const [key, p] of changes) {
        checkProfile(p);
        if (this.put.run(JSON.stringify(p), Date.now(), key).changes !== 1)
          throw Error("Journal missing");
      }
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  close() {
    this.db.close();
  }
}
