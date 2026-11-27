import {
  idle,
  swim,
  dist,
  airSource,
  atDock,
  REACH,
  lineOpen,
} from "../shared/world.js";
import { reward, upgrade, nextRequest } from "./progress.js";
const ok = { ok: true };
const no = (why) => ({ ok: false, why });
const trim = (x) => Math.round(x * 100) / 100;
export class Expedition {
  constructor(d, mode, commit) {
    this.d = d;
    this.mode = mode;
    this.commit = commit;
    this.phase = mode === "solo" ? "dive" : "waiting";
    this.players = new Map();
    this.quest = null;
    this.carrier = null;
    this.beacon = null;
    this.event = { n: 0, text: "Meet the bellkeeper at the mooring." };
  }
  add(key, profile) {
    if (
      this.players.size >= (this.mode === "solo" ? 1 : 4) ||
      (this.mode === "crew" && this.phase !== "waiting")
    )
      throw Error("Crew closed");
    let i = 0;
    while (this.players.has(i)) i++;
    this.players.set(i, {
      key,
      profile,
      pos: [...this.d.dock],
      yaw: 0,
      air: 100,
      input: idle(),
      until: 0,
      seq: 0,
      lastPing: -Infinity,
      warp: 0,
    });
    return i;
  }
  get host() {
    return this.players.keys().next().value;
  }
  get beam() {
    return Math.max(
      1,
      ...[...this.players.values()].map((p) => p.profile.lens),
    );
  }
  get next() {
    return nextRequest(
      this.d,
      [...this.players.values()].map((p) => p.profile),
    );
  }
  say(text) {
    this.event = { n: this.event.n + 1, text };
  }
  leave(i) {
    if (this.carrier === i) {
      this.carrier = null;
      this.say("The carrier left. The keepsake is back at its marker.");
    } else this.say("A diver returned to shore.");
    this.players.delete(i);
    if (this.beacon?.by === i) this.beacon = null;
  }
  move(i, m, now) {
    const p = this.players.get(i);
    if (
      !p ||
      this.phase !== "dive" ||
      ![m.f, m.s, m.v, m.yaw].every(Number.isFinite) ||
      !Number.isSafeInteger(m.seq) ||
      m.seq <= p.seq
    )
      return;
    const unit = (n) => Math.min(1, Math.max(-1, n));
    p.input = {
      f: unit(m.f),
      s: unit(m.s),
      v: unit(m.v),
      yaw: m.yaw % (Math.PI * 2),
    };
    p.seq = m.seq;
    p.yaw = p.input.yaw;
    p.until = now + 310;
  }
  rescue(i, why) {
    const p = this.players.get(i);
    p.pos = [...this.d.dock];
    p.air = 100;
    p.input = idle();
    p.until = 0;
    p.warp++;
    if (this.carrier === i) this.carrier = null;
    this.say(why + " Banked journal entries are safe.");
  }
  tick(dt, now) {
    if (this.phase !== "dive") return;
    for (const [i, p] of this.players) {
      if (now <= p.until) p.pos = swim(this.d, p.pos, p.input, dt);
      const source = airSource(this.d, p.pos);
      p.air = Math.max(0, Math.min(100, p.air + dt * (source ? 17 : -1.18)));
      if (!p.air) this.rescue(i, "The harbor line brought a diver back.");
    }
  }
  act(i, type, now) {
    const p = this.players.get(i);
    if (!p) return no("No seat.");
    if (type === "launch") {
      if (this.phase !== "waiting" || i !== this.host || this.players.size < 2)
        return no("The host launches with at least two divers.");
      this.phase = "dive";
      this.say("Crew underway. Take a commission at the mooring.");
      return ok;
    }
    if (this.phase !== "dive") return no("Your crew is boarding.");
    const dock = atDock(this.d, p.pos);
    if (type === "ping") {
      if (now - p.lastPing < 2400) return no("Your beacon is recharging.");
      p.lastPing = now;
      this.beacon = { by: i, at: [...p.pos], until: now + 8000 };
      return ok;
    }
    if (type === "recall") {
      this.rescue(i, "Recalled to the mooring.");
      return ok;
    }
    if (type === "upgrade") {
      if (!dock) return no("Fit a lens at the mooring.");
      const update = upgrade(p.profile, this.d);
      if (!update) return no("Not enough pearls or no further lens.");
      this.commit([[p.key, update]]);
      p.profile = update;
      this.say(`Lens fitted: ${this.d.lenses[update.lens - 1].name}.`);
      return ok;
    }
    if (type !== "interact") return no("Unknown action.");
    if (!this.quest) {
      if (!dock) return no("Return to the mooring for a commission.");
      const q = this.next;
      if (!q) return no("Chapter complete. The harbor is yours to explore.");
      if (this.beam < q.lens)
        return no("Fit the next lens at the mooring first.");
      this.quest = q;
      this.say(`${q.from}: ${q.clue}`);
      return ok;
    }
    if (this.carrier === null) {
      if (
        this.beam < this.quest.lens ||
        dist(p.pos, this.quest.at) > REACH ||
        !lineOpen(this.d, p.pos, this.quest.at)
      )
        return no("Swim closer to the keepsake.");
      this.carrier = i;
      this.say(
        `${this.quest.item} recovered. Bring it back to the golden mooring.`,
      );
      return ok;
    }
    if (i !== this.carrier) return no("Escort the carrier to the mooring.");
    if (!dock) return no("Hand it over at the golden mooring.");
    const q = this.quest,
      changes = [...this.players.values()]
        .map((m) => [m, reward(m.profile, q)])
        .filter(([m, v]) => v !== m.profile);
    this.commit(changes.map(([m, v]) => [m.key, v]));
    for (const [m, v] of changes) m.profile = v;
    this.quest = null;
    this.carrier = null;
    this.say(q.thanks);
    return ok;
  }
  motion(now) {
    return {
      beacon: this.beacon?.until > now ? this.beacon : null,
      crew: [...this.players].map(([slot, m]) => ({
        slot,
        pos: m.pos.map(trim),
        yaw: trim(m.yaw),
        air: Math.round(m.air),
        seq: m.seq,
        warp: m.warp,
      })),
    };
  }
  view(i, now) {
    const p = this.players.get(i),
      next = this.next;
    return {
      phase: this.phase,
      mode: this.mode,
      district: this.d.id,
      you: i,
      host: this.host,
      beam: this.beam,
      profile: p.profile,
      next: next?.id || null,
      quest: this.quest?.id || null,
      carrier: this.carrier,
      chapterDone: this.d.requests.every((q) =>
        p.profile.completed.includes(q.id),
      ),
      event: this.event,
      now,
      ...this.motion(now),
    };
  }
}
