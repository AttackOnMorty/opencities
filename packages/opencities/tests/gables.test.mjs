import assert from "node:assert/strict";
import test from "node:test";
import { area } from "../src/builder/geo.mjs";
import { roofParts } from "../src/builder/gables.mjs";

/** Spots half a meter apart inside boxes [x0, y0, x1, y1], with the height that `up` gives. */
const scan = (boxes, up) => boxes.flatMap(([x0, y0, x1, y1]) => { const spots = []; for (let x = x0 + 0.25; x < x1; x += 0.5) for (let y = y0 + 0.25; y < y1; y += 0.5) spots.push([x, y, up(x, y)]); return spots; });
const near = (a, b, by = 0.4) => assert.ok(Math.abs(a - b) <= by, `${a} is not near ${b}`);

test("a house with two slopes gets its gutter and ridge", () => {
  const [p, ...more] = roofParts([[0, 0], [12, 0], [12, 8], [0, 8]], scan([[0, 0, 12, 8]], (_, y) => 6 + 4 * (1 - Math.abs(y - 4) / 4)));
  assert.equal(more.length, 0); assert.equal(p.kind, 3); near(p.eaves, 6); near(p.rise, 4);
});

test("four slopes, one slope and a level roof are told apart", () => {
  const box = [[0, 0], [9, 0], [9, 9], [0, 9]], kind = (up) => roofParts(box, scan([[0, 0, 9, 9]], up))[0];
  assert.equal(kind((x, y) => 5 + 4 * (1 - Math.max(Math.abs(x - 4.5), Math.abs(y - 4.5)) / 4.5)).kind, 1);
  const lean = kind((x) => 5 + x / 3); assert.equal(lean.kind, 4); near(lean.turn, 270, 5); near(lean.rise, 3);
  const flat = kind(() => 7); assert.equal(flat.kind, 0); near(flat.eaves, 7);
});

test("an L-shaped house is cut into its two wings", () => {
  const ring = [[0, 0], [20, 0], [20, 7], [7, 7], [7, 18], [0, 18]], long = (_, y) => 6 + 4 * (1 - Math.abs(y - 3.5) / 3.5), wing = (x) => 6 + 4 * (1 - Math.abs(x - 3.5) / 3.5);
  const parts = roofParts(ring, scan([[0, 0, 20, 7]], long).concat(scan([[0, 7, 7, 18]], wing)));
  assert.ok(parts.length > 1); assert.ok(parts.every((p) => p.kind === 3 || p.kind === 0 || p.kind === 1 || p.kind === 4)); near(parts.reduce((s, p) => s + area(p.ring), 0), area(ring), 1);
});

test("the wall of a taller neighbor isn't taken for a steep roof", () => {
  const parts = roofParts([[0, 0], [6, 0], [6, 6], [0, 6]], scan([[0, 0, 6, 6]], (x) => (x > 5 ? 20 : 5)));
  assert.ok(parts.every((p) => p.rise < 10));
});

test("too few measured spots give no roof", () => assert.equal(roofParts([[0, 0], [9, 0], [9, 9]], [[1, 1, 5]]), null));
