import { Room, RULES } from "./room.js";
import { getShop, SHOP } from "./shop.js";
import { pick, walk } from "./space.js";

const tickMs = 100,
  turnStep = 0.18,
  aimMs = 2100;
const guessAfter = [9000, RULES.meowMs + 2000, 2 * RULES.meowMs + 4000];
const strides = [
  [0, 0.7],
  [0.7, 0],
  [-0.7, 0],
  [0, -0.7],
];

function aim(pos, p) {
  const x = p.x - pos.x,
    z = p.z - pos.z,
    y = p.base + p.h / 2 - SHOP.eye;
  const length = Math.hypot(x, y, z);
  return {
    dir: [x / length, y / length, z / length],
    yaw: Math.atan2(-x, -z),
    pitch: Math.atan2(y, Math.hypot(x, z)),
  };
}

function visible(shop, pos, p) {
  const { yaw, dir } = aim(pos, p);
  return Math.cos(yaw - pos.yaw) > 0.5 && pick(pos, dir, null, shop) === p.id;
}

// Breadth-first search in real walking strides to a clear view of a product.
function route(shop, start, p) {
  const queue = [{ pos: start }],
    seen = new Set();
  for (const node of queue) {
    const { pos } = node;
    const key = `${Math.round(pos.x * 10)},${Math.round(pos.z * 10)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (
      Math.hypot(p.x - pos.x, p.z - pos.z) < 2.2 &&
      pick(pos, aim(pos, p).dir, null, shop) === p.id
    ) {
      const path = [];
      for (let n = node; n.prev; n = n.prev) path.push(n.stride);
      return path;
    }
    for (const stride of strides) {
      const [side, front] = stride;
      const next = walk(pos, { side, front, yaw: 0 }, tickMs / 1000, shop);
      queue.push({ pos: next, stride, prev: node });
    }
  }
  return [];
}

// Only the hunter's public view enters this closure. A decoy is a real tell.
function miso(roll = (n) => Math.floor(Math.random() * n)) {
  const tried = new Set();
  let target,
    path,
    inspectUntil = 0,
    fireAt = 0;
  return ({ position, map, wobble, hint, darts }, age) => {
    const shop = getShop(map);
    if (fireAt && age >= fireAt) {
      tried.add(target.id);
      fireAt = 0;
      inspectUntil = 0;
      return { type: "tag", dir: aim(position, target).dir };
    }
    const tell = wobble && shop.byId(wobble);
    if (
      tell &&
      (!fireAt || target !== tell || path.length) &&
      visible(shop, position, tell)
    ) {
      target = tell;
      path = [];
      fireAt = age + aimMs;
    }
    if (!fireAt && age >= inspectUntil) {
      // One speculative dart, then save the others for fresh aisle clues.
      const guess = age >= guessAfter[RULES.darts - darts];
      const options = shop.props.filter((p) =>
        guess
          ? !tried.has(p.id) && (!hint || p.zone === hint.zone)
          : p.zone !== target?.zone,
      );
      target = options[roll(options.length) % options.length];
      path = route(shop, position, target);
      const arrival = age + path.length * tickMs;
      inspectUntil = arrival + 1400;
      if (guess) fireAt = arrival + aimMs;
    }
    // Look towards the stock while walking, even when sidestepping a crate.
    const { yaw: goal, pitch } = aim(position, target);
    const delta = goal - position.yaw;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const yaw = position.yaw + Math.max(-turnStep, Math.min(turnStep, turn));
    if (fireAt && Math.abs(turn) > turnStep)
      fireAt = Math.max(fireAt, age + aimMs);
    const zoom = !!fireAt && !path.length;
    const [x, forward] = path.pop() ?? [0, 0];
    return {
      type: "move",
      yaw,
      pitch,
      zoom,
      side: x * Math.cos(yaw) + forward * Math.sin(yaw),
      front: forward * Math.cos(yaw) - x * Math.sin(yaw),
    };
  };
}

export function soloHide(start, round = 1, roll, map = "mart") {
  const room = new Room("outfox", "Outfox Miso", roll, map);
  room.join("prop", start);
  room.join("miso", start);
  const think = miso(roll);
  const hider = (now) => ({ ...room.view("prop", now), players: 1, round });
  let receipt;
  let huntAt = start + RULES.hideMs,
    age = 0;
  let pausedAt = null,
    stoppedMs = 0;
  return (wall, action) => {
    if (receipt) return receipt;
    if (pausedAt !== null) {
      if (action?.type === "resume") {
        stoppedMs += wall - pausedAt;
        pausedAt = null;
      }
      action = null;
    } else if (action?.type === "pause") {
      pausedAt = wall;
      action = null;
    }
    const now = (pausedAt ?? wall) - stoppedMs;
    if (action?.type === "lock" && now < huntAt) {
      huntAt = now;
      room.act("prop", action, now);
      action = null;
    }
    // Resolve at most one shift, independent of render rate or tab suspension.
    for (; age <= RULES.huntMs && huntAt + age <= now; age += tickMs) {
      const at = huntAt + age;
      room.step(at);
      const view = room.view("miso", at);
      if (view.phase === "hunt") room.act("miso", think(view, age), at);
      if (room.view("miso", at).phase === "result") {
        receipt = hider(at);
        return receipt;
      }
    }
    if (action) room.act("prop", action, now);
    return hider(now);
  };
}
