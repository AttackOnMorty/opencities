import assert from "node:assert/strict";
import { test } from "node:test";
import surrey from "../src/builder/cities/ca-surrey.mjs";
import { blueLakesIn } from "../src/builder/records.mjs";

test("Surrey's own file covers its map", () => {
  const [s, w, n, e] = surrey.box;
  for (const [lat, lon] of [[49.1486, -122.9098], [49.2294, -122.7862]]) assert.ok(lat > s && lat < n && lon > w && lon < e);
  assert.equal(surrey.trees.every, true);
  assert.equal(blueLakesIn([(s + n) / 2, (w + e) / 2]), false);
});
