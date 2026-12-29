import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { SHOPS } from "../core/shop.js";
import { existsSync } from "node:fs";
test("prop camera frames their hunter from every pad, even at arm’s length and by a wall", async () => {
  assert.ok(existsSync("client/camera.js"), "live shelf camera");
  const { lookout } = await import("../client/camera.js");
  for (const shop of SHOPS)
    for (const p of shop.props)
      for (const aspect of [0.55, 1, 2.8]) {
        const camera = new PerspectiveCamera(60, aspect, 0.06, 35);
        for (let x = -4.5; x < 4.6; x += 0.8)
          for (let z = -4.5; z < 4.9; z += 0.8) {
            if (
              shop.solids.some(
                (s) =>
                  Math.abs(s.x - x) < s.w / 2 + 0.22 &&
                  Math.abs(s.z - z) < s.d / 2 + 0.22,
              )
            )
              continue;
            const eye = lookout(p, { x, z });
            assert.ok(Math.max(Math.abs(eye.x), Math.abs(eye.z)) < 4.62);
            camera.position.set(eye.x, eye.y, eye.z);
            camera.rotation.set(eye.pitch, eye.yaw, 0, "YXZ");
            camera.fov = eye.fov;
            camera.updateProjectionMatrix();
            camera.updateMatrixWorld();
            const face = new Vector3(x, 1.6, z).project(camera);
            assert.ok(
              Math.abs(face.x) < 0.01 &&
                face.y > -0.45 &&
                face.y < 0.72 &&
                face.z < 1,
              `${shop.id} ${p.id} hunter ${x},${z} not in frame: ${face.toArray()}`,
            );
            const top = new Vector3(p.x, p.base + p.h, p.z).project(camera);
            assert.ok(top.y < -0.1 && top.y > -0.99, `prop ${top.y}`);
          }
      }
});
