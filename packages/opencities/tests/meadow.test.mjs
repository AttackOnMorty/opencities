import assert from "node:assert/strict";
import * as THREE from "three";
import test from "node:test";
import { paintTall, tallFrom } from "../src/builder/gardens.mjs";
import { checkGardens, checkTallGrass } from "../src/check.mjs";
import { plantsOf } from "../src/engine/explore/garden.ts";
import { flatGeometry } from "../src/engine/build.ts";
import { pairs } from "../src/engine/facades.ts";
import { choosing, DESKTOP, fromEdge, meadowOf, meadowsOf, PHONE, roomFor, share, sidesOf, within } from "../src/engine/explore/meadow.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";

const place = { center: [48.86, 2.33], reach: 1000 }, KX = 111320 * Math.cos((48.86 * Math.PI) / 180);
const at = ([east, north]) => ({ lat: 48.86 + north / 111320, lon: 2.33 + east / KX }), spot = ([lat, lon]) => [(lon - 2.33) * KX, -(lat - 48.86) * 111320];
const square = (x, z, n) => [[x - n, z - n], [x + n, z - n], [x + n, z + n], [x - n, z + n], [x - n, z - n]].map(at);
const relation = { type: "relation", id: 7, members: [{ type: "way", role: "outer", geometry: square(0, 0, 60) }, { type: "way", role: "inner", geometry: square(20, 20, 10) }, { type: "way", role: "outer", geometry: square(150, 0, 20) }] };
const listed = { id: "r7", kind: "meadow", high: 0.6, source: "https://example.org/hay", checked: "2026-12-30" };
const file = { plants: tallFrom([relation], [listed], place) }, open = () => 9;
const chosen = (meadows, { x = 0, z = 0, size = DESKTOP, ground = () => 0, room = open, known = new Map(), most = roomFor(size) } = {}) => {
  const out = { root: new Float32Array(most * 4), look: new Uint8Array(most * 4), slope: new Int8Array(most * 4), count: 0 };
  for (const _ of choosing(meadows, x, z, size, out, known, ground, room));
  return { ...out, spots: Array.from({ length: out.count }, (_, i) => [...out.root.subarray(i * 4, i * 4 + 4)]) };
};

