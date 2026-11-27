import RAPIER from "@dimforge/rapier2d-compat";
import { W, H, R, TABLES } from "./table.js";
let ready;
export function boot() {
  return (ready ??= RAPIER.init());
}
const DT = 1 / 60,
  DRAG = 8,
  MAX_SPEED = 13;
const round = (x) => Math.round(x * 1000) / 1000;
// Resolve a single turn. The server sends compact samples once, not a stream of camera updates.
export function simulate(start, slot, vector, layout = 0) {
  const world = new RAPIER.World({ x: 0, y: 0 });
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
    for (const o of TABLES[layout].obstacles)
      fixed(
        o.r
          ? RAPIER.ColliderDesc.ball(o.r)
          : RAPIER.ColliderDesc.cuboid(o.hx, o.hy),
        o.x,
        o.y,
        o.angle || 0,
      );
    const bodies = start.map(([x, y]) => {
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y).setCcdEnabled(true),
      );
      world.createCollider(surface(RAPIER.ColliderDesc.ball(R)), body);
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
    let moving = true;
    for (let step = 1; step <= 180; step++) {
      world.step();
      moving = false;
      for (const b of bodies) {
        const v = b.linvel(),
          s = Math.hypot(v.x, v.y),
          next = Math.max(0, s - DRAG * DT);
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
      interval: 50,
      duration: (frames.length - 1) * 50,
      frames,
      end: positions(),
    };
  } finally {
    world.free();
  }
}
