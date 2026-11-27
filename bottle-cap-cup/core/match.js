import { randomUUID } from "node:crypto";
import { spawn, score, distance, FLICKS } from "./table.js";
import { simulate } from "./physics.js";
const TURN_MS = 45000;
export class Match {
  constructor(count, mode, now, layout = 0, first = 0) {
    this.mode = mode;
    this.layout = layout;
    this.id = randomUUID();
    this.caps = spawn(count);
    this.used = Array(count).fill(0);
    this.active = first % count;
    this.phase = "aim";
    this.serial = 0;
    this.deadline = mode === "party" ? now + TURN_MS : null;
    this.trace = null;
    this.last = "";
  }
  get scores() {
    return this.caps.map((p) => score(p, this.layout));
  }
  get key() {
    return `${this.id}:${this.serial}`;
  }
  play(seat, msg, now) {
    this.advance(now);
    if (this.phase !== "aim" || seat !== this.active || msg.turn !== this.key)
      return false;
    if (msg.type === "hold" && this.mode === "party") {
      this.used[seat]++;
      this.last = "held position";
      this.next(now);
      return true;
    }
    if (msg.type !== "flick" || ![msg.x, msg.y].every(Number.isFinite))
      return false;
    const magnitude = Math.hypot(msg.x, msg.y);
    if (magnitude < 0.035 || magnitude > 1.00001) return false;
    this.trace = simulate(this.caps, seat, msg, this.layout);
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
      this.caps = this.trace.end;
      this.trace = null;
      this.next(now);
    } else {
      this.used[this.active]++;
      this.last = "ran out of time";
      this.next(now);
    }
    return true;
  }
  next(now) {
    this.serial++;
    if (
      (this.mode === "solo" && this.scores[0] > 0) ||
      this.used.every((n) => n >= FLICKS)
    ) {
      this.phase = "result";
      this.deadline = null;
      return;
    }
    do {
      this.active = (this.active + 1) % this.caps.length;
    } while (this.used[this.active] >= FLICKS);
    this.phase = "aim";
    this.deadline = this.mode === "party" ? now + TURN_MS : null;
  }
  view(now) {
    const scores = this.scores;
    const dist = this.caps.map((p) =>
      Math.round(distance(p, this.layout) * 1000),
    );
    const high = Math.max(...scores);
    const near = Math.min(...dist.filter((_, i) => scores[i] === high));
    const winners =
      this.phase !== "result"
        ? []
        : this.mode === "solo"
          ? high
            ? [0]
            : []
          : scores.flatMap((s, i) =>
              s === high && dist[i] === near ? [i] : [],
            );
    return {
      phase: this.phase,
      mode: this.mode,
      layout: this.layout,
      turn: this.key,
      active: this.active,
      caps: this.caps,
      used: this.used,
      scores,
      winners,
      deadline: this.deadline,
      now,
      last: this.last,
      ...(this.trace
        ? {
            trace: {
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
