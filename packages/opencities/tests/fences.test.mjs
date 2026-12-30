import assert from "node:assert/strict";
import test from "node:test";
import { checkFences, cut, fencesFrom } from "../src/builder/fences.mjs";
import { DESKTOP, fencesOf, fencing, readFences, sheetOf, siteFences } from "../src/engine/explore/fences.ts";
import { thingsOf } from "../src/engine/explore/things.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { FENCE_HEIGHT } from "../src/engine/fence.mjs";
import { kindHere, kindOf, KINDS, LOCAL, LOOKS, paintOf, PLAIN, usualOf } from "../src/engine/fence-kinds.mjs";
import { pack, unpack } from "../src/engine/garden-kinds.mjs";

const place = { center: [48.86, 2.33], reach: 1000 }, KX = 111320 * Math.cos((48.86 * Math.PI) / 180);
const at = ([east, north]) => ({ lat: 48.86 + north / 111320, lon: 2.33 + east / KX });
const way = (id, tags, points) => ({ type: "way", id, tags, geometry: points.map(at), nodes: points.map((_, i) => id * 100 + i) });
const spot = ([lat, lon]) => [(lon - 2.33) * KX, -(lat - 48.86) * 111320];
const long = (l) => { const p = unpack(l).map(spot); return p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0); };
const near = (a, b, by, say) => assert.ok(Math.abs(a - b) <= by, `${say ?? ""} ${a} is not ${b}`);
const built = (elements, { room = () => 9, x = 0, z = 0, limits = DESKTOP, id = "fr/paris", region, sites = [] } = {}) => {
  const sheet = sheetOf(limits), file = { fences: fencesFrom(elements, place) };
  for (const _ of fencing(fencesOf(file, spot, id, region), sites, x, z, sheet, limits, () => 0, room));
  return sheet;
};