test("a meadow keeps its holes and its separate parts", () => {
  const [m] = meadowsOf(file, spot);
  assert.equal(m.high, 0.6);
  for (const [x, north, is] of [[0, 0, true], [20, 20, false], [-20, 20, true], [150, 0, true], [100, 0, false], [70, 0, false], [55, 55, true]]) assert.equal(within(m, x, -north), is, `${x} ${north}`);
  assert.ok(Math.abs(fromEdge(m, 59, 0) - 1) < 0.1);
  assert.equal(fromEdge(m, 0, 0), 3);
});
test("hedges and beds leave the tall grass to its own drawing", () => assert.equal(plantsOf(file, spot).length, 0));
test("an outline that the map no longer has stops the command", () => assert.throws(() => tallFrom([], [listed], place), /r7/));
test("tufts stand on the ground, inside the outline and out of the way of streets", () => {
  const meadows = meadowsOf(file, spot), { spots } = chosen(meadows, { x: 40, z: -20, ground: (x) => x / 10, room: (x) => Math.abs(x - 40) - 1 });
  assert.ok(spots.length > 3000);
  for (const [x, y, z, tall] of spots) {
    assert.ok(within(meadows[0], x, z) && Math.abs(x - 40) >= 1.2 - 1e-4);
    assert.ok(Math.abs(y - x / 10) < 1e-3 && tall > 0.15 && tall < 0.75);
  }
});
test("the number of tufts stays within its limit, and phones draw far fewer", () => {
  const everywhere = [{ prairie: false, high: 0.6, box: [-999, -999, 999, 999], sides: sidesOf([[-999, -999], [999, -999], [999, 999], [-999, 999]]) }];
  for (const [size, limit] of [[DESKTOP, 17_000], [PHONE, 4_500]]) for (const x of [0, 7.3]) { const { count } = chosen(everywhere, { size, x }); assert.ok(count < roomFor(size) && roomFor(size) < limit, `${count} of ${roomFor(size)}`); }
});
test("a step forward moves no tuft, and shows none before the next choice", () => {
  const meadows = meadowsOf(file, spot), known = new Map(), a = chosen(meadows, { known }), asked = [], b = chosen(meadows, { x: 2, known, room: (x) => { asked.push(x); return 9; } });
  const key = ([x, , z]) => `${x},${z}`, before = new Set(a.spots.map(key)), shared = b.spots.filter((s) => before.has(key(s)));
  assert.ok(shared.length > a.count * 0.9);
  // Only what came into reach is looked at.
  assert.ok(asked.length < a.count * 0.2);
  // Seen from up to 3 m away from the middle, no tuft that should show is missing.
  const wide = chosen(meadows, { x: 2.5 }), seen = (s) => share(Math.hypot(s[0] - 2.5, s[2]), DESKTOP);
  wide.spots.forEach((s, i) => { if (seen(s) > wide.look[i * 4 + 2] / 255 + 0.01) assert.ok(before.has(key(s)), key(s)); });
});
test("the grass is made near a meadow and put away again", () => {
  const scene = new THREE.Scene(), world = { ground: () => 0, near: () => [], decksBy: () => [], push: () => false }, meadow = meadowOf(scene, roadsOf([]), world, { defines: {}, uniforms: {} }, file, spot, true);
  meadow.follow(new THREE.Vector3(500, 0, 0), 0.016);
  assert.equal(scene.children.length, 0);
  for (let i = 0; i < 3000 && !scene.children.some((m) => m.visible); i++) meadow.follow(new THREE.Vector3(0, 0, 0), 0.016);
  assert.equal(scene.children.filter((m) => m.visible).length, 1);
  meadow.follow(new THREE.Vector3(500, 0, 0), 0.016);
  assert.equal(scene.children.filter((m) => m.visible).length, 0);
  meadow.dispose();
  assert.equal(scene.children.length, 0);
});
test("the ground under tall grass has its color, once, and farmland stays", () => {
  const farm = [1, 0, 0, 10, 0, 10, 10], old = [3, 0, 0, 1, 0, 1, 1], painted = paintTall({ green: [], fields: [farm, old] }, file.plants, place.center);
  assert.deepEqual(painted.fields[0], farm);
  assert.equal(painted.fields.length, 3);
  // Its hole and its separate part too: 120 m square without 20 m square, and 40 m square, in half meters.
  const g = flatGeometry(painted.fields.slice(1).map((r) => pairs(r.slice(1)))), at = g.getAttribute("position"), index = g.index?.array ?? Array.from({ length: at.count }, (_, i) => i);
  let area = 0;
  for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [0, 1, 2].map((n) => [at.getX(index[i + n]), at.getZ(index[i + n])]); area += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; }
  assert.ok(Math.abs(area - (120 * 120 - 20 * 20 + 40 * 40)) < 200, area);
  assert.deepEqual(paintTall({ green: [] }, [], place.center), { green: [] });
});
test("the check compares the list with what was planted", () => {
  assert.deepEqual(checkGardens({ source: "OpenStreetMap contributors", read: "2026-12-30", ...file }, place), []);
  assert.deepEqual(checkTallGrass([listed], file.plants), []);
  assert.equal(checkTallGrass([{ ...listed, high: 0.8 }], file.plants).length, 1);
  assert.equal(checkTallGrass([{ ...listed, id: "r8" }], file.plants).length, 2);
  assert.equal(checkTallGrass([{ id: "n1", kind: "lawn", high: 9 }], []).length, 6);
  assert.equal(checkTallGrass({}).length, 1);
});
