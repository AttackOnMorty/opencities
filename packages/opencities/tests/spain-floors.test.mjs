import assert from "node:assert/strict";
import { test } from "node:test";
import { floorsAround, metersOf, surveyed } from "../src/builder/spain-floors.mjs";

const square = (side, x = -0.17, y = 38.98) => { const k = side / 111320, w = k / Math.cos((y * Math.PI) / 180); return [[x, y], [x + w, y], [x + w, y + k], [x, y + k], [x, y]]; };
const row = (extra = {}, side = 10) => ({ sources: [{ dataset: "Instituto Geográfico Nacional (España)" }], geometry: { type: "Polygon", coordinates: [square(side)] }, num_floors: 3, ...extra });

test("the survey's outlines keep their floors, and other sources are left alone", () => {
  assert.equal(Math.round(metersOf(square(10))), 100);
  const q = surveyed(row());
  assert.equal(q.floors, 3);
  assert.equal(q.ring.length, 4);
  assert.equal(surveyed(row({ sources: [{ dataset: "OpenStreetMap" }] })), null);
  assert.equal(surveyed(row({ is_underground: true })), null);
  for (const num_floors of [0, null, 90]) assert.equal("floors" in surveyed(row({ num_floors })), false);
});

test("a tall count of floors on a very wide outline isn't believed", () => {
  assert.equal(surveyed(row({ num_floors: 16 }, 40)).floors, 16);
  assert.equal(surveyed(row({ num_floors: 16 }, 80)).floors, undefined);
  assert.equal(surveyed(row({ num_floors: 4 }, 80)).floors, 4);
});

test("of several pieces the largest counts", () => {
  assert.equal(Math.round(metersOf(surveyed(row({ geometry: { type: "MultiPolygon", coordinates: [[square(5)], [square(20)]] } })).ring)), 400);
});

test("a guess follows the buildings nearby, and needs four of them", () => {
  const at = (n, floors, size = 100) => Array.from({ length: n }, (_, i) => ({ x: i * 5, y: 0, size, floors }));
  assert.equal(floorsAround(at(3, 5))(0, 0, 100), null);
  assert.equal(floorsAround(at(9, 5))(0, 0, 100), 5);
  assert.equal(floorsAround(at(9, 5))(5000, 0, 100), null);
  // A wide building looks more like the other wide one next to it than like the small houses.
  assert.equal(floorsAround([...at(9, 2, 50), ...at(9, 8, 2000)])(0, 0, 2000), 8);
});