test("the map's own words choose the kind", () => {
  const is = (barrier, tags = {}) => kindOf({ barrier, ...tags });
  assert.equal(is("fence", { fence_type: "chain_link" }), "chain");
  assert.equal(is("fence", { fence_type: "wood" }), "boards");
  assert.equal(is("fence", { fence_type: "split_rail" }), "rail");
  assert.equal(is("fence", { fence_type: "railing" }), "bars");
  assert.equal(is("fence", { fence_type: "metal_bars" }), "bars");
  assert.equal(is("fence", { fence_type: "barbed_wire" }), "wire");
  assert.equal(is("fence", { fence_type: "picket" }), "pickets");
  assert.equal(is("fence", { fence_type: "glass" }), null);
  assert.equal(is("fence"), "fence");
  assert.equal(is("wall", { wall: "dry_stone" }), "dry");
  assert.equal(is("wall", { material: "lava_rock" }), "lava");
  assert.equal(is("wall", { wall: "brick" }), "brick");
  assert.equal(is("wall", { wall: "gabion" }), "gabion");
  assert.equal(is("wall"), "wall");
  assert.equal(is("retaining_wall"), "retaining");
  assert.equal(is("retaining_wall", { material: "concrete" }), "concrete");
  assert.equal(is("city_wall"), "stone");
  assert.equal(is("jersey_barrier"), "barrier");
  for (const other of ["hedge", "gate", "kerb", "bollard", undefined]) assert.equal(is(other), null, String(other));
});
test("a wall without a material is what is usual where it stands", () => {
  assert.equal(kindHere("wall", "us/honolulu", "Hawaii"), "lava");
  assert.equal(kindHere("wall", "us/some-new-town", "Hawaii"), "lava");
  assert.notEqual(kindHere("wall", "us/boston", "Massachusetts"), "lava");
  assert.equal(kindHere("brick", "us/honolulu", "Hawaii"), "brick");
  for (const here of ["xx/nowhere", ""]) for (const k of PLAIN) assert.ok(KINDS[kindHere(k, here)], k);
});
test("every kind can be drawn", () => {
  for (const [name, k] of Object.entries(KINDS)) { assert.ok(k.look in LOOKS, name); assert.ok(k.high > 0 && k.wide > 0 && k.colors.length, name); for (const c of [...k.colors, k.post, k.cap, k.joint]) if (c) assert.match(c, /^#[0-9a-f]{6}$/); }
  for (const l of Object.values(LOCAL)) for (const k of Object.values(l)) assert.ok(KINDS[k], k);
});
test("colors are read as the map writes them", () => {
  assert.equal(paintOf({ colour: "White" }), "#e8e9e7");
  assert.equal(paintOf({ colour: "#AbC" }), "#aabbcc");
  assert.equal(paintOf({ colour: "constructor" }), undefined);
  assert.equal(paintOf({}), undefined);
});
test("the fence of a building site is a hoarding from the same list", () => assert.equal(FENCE_HEIGHT, KINDS.hoarding.high));
test("openings are cut out of a line", () => {
  const l = [[0, 0], [10, 0], [10, 10]];
  assert.deepEqual(cut(l, []), [l]);
  assert.deepEqual(cut(l, [[5, 1]]), [[[0, 0], [4, 0]], [[6, 0], [10, 0], [10, 10]]]);
  assert.deepEqual(cut(l, [[0, 1], [20, 1]]), [[[1, 0], [10, 0], [10, 9]]]);
  assert.deepEqual(cut(l, [[5, 2], [6, 2]]), [[[0, 0], [3, 0]], [[8, 0], [10, 0], [10, 10]]]);
  assert.deepEqual(cut(l, [[10, 30]]), []);
});
test("a fence has a gap at its gates, and where a street or a path goes through", () => {
  const fence = way(1, { barrier: "fence" }, [[0, 0], [20, 0], [40, 0]]), lines = (more, about) => fencesFrom([structuredClone(fence), ...more], place, about)[0].slice(5).map(long);
  assert.equal(lines([]).length, 1);
  const gate = lines([{ type: "node", id: 101, tags: { barrier: "gate" } }]);
  assert.equal(gate.length, 2); near(gate[0], 19.2, 0.3);
  near(lines([{ type: "node", id: 101, tags: { barrier: "gate", width: "6" } }])[0], 17, 0.3);
  near(lines([{ type: "way", id: 9, tags: { highway: "service" }, nodes: [101, 7] }])[0], 17.8, 0.3);
  // A path without a corner of its own on the fence, in half meters.
  const walk = lines([], { walks: [[2, 20, -20, 20, 20]] });
  assert.equal(walk.length, 2); near(walk[0], 8.7, 0.3);
  assert.equal(lines([], { walks: [[2, 0, -2, 80, 2]] }).length, 1, "a path along the fence is no gate");
});
test("a gate where a closed line begins opens both ends", () => {
  const [f] = fencesFrom([way(1, { barrier: "wall" }, [[0, 0], [30, 0], [30, 30], [0, 30], [0, 0]]), { type: "node", id: 100, tags: { barrier: "gate", width: "4" } }], place);
  assert.equal(f.length, 6); near(long(f[5]), 116, 0.5);
});
test("what isn't on the ground is left out", () => {
  const l = [[0, 0], [20, 0]];
  for (const t of [{ bridge: "yes" }, { layer: "1" }, { location: "roof" }, { indoor: "yes" }, { tunnel: "yes" }, { level: "2" }]) assert.equal(fencesFrom([way(1, { barrier: "fence", ...t }, l)], place).length, 0, JSON.stringify(t));
  assert.equal(fencesFrom([way(1, { barrier: "fence" }, [[5000, 0], [5020, 0]])], place).length, 0);
  assert.equal(fencesFrom([way(1, { barrier: "fence" }, l)], place, { skip: new Set(["w1"]) }).length, 0);
});
test("sizes on the map win, and a narrow outline is the wall itself", () => {
  const [a] = fencesFrom([way(1, { barrier: "wall", height: "2.5", width: "0.6", colour: "white" }, [[0, 0], [20, 0]])], place);
  assert.deepEqual(a.slice(1, 5), ["wall", 2.5, 0.6, "#e8e9e7"]);
  assert.equal(fencesFrom([way(1, { barrier: "city_wall" }, [[0, 0], [70, 0], [70, 2], [0, 2], [0, 0]])], place)[0][3], -1);
  assert.equal(fencesFrom([way(1, { barrier: "wall" }, [[0, 0], [30, 0], [30, 30], [0, 30], [0, 0]])], place)[0][3], 0);
});
test("the check finds a file that something else wrote", () => {
  const file = { source: "OpenStreetMap contributors", license: "ODbL", read: "2026-12-30" }, good = fencesFrom([way(1, { barrier: "wall" }, [[0, 0], [20, 0]])], place);
  assert.deepEqual(checkFences({ ...file, fences: good }, place, unpack), []);
  assert.equal(checkFences({ ...file, fences: [["w1", "paper", 0, 0, 0, good[0][5]], ["w1", "wall", 0, 0, 0], ["w3", "wall", 90, 0, 0, good[0][5]], ["w4", "wall", 0, 0, 0, [1, 2, 3, 4]]] }, place, unpack).length, 5);
  assert.equal(checkFences({ fences: [] }, place, unpack).length, 1);
  for (const odd of [{ note: "hello" }, { source: "OpenStreetMap contributors and me" }, { license: "mine" }, { usual: { wall: "hello" } }, { usual: { note: "stone" } }, { read: "2026-12-30 hello" }]) assert.equal(checkFences({ ...file, fences: good, ...odd }, place, unpack).length, 1, JSON.stringify(odd));
});
test("a wall is solid, a chain-link fence is seen through, and both stop people", () => {
  const wall = built([way(1, { barrier: "wall" }, [[-20, 0], [20, 0]])]), chain = built([way(1, { barrier: "fence", fence_type: "chain_link" }, [[-20, 0], [20, 0]])]);
  assert.ok(wall.solid.n && !wall.sheer.n && wall.casts); assert.ok(chain.sheer.n && !chain.casts);
  for (const s of [wall, chain]) near(s.stops.reduce((sum, p) => sum + Math.hypot(p.to.x - p.x, p.to.z - p.z), 0), 40, 0.5);
  const things = thingsOf(() => 0, roadsOf([]));
  things.fence(chain.stops);
  for (let x = -19; x <= 19; x += 0.7) { const p = { x, y: 0, z: 0.1 }; assert.ok(things.push(p, 0.35, 1.8), `stops at ${x}`); assert.ok(Math.abs(p.z) >= 0.35); }
  assert.equal(things.push({ x: 0, y: 3, z: 0 }, 0.35, 1.8), false, "people can jump over it");
  things.fence([]); assert.equal(things.push({ x: 0, y: 0, z: 0 }, 0.35, 1.8), false);
});
test("a wall ends at a street and goes on behind it", () => {
  const room = (x) => Math.abs(x) - 4, s = built([way(1, { barrier: "wall" }, [[-30, 0], [30, 0]])], { room });
  assert.ok(s.stops.length); for (const p of s.stops) assert.ok(Math.min(Math.abs(p.x), Math.abs(p.to.x)) >= 4 && p.x * p.to.x > 0);
  near(s.stops.reduce((sum, p) => sum + Math.hypot(p.to.x - p.x, p.to.z - p.z), 0), 52, 1.8);
});
test("a full sheet draws and stops only what fits", () => {
  const limits = { ...DESKTOP, solid: 600 }, s = built([way(1, { barrier: "wall" }, [[-200, 0], [200, 0]]), way(2, { barrier: "wall" }, [[-200, 9], [200, 9]])], { limits });
  assert.ok(s.solid.n <= 600 && s.casts <= 600);
});
test("a building site's plain panels get sheets around them that stop nobody twice", () => {
  const ring = [[0, 0.25], [10, 0.25], [10, -0.25], [0, -0.25]].map(([x, y]) => ({ x, y })), world = { near: () => [{ site: true, ring }, { ring }] };
  const sites = siteFences(world, 0, 0, 45), s = built([], { sites, room: () => 0 });
  assert.equal(sites.length, 1); assert.ok(s.solid.n > 0); assert.equal(s.stops.length, 0);
});

test("fences are found by where they are, also when a long one passes by", async () => {
  const file = { fences: Array.from({ length: 900 }, (_, i) => [`w${i + 1}`, "brick", 0, 0, 0, pack([[40 + i * 0.0002, -70], [40 + i * 0.0002, -70.0001]])]).concat([["w5000", "chain", 0, 0, 0, pack([[39.9, -70.0005], [40.3, -70.0005]])]]) };
  const spot = ([lat, lon]) => [(lon + 70) * 85000, -(lat - 40) * 111320], yard = await readFences(file, spot, "us/x", undefined, () => false), all = fencesOf(file, spot);
  for (const [x, z, reach] of [[0, 0, 240], [0, -9000, 120], [500, -4000, 100]]) {
    const near = all.filter((f) => Math.hypot(Math.max(f.box[0] - x, 0, x - f.box[2]), Math.max(f.box[1] - z, 0, z - f.box[3])) < reach).map((f) => f.seed);
    assert.deepEqual(yard.near(x, z, reach).map((f) => f.seed).sort((a, b) => a - b), near);
  }
});

test("what most walls of a place are made of is used for the rest, but noise barriers don't count", () => {
  const many = (n, tags) => Array.from({ length: n }, () => ({ barrier: "wall", ...tags }));
  assert.deepEqual(usualOf([...many(30, { wall: "brick" }), ...many(200, { wall: "noise_barrier" }), ...many(500, {})]), { wall: "brick" });
  assert.deepEqual(usualOf(many(29, { wall: "brick" })), {});
  assert.deepEqual(usualOf([...many(20, { wall: "brick" }), ...many(20, { material: "stone" })]), {});
  assert.equal(kindHere("wall", "gb/new", "England", { wall: "stone" }), "stone");
  assert.equal(kindHere("fence", "gb/new", "England", { wall: "stone" }), "boards");
});

test("a fence with no house near it is a field's, which people see through", () => {
  const line = way(1, { barrier: "fence" }, [[0, 0], [100, 0]]), house = (x) => [0, 0, x * 2, 20, (x + 10) * 2, 20, (x + 10) * 2, 40, x * 2, 40];
  assert.equal(fencesFrom([line], place, { buildings: [house(500)] })[0][1], "field");
  assert.equal(fencesFrom([line], place, { buildings: [house(20)] })[0][1], "fence");
  assert.equal(fencesFrom([line], place)[0][1], "fence");
  assert.equal(kindHere("field", "gb/bath", "England"), "wire");
  assert.equal(kindHere("field", "us/boston", "Massachusetts"), kindHere("fence", "us/boston", "Massachusetts"));
});
