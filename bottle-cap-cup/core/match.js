import { randomUUID } from "node:crypto";
import { ready, field, canUse, settle, damage } from "./sea.js";
import {
  W,
  H,
  spawn,
  score,
  distance,
  FLICKS,
  starsFor,
  TABLES,
} from "./table.js";
import { simulate } from "./physics.js";
const TURN_MS = 45000;
export class Match {
  constructor(count, mode, now, layout = 0, first = 0) {
    this.mode = mode;
    this.layout = layout;
    this.id = randomUUID();
    this.table = TABLES[layout];
    this.raid = this.table.boss ? ready(this.table) : null;
    this.damage = Array(count).fill(0);
    this.caps = spawn(this.raid ? 1 : count);
    this.owners = starsFor(layout, mode === "party").map(() => -1);
    this.limit = this.raid ? this.table.shots : mode === "run" ? 4 : FLICKS;
    this.used = Array(count).fill(0);
    this.active = first % count;
    this.phase = "aim";
    this.serial = 0;
    this.spotters = new Set();
    this.deadline = mode === "party" ? now + TURN_MS : null;
    this.trace = null;
    this.last = "";
  }
  get scores() {
    if (this.raid) return [...this.damage];
    if (this.mode === "run" && this.owners.includes(-1)) return [0];
    return this.caps.map(
      (p, i) =>
        score(p, this.layout) +
        (this.mode === "party"
          ? 2 * this.owners.filter((owner) => owner === i).length
          : 0),
    );
  }
  get key() {
    return `${this.id}:${this.serial}`;
  }
  spot(seat, { turn, x, y }) {
    if (
      !this.raid ||
      this.mode !== "party" ||
      this.phase !== "aim" ||
      turn !== this.key ||
      seat === this.active ||
      !Number.isInteger(seat) ||
      seat < 0 ||
      seat >= this.used.length ||
      this.spotters.has(seat)
    )
      return null;
    if (![x, y].every(Number.isFinite) || x < 0 || x > W || y < 0 || y > H)
      return null;
    this.spotters.add(seat);
    return { seat, x, y, turn };
  }
  play(seat, msg, now) {
    this.advance(now);
    if (this.phase !== "aim" || seat !== this.active || msg.turn !== this.key)
      return false;
    if (!this.raid && msg.type === "hold" && this.mode === "party") {
      this.used[seat]++;
      this.last = "held position";
      this.next(now);
      return true;
    }
    if (msg.type !== "flick" || ![msg.x, msg.y].every(Number.isFinite))
      return false;
    const magnitude = Math.hypot(msg.x, msg.y);
    if (magnitude < 0.035 || magnitude > 1.00001) return false;
    if (this.raid) {
      const skill = msg.skill ?? "plain";
      if (!canUse(this.raid, skill)) return false;
      this.trace = simulate(
        this.caps,
        0,
        msg,
        this.layout,
        field(this.table, this.raid.shots, skill),
      );
      this.trace.skill = skill;
      if (this.trace.hit)
        this.trace.hit.damage = Math.min(
          this.raid.hp,
          damage(this.table, this.trace.hit, skill),
        );
    } else this.trace = simulate(this.caps, seat, msg, this.layout);
    this.trace.pickups = this.trace.pickups.filter(
      (e) => this.owners[e.star] === -1,
    );
    this.used[seat]++;
    this.last = "flicked";
    this.phase = "rolling";
    this.started = now;
    this.deadline = now + this.trace.duration + 140;
    return true;
  }
  advance(now) {
    if (
      this.phase === "result" ||
      this.deadline === null ||
      now < this.deadline
    )
      return false;
    if (this.phase === "rolling") {
      if (this.raid) this.resolveRaid(this.trace.hit, this.trace.skill);
      else this.caps = this.trace.end;
      for (const { star, seat } of this.trace.pickups) this.owners[star] = seat;
      this.trace = null;
      this.next(now);
    } else {
      this.used[this.active]++;
      this.last = "ran out of time";
      if (this.raid) this.resolveRaid(null, "timeout");
      this.next(now);
    }
    return true;
  }
  resolveRaid(hit, skill) {
    this.raid = settle(this.raid, this.active, hit, skill);
    this.damage[this.active] += this.raid.last.damage;
  }
  next(now) {
    this.serial++;
    this.spotters.clear();
    if (this.raid) {
      if (!this.raid.hp || !this.raid.hearts || this.raid.shots >= this.limit) {
        this.phase = "result";
        this.deadline = null;
      } else {
        this.active = (this.active + 1) % this.used.length;
        this.phase = "aim";
        this.deadline = this.mode === "party" ? now + TURN_MS : null;
      }
      return;
    }
    if (
      (this.mode !== "party" && this.scores[0] > 0) ||
      this.used.every((n) => n >= this.limit)
    ) {
      this.phase = "result";
      this.deadline = null;
      return;
    }
    do {
      this.active = (this.active + 1) % this.caps.length;
    } while (this.used[this.active] >= this.limit);
    this.phase = "aim";
    this.deadline = this.mode === "party" ? now + TURN_MS : null;
  }
  winners(scores) {
    if (this.phase !== "result") return [];
    if (this.raid) return this.raid.hp === 0 ? this.used.map((_, i) => i) : [];
    const dist = this.caps.map((p) =>
      Math.round(distance(p, this.layout) * 1000),
    );
    const high = Math.max(...scores);
    const near = Math.min(...dist.filter((_, i) => scores[i] === high));
    return this.mode !== "party"
      ? high
        ? [0]
        : []
      : scores.flatMap((s, i) => (s === high && dist[i] === near ? [i] : []));
  }
  view(now) {
    const scores = this.scores,
      winners = this.winners(scores);
    return {
      raid: this.raid,
      phase: this.phase,
      mode: this.mode,
      layout: this.layout,
      turn: this.key,
      active: this.active,
      caps: this.caps,
      used: [...this.used],
      limit: this.limit,
      owners: [...this.owners],
      scores,
      winners,
      deadline: this.deadline,
      now,
      last: this.last,
      ...(this.trace
        ? {
            trace: {
              ...(this.raid
                ? { hit: this.trace.hit, skill: this.trace.skill }
                : {}),
              pickups: this.trace.pickups,
              frames: this.trace.frames,
              interval: this.trace.interval,
              duration: this.trace.duration,
            },
            started: this.started,
          }
        : {}),
    };
  }
}
