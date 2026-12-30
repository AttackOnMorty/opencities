import assert from "node:assert/strict";
import { test } from "node:test";
import { factsText, spotsOf, withOther } from "../scripts/parts.mjs";

test("each map of a city on two maps knows the buildings of the other, and where they stand", () => {
  const scene = { buildings: [["w1", 10, 0, 0, 40, 0, 40, 40, 0, 40], ["w2", 10, 0, 0, 4, 0, 4, 4]], parts: [[9, 0, 0, 0, 0, 0, "", "", 1, "w3", -22264, 0, -22264, 0, -22264, 0]] };
  const facts = { w1: { name: "Mill" }, w3: { name: "Beach House" } }, spots = spotsOf(scene, [0, 0], facts);
  assert.deepEqual(spots, { w1: [0.00009, 0.00009], w3: [0, -0.1] });
  const city = withOther({ w1: { name: "Our Mill" } }, { ...facts, w9: { name: "Drawn nowhere" } }, spots);
  // A building on both maps keeps its own facts, and nothing leads to one that isn't drawn.
  assert.deepEqual(city, { w1: { name: "Our Mill" }, w3: { name: "Beach House", at: [0, -0.1] } });
  assert.deepEqual(JSON.parse(factsText(city)), city);
});
