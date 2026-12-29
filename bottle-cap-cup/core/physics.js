import RAPIER from "@dimforge/rapier2d-compat";
import {
  W,
  H,
  R,
  STAR_R,
  TABLES,
  starsFor,
  DT,
  DRAG,
  MAX_SPEED,
} from "./table.js";
let ready;
export function boot() {
  return (ready ??= RAPIER.init());
}
const round = (x) => Math.round(x * 1000) / 1000;
// Resolve a single turn. The server sends compact samples once, not a stream of camera updates.
export function simulate(
  start,
  slot,
  vector,
  layout = 0,
  obstacles = TABLES[layout].obstacles,
) {
  const world = new RAPIER.World({ x: 0, y: 0 });
  const events = TABLES[layout].boss ? new RAPIER.EventQueue(true) : null;
  let target,
    bank = false,
    hit = null;
  world.timestep = DT;
  try {
    const surface = (c) => c.setRestitution(0.76).setFriction(0.18);
    const fixed = (shape, x, y, angle = 0) =>
      world.createCollider(
        surface(shape).setTranslation(x, y).setRotation(angle),
      );
    for (const [x, y, hx, hy] of [
      [-0.1, H / 2, 0.1, H / 2 + 0.2],
      [W + 0.1, H / 2, 0.1, H / 2 + 0.2],
      [W / 2, -0.1, W / 2 + 0.2, 0.1],
      [W / 2, H + 0.1, W / 2 + 0.2, 0.1],
    ])
      fixed(RAPIER.ColliderDesc.cuboid(hx, hy), x, y);
    for (const o of obstacles) {
      const collider = fixed(
        o.r
          ? RAPIER.ColliderDesc.ball(o.r)
          : RAPIER.ColliderDesc.cuboid(o.hx, o.hy),
        o.x,
        o.y,
        o.angle || 0,
      );
      if (o.kind === "boss") target = collider.handle;
      if (o.kind === "pop") {
        collider.setRestitution(1.08);
        collider.setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max);
      }
    }
    const bodies = start.map(([x, y]) => {
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y).setCcdEnabled(true),
      );
      const cap = world.createCollider(
        surface(RAPIER.ColliderDesc.ball(R)),
        body,
      );
      if (events) cap.setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
      return body;
    });
    bodies[slot].setLinvel(
      { x: vector.x * MAX_SPEED, y: vector.y * MAX_SPEED },
      true,
    );
    const positions = () =>
      bodies.map((b) => {
        const { x, y } = b.translation();
        return [round(x), round(y)];
      });
    const frames = [start.flat()];
    const pickups = [],
      stars = starsFor(layout, start.length > 1);
    let moving = true;
    for (let step = 1; step <= 180; step++) {
      if (events) {
        world.step(events);
        events.drainCollisionEvents((a, b, started) => {
          if (!started || hit) return;
          if (a === target || b === target)
            hit = { at: Math.round(step * DT * 1000), bank };
          else bank = true;
        });
      } else world.step();
      // Check every physics tick, not just every replay frame. A bumped cap
      // can collect a star too. Resolve same-tick ties in seat order.
      if (pickups.length < stars.length) {
        bodies.forEach((body, seat) => {
          const p = body.translation();
          stars.forEach(([x, y], star) => {
            if (
              Math.hypot(p.x - x, p.y - y) <= R + STAR_R &&
              !pickups.some((e) => e.star === star)
            )
              pickups.push({ star, seat, at: Math.round(step * DT * 1000) });
          });
        });
      }
      moving = false;
      for (const b of bodies) {
        const v = b.linvel(),
          s = Math.hypot(v.x, v.y),
          next = Math.min(MAX_SPEED, Math.max(0, s - DRAG * DT));
        if (s > 0)
          b.setLinvel({ x: (v.x * next) / s, y: (v.y * next) / s }, true);
        if (next > 0.02) moving = true;
      }
      if (step % 3 === 0) {
        frames.push(positions().flat());
        if (!moving) break;
      }
    }
    return {
      hit,
      pickups,
      interval: 50,
      duration: (frames.length - 1) * 50,
      frames,
      end: positions(),
    };
  } finally {
    events?.free();
    world.free();
  }
}
