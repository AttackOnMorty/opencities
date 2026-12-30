import assert from "node:assert/strict";
import test from "node:test";
import { besideRoads, buildMasts } from "../src/engine/masts.ts";

test("no lamp stands in the middle of another street", () => {
  // One street runs east, 10 m wide. Another crosses it, 12 m wide. Roads are in half meters.
  const roads = [[10, -400, 0, 400, 0], [12, 0, -400, 0, 400]], lamp = (x, z) => [x, 8, z, 10, 0, 1];
  assert.deepEqual(besideRoads([lamp(50, 5), lamp(2, 5), lamp(-6.2, 5)], roads).map((l) => l[0]), [50, -6.2]);
  assert.equal(besideRoads([lamp(50, 5)], []).length, 1);
});

test("posts stand near the view after dark, and never more than fit", () => {
  const lamps = Array.from({ length: 4000 }, (_, i) => [i * 2, 8, 0, 10, 0, 1]), masts = buildMasts(lamps, { value: 1 }, { value: 1000 }, true), { mesh } = masts;
  masts.follow(0, 0, false);
  assert.equal(mesh.visible, false);
  assert.equal(mesh.geometry.instanceCount, 0);
  masts.follow(0, 0, true);
  assert.equal(mesh.visible, true);
  assert.equal(mesh.geometry.instanceCount, 401 - 1);
  masts.follow(4000, 0, true);
  assert.equal(mesh.geometry.instanceCount, 500);
  assert.equal(mesh.geometry.attributes.aAt.getY(0), 0);
});
