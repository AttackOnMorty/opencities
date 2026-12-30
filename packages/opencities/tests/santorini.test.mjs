import assert from "node:assert/strict";
import { test } from "node:test";
import { caveHouses, terraces } from "../src/builder/cities/gr-santorini.mjs";
import { usualIn } from "../src/builder/records.mjs";

const KY = 111320, KX = KY * Math.cos((36.43 * Math.PI) / 180), LAT = 36.46, LON = 25.375, at = (x, y) => [LON + x / KX, LAT + y / KY], box = (w, d) => [at(0, 0), at(w, 0), at(w, d), at(0, d)];
const areaOf = (r) => Math.abs(r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + ((x - LON) * (b - LAT) - (a - LON) * (y - LAT)); }, 0) / 2) * KX * KY;
/** Ground that rises toward the north, `grade` meters for each meter. */
const slope = (grade) => (lat) => 100 + (lat - LAT) * KY * grade;

test("a large outline on a cliff becomes a flight of small houses that cover the same ground", () => {
  const out = terraces([{ ring: box(28, 18), m: "x" }], slope(0.6));
  assert.ok(out.length >= 10 && out.length <= 16, `${out.length} houses`);
  assert.ok(Math.abs(out.reduce((n, q) => n + areaOf(q.ring), 0) - 28 * 18) < 45);
  assert.ok(out.every((q) => areaOf(q.ring) > 16 && areaOf(q.ring) < 80));
});

test("an outline on flat ground or a small one stays whole", () => {
  for (const [ring, up] of [[box(28, 18), slope(0.05)], [box(8, 8), slope(0.6)]]) { const piece = { ring }; assert.deepEqual(terraces([piece], up), [piece]); }
});

test("small houses stand only on steep white ground, above the lowest height and off the paths", () => {
  const area = [LAT, LON, LAT + 80 / KY, LON + 80 / KX], run = (grade, white, above = 50, paths = []) => caveHouses({ box: area, above }, slope(grade), () => white, [], paths);
  assert.ok(run(0.6, 250).length > 30);
  assert.equal(run(0.6, 180).length, 0);
  assert.equal(run(0.1, 250).length, 0);
  assert.equal(run(0.6, 250, 500).length, 0);
  assert.deepEqual(run(0.6, 250), run(0.6, 250));
  const path = [at(0, 40), at(80, 40)], near = run(0.6, 250, 50, [path]);
  assert.ok(near.every((r) => { const y = r.reduce((n, q) => n + (q[1] - LAT) * KY, 0) / r.length; return Math.abs(y - 40) >= 4; }));
});

test("houses with an unknown height are lower here than elsewhere", () => {
  assert.deepEqual(usualIn([36.4335, 25.405]), [4.5, 6, 7.5]);
  assert.deepEqual(usualIn([41.88, -87.62]), [6.5, 9, 12]);
});
