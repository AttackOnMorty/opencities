import assert from "node:assert/strict";
import { test } from "node:test";
import mendoza, { afloat, leveled } from "../src/builder/cities/ar-mendoza.mjs";

const K = 111320, meters = (lat0, lon0) => (lat, lon) => [(lon - lon0) * K * Math.cos((lat0 * Math.PI) / 180), (lat - lat0) * K];

test("a false hill under a wide roof goes, and the slope of the land stays", () => {
  // The hypermarket: 181 by 319 m, on land that falls to the east.
  const [lat0, lon0] = [-32.929118, -68.855937], at = meters(lat0, lon0);
  const land = (lat, lon) => 830 - at(lat, lon)[0] * 0.03, hill = (lat, lon) => { const [x, y] = at(lat, lon); return land(lat, lon) + (Math.abs(x) < 90 && Math.abs(y) < 160 ? 10 : 0); };
  const now = leveled(hill);
  for (const [dx, dy] of [[0, 0], [-80, 0], [80, 0], [0, 150], [60, -140]]) { const p = [lat0 + dy / K, lon0 + dx / (K * Math.cos((lat0 * Math.PI) / 180))]; assert.ok(Math.abs(now(...p) - land(...p)) < 0.3, `${dx}, ${dy}`); }
  assert.equal(now(-32.89, -68.84), hill(-32.89, -68.84));
});

test("ground that is lower than the land around a roof is never raised", () => {
  const [lat0, lon0] = [-32.929118, -68.855937], dip = (lat, lon) => (Math.hypot(...meters(lat0, lon0)(lat, lon)) < 40 ? 820 : 830);
  assert.equal(leveled(dip)(lat0, lon0), 820);
  assert.equal(leveled(() => null)(lat0, lon0), null);
});

test("shapes that a satellite saw in a pool or a pond are no houses", () => {
  const house = (lat, lon) => ({ ring: [[0, 0], [1e-4, 0], [1e-4, 1e-4], [0, 1e-4]].map(([a, b]) => [lon + a, lat + b]) });
  for (const spot of [[-32.872032, -68.787212], [-32.799911, -68.759152], [-32.876183, -68.841578]]) assert.ok(afloat(house(...spot)));
  assert.ok(!afloat(house(-32.8895, -68.8446)));
});

test("the ground is drawn finer where a bridge sank into it", () => {
  for (const [lat, lon] of [[-32.98008, -68.88654], [-32.98008, -68.88641], [-32.9948, -68.90158], [-32.89509, -68.83295], [-32.94352, -68.8656]])
    assert.ok(mendoza.finer.spots.some(([a, b, r]) => Math.hypot(...meters(a, b)(lat, lon)) < r), `${lat}, ${lon}`);
});
