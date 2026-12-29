import { getShop } from "./shop.js";
import { pick, walk } from "./space.js";

export const RULES = Object.freeze({
  hideMs: 12000,
  huntMs: 60000,
  meowMs: 20000,
  hopMs: 6000,
  bluffMs: 12000,
  darts: 3,
});

// No network, DOM, or timers here: the caller supplies time in milliseconds.
export class Room {
  constructor(id, name, roll = (n) => Math.floor(Math.random() * n), map) {
    this.shop = getShop(map);
    this.id = id;
    this.name = name;
    this.roll = roll;
    this.seats = [];
    this.round = 0;
    this.phase = "waiting";
  }
  get joinable() {
    return this.phase === "waiting" && this.seats.length === 1;
  }
  join(id, now) {
    if (this.seats.includes(id) || this.seats.length >= 2)
      throw Error("Room is full.");
    this.seats.push(id);
    if (this.seats.length === 2) this.start(now);
  }
  start(now) {
    this.round++;
    this.phase = "hide";
    this.deadline = now + RULES.hideMs;
    this.hider = this.seats[(this.round - 1) % 2];
    this.disguise = this.shop.props[this.roll(this.shop.props.length)].id;
    this.position = { ...this.shop.spawn };
    this.darts = RULES.darts;
    this.ready = new Set();
    this.result = null;
    this.hint = null;
    this.tell = null;
    this.lastHop = -Infinity;
    this.lastBluff = -Infinity;
    this.echo = null;
    this.bait = null;
    this.fooled = 0;
    this.lastTag = -Infinity;
    this.pitch = -0.095;
    this.zoom = false;
    this.shot = null;
    this.input = null;
    this.lastStep = now;
  }
  leave(id) {
    this.seats = this.seats.filter((p) => p !== id);
    this.phase = "waiting";
    this.round = 0;
    this.input = null;
    this.ready?.clear();
  }
  hunt(now) {
    this.phase = "hunt";
    this.deadline = now + RULES.huntMs;
    this.huntStart = now;
    this.lastStep = now;
  }
  finish(result) {
    this.phase = "result";
    this.result = result;
    this.input = null;
  }
  step(now) {
    if (this.phase === "hide" && now >= this.deadline) this.hunt(this.deadline);
    if (this.phase !== "hunt") return;
    if (now >= this.deadline) {
      this.finish("survived");
      return;
    }
    if (this.input) {
      const dt = Math.min(
        0.12,
        Math.max(0, Math.min(now, this.input.until) - this.lastStep) / 1000,
      );
      if (dt > 0)
        this.position = walk(this.position, this.input, dt, this.shop);
    }
    this.lastStep = now;
    const n = Math.floor((now - this.huntStart) / RULES.meowMs);
    if (n > 0 && n !== (this.hint?.n || 0))
      this.hint = { n, zone: this.shop.byId(this.disguise).zone };
  }
  act(id, msg, now, peeking = false) {
    if (!this.seats.includes(id) || !msg || typeof msg !== "object") return;
    this.step(now);
    const hiding = id === this.hider;
    if (msg.type === "again" && this.phase === "result") {
      this.ready.add(id);
      if (this.ready.size === 2) this.start(now);
      return;
    }
    if (this.phase !== "hide" && this.phase !== "hunt") return;
    if (
      hiding &&
      (msg.type === "choose" || msg.type === "bluff") &&
      this.shop.byId(msg.id) &&
      msg.id !== this.disguise
    ) {
      const fake = msg.type === "bluff";
      if (fake) {
        if (this.phase !== "hunt" || now - this.lastBluff < RULES.bluffMs)
          return;
        this.lastBluff = now;
        this.bait = { id: msg.id, until: now + 4000 };
      } else {
        if (this.phase === "hunt") {
          if (now - this.lastHop < RULES.hopMs) return;
          this.lastHop = now;
          if (this.bait?.id === msg.id) this.bait = null;
        }
        this.disguise = msg.id;
      }
      if (this.phase === "hunt") {
        this.echo = this.tell;
        this.tell = { id: msg.id, until: now + 900 };
      }
      return;
    }
    if (hiding && msg.type === "lock" && this.phase === "hide") {
      this.hunt(now);
      return;
    }
    if (hiding || this.phase !== "hunt") return;
    if (
      msg.type === "move" &&
      [msg.front, msg.side, msg.yaw].every(Number.isFinite)
    ) {
      const clamp = (v) => Math.max(-1, Math.min(1, v));
      this.input = {
        front: clamp(msg.front),
        side: clamp(msg.side),
        sprint: msg.sprint === true,
        yaw: msg.yaw % (2 * Math.PI),
        until: now + 280,
      };
      this.position.yaw = this.input.yaw;
      if (Number.isFinite(msg.pitch))
        this.pitch = Math.max(-1.02, Math.min(1.02, msg.pitch));
      this.zoom = msg.zoom === true;
    }
    if (
      msg.type === "tag" &&
      now - this.lastTag >= 350 &&
      Array.isArray(msg.dir) &&
      msg.dir.length === 3 &&
      msg.dir.every(Number.isFinite)
    ) {
      const d = Math.hypot(...msg.dir);
      if (d < 0.98 || d > 1.02) return;
      const hit = pick(
        this.position,
        msg.dir,
        peeking ? this.disguise : null,
        this.shop,
      );
      if (!hit) return; // Decoration and empty space never consume a dart.
      this.lastTag = now;
      this.shot = hit;
      this.tricked =
        hit !== this.disguise && hit === this.bait?.id && now < this.bait.until;
      if (this.tricked) {
        this.fooled++;
        this.bait = null;
      }
      this.darts--;
      if (hit === this.disguise) this.finish("found");
      else if (this.darts === 0) this.finish("out");
    }
  }
  view(id, now) {
    const view = {
      id: this.id,
      name: this.name,
      map: this.shop.id,
      round: this.round,
      phase: this.phase,
      players: this.seats.length,
    };
    if (this.phase === "waiting") return view;
    view.role = id === this.hider ? "hider" : "hunter";
    if (id === this.hider) view.disguise = this.disguise;
    view.seconds = Math.max(0, Math.ceil((this.deadline - now) / 1000));
    view.darts = this.darts;
    view.position = { ...this.position };
    view.hint = this.hint;
    view.echo = now < this.echo?.until ? this.echo.id : null;
    view.wobble = this.tell && now < this.tell.until ? this.tell.id : null;
    if (id === this.hider) {
      const { yaw } = this.position,
        c = Math.cos(this.pitch);
      view.bluffIn = Math.max(
        0,
        Math.ceil((this.lastBluff + RULES.bluffMs - now) / 1000),
      );
      view.bluff = now < this.bait?.until ? this.bait.id : null;
      view.fooled = this.fooled;
      view.tricked = !!this.tricked && now - this.lastTag < 1600;
      view.pitch = this.pitch;
      view.zoom = this.zoom;
      // Crosshair, not a promise about off-centre taps. Cover blocks it too.
      view.aim =
        this.phase === "hunt"
          ? pick(
              this.position,
              [-Math.sin(yaw) * c, Math.sin(this.pitch), -Math.cos(yaw) * c],
              null,
              this.shop,
            )
          : null;
      view.shot = now - this.lastTag < 1600 ? this.shot : null;
      view.hopIn = Math.max(
        0,
        Math.ceil((this.lastHop + RULES.hopMs - now) / 1000),
      );
    }
    if (this.phase === "result") {
      view.result = this.result;
      view.fooled = this.fooled;
      view.reveal = this.disguise;
      view.ready = this.ready.has(id);
    }
    return view;
  }
}
