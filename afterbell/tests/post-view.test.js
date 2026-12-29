import { test } from "node:test";
import assert from "node:assert/strict";
import { newShift } from "../game/shift.js";
import { dispatch } from "../game/post.js";
import { postPose } from "../client/post.js";
import { drawSkyTiles } from "../client/paper.js";
test("crew sees the correct carrier and mailbox; shipped mail leaves no stale props", () => {
  const s = newShift({ line: "cloudpost" });
  s.you = 2;
  s.peers = [{ slot: 1, p: { x: 4, z: 3 } }];
  assert.equal(postPose(s), null);
  dispatch(s);
  assert.equal(postPose(s).state, "ready");
  s.post.slot = 1;
  let pose = postPose(s);
  assert.equal(pose.state, "partner");
  assert.equal(pose.at.x, 4);
  assert.equal(pose.box.x, s.post.box.x);
  s.post.slot = 2;
  assert.equal(postPose(s).state, "carried");
  s.post.sent = true;
  assert.equal(postPose(s), null);
  s.post.sent = false;
  s.phase = "boarding";
  assert.equal(postPose(s), null);
});
test("the air route has the shared stamp and folded plane inlay", () => {
  const fills = [];
  const g = new Proxy(
    {
      fill() {
        fills.push(this.fillStyle);
      },
    },
    { get: (o, k) => o[k] ?? (() => {}) },
  );
  drawSkyTiles(g, "airmail");
  assert.ok(fills.includes("#75a2b1"));
});

test("pooled WebGL props follow the letter, blink away after posting and clear the return point", async () => {
  const { Group } = await import("three"),
    { makePost } = await import("../client/dispatch.js");
  const state = newShift({ line: "cloudpost", role: "wren" }),
    g = new Group(),
    props = makePost(g);
  dispatch(state);
  props.draw(state, true);
  assert.ok(props.letter.visible && props.box.visible);
  assert.equal(props.letter.position.x, state.post.x);
  state.p.anchor = { x: 3, z: -3, until: 8 };
  state.post.slot = 0;
  props.draw(state, true);
  assert.ok(props.mark.visible);
  assert.equal(props.mark.position.x, 3);
  assert.ok(props.letter.scale.x < 1);
  state.post.sent = true;
  state.phase = "boarding";
  props.draw(state, true);
  assert.ok(!props.box.visible && !props.mark.visible && !props.letter.visible);
});
