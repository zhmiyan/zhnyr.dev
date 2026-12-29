import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { hunterRig } from "../client/hunter.js";

const position = (root, name) =>
  root.getObjectByName(name).getWorldPosition(new T.Vector3());

test("Miso stands on the shop floor and faces the hunter's heading at eye height", () => {
  const { root, update } = hunterRig(T);
  root.visible = false; // The scene, not the rig, owns visibility.
  for (const yaw of [0, Math.PI / 2]) {
    update({ x: 2, z: -1, yaw }, 0, 0, 0, 0);
    assert.deepEqual(root.position.toArray(), [2, 0, -1]);
    assert.equal(root.visible, false);
    const bounds = new T.Box3().setFromObject(root, true);
    assert.ok(Math.abs(bounds.min.y) < 0.001 && bounds.max.y <= 2);
    const eyes = position(root, "eyes").sub(root.position);
    assert.ok(Math.abs(eyes.y - 1.6) < 0.05);
    assert.ok(-eyes.x * Math.sin(yaw) - eyes.z * Math.cos(yaw) > 0.2);
  }
});

test("the foam barrel follows camera aim and kicks back along its axis", () => {
  const { root, update } = hunterRig(T);
  const camera = new T.PerspectiveCamera();
  const pose = { x: 1, z: 3, yaw: 1.1 };
  for (const pitch of [-1.02, 0, 0.4, 1.02]) {
    camera.rotation.set(pitch, pose.yaw, 0, "YXZ");
    const aim = camera.getWorldDirection(new T.Vector3());
    update(pose, pitch, 1, 173, 0);
    const muzzle = position(root, "muzzle");
    const barrel = muzzle.clone().sub(position(root, "tagger"));
    assert.ok(
      barrel.length() > 0.3 && barrel.normalize().distanceTo(aim) < 1e-6,
    );
    update(pose, pitch, 1, 173, 1);
    assert.ok(muzzle.sub(position(root, "muzzle")).dot(aim) > 0.05);
  }
});

test("Miso alternates planted feet, then settles to a swishing idle", () => {
  const { root, update } = hunterRig(T);
  const pose = { x: 0, z: 0, yaw: 0 };
  const steps = [];
  for (let t = 0; t < 750; t += 50) {
    update(pose, Math.sin(t / 100), 1, t, 0);
    steps.push(position(root, "left shoe").z - position(root, "right shoe").z);
    const bounds = new T.Box3().setFromObject(root, true);
    assert.ok(Math.abs(bounds.min.y) < 0.001 && bounds.max.y <= 2);
  }
  assert.ok(Math.min(...steps) < -0.25 && Math.max(...steps) > 0.25);
  update(pose, 0, 0, 0, 0);
  const foot = position(root, "left shoe");
  const tail = root.getObjectByName("tail");
  const before = tail.getWorldQuaternion(new T.Quaternion());
  update(pose, 0, 0, 500, 0);
  assert.ok(position(root, "left shoe").equals(foot));
  assert.ok(before.angleTo(tail.getWorldQuaternion(new T.Quaternion())) > 0.1);
});
