import assert from "node:assert/strict";
import { test } from "node:test";
import { addMeasured, ashore, missingFrom, readSheet, sheetsFor, topsFrom, wholeSheet } from "../src/builder/spain.mjs";

/** A sheet of whole meters in strips of two rows, as the mapping agency sends it. Its northwest corner is at 234000, 4142000. */
function sheet(rows, cell = 2.5) {
  const w = rows[0].length, h = rows.length, strips = Math.ceil(h / 2), tags = [[256, 3, 1, w], [257, 3, 1, h], [258, 3, 1, 16], [259, 3, 1, 1], [273, 4, strips, 200], [278, 3, 1, 2], [279, 4, strips, 260], [339, 3, 1, 2], [33550, 12, 3, 320], [33922, 12, 6, 344]];
  const b = Buffer.alloc(400 + w * h * 2);
  b.write("II", 0, "latin1"); b.writeUInt16LE(42, 2); b.writeUInt32LE(8, 4); b.writeUInt16LE(tags.length, 8);
  tags.forEach(([tag, kind, count, v], i) => { const at = 10 + i * 12; b.writeUInt16LE(tag, at); b.writeUInt16LE(kind, at + 2); b.writeUInt32LE(count, at + 4); if (kind === 3) b.writeUInt16LE(v, at + 8); else b.writeUInt32LE(count === 1 ? 400 : v, at + 8); });
  for (let s = 0; s < strips; s++) { b.writeUInt32LE(400 + s * w * 4, 200 + s * 4); b.writeUInt32LE(w * 4, 260 + s * 4); }
  [cell, cell, 0].forEach((v, i) => b.writeDoubleLE(v, 320 + i * 8));
  [0, 0, 0, 234000, 4142000, 0].forEach((v, i) => b.writeDoubleLE(v, 344 + i * 8));
  rows.flat().forEach((v, i) => b.writeInt16LE(v, 400 + i * 2));
  return b;
}
const field = (w, h, paint) => Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => paint(c, r)));
/** A building of the map over cells c0 to c1 and r0 to r1 of a sheet, without the last ones. */
const house = (tops, [c0, r0, c1, r1], tags = {}) => { const ring = [[c0, r0], [c1, r0], [c1, r1], [c0, r1], [c0, r0]].map(([c, r]) => tops.spot(234000 + c * 2.5, 4142000 - r * 2.5)); return { type: "way", id: 1, tags: { building: "yes", ...tags }, geometry: ring.map(([lon, lat]) => ({ lon, lat })) }; };

test("a sheet of building heights, with its place on the ground", () => {
  const s = readSheet(sheet([[0, 5, 6], [7, 8, 9], [1, 2, 3]]));
  assert.deepEqual([s.width, s.height, s.cell, s.west, s.north], [3, 3, 2.5, 234000, 4142000]);
  assert.deepEqual([...s.up], [0, 5, 6, 7, 8, 9, 1, 2, 3]);
  assert.throws(() => readSheet(Buffer.from("<html>an error page</html>")), /another form/);
});

test("the sheets that cover a box, 2 km wide, on the one grid of the whole country", () => {
  assert.deepEqual(sheetsFor([37.38, -5.993, 37.381, -5.992]), [[234000, 4140000]]);
  // Girona and Vigo lie in zones 31 and 29, but the service counts their meters in zone 30 too.
  assert.deepEqual(sheetsFor([41.985, 2.82, 41.986, 2.821]), [[982000, 4664000]]);
  assert.deepEqual(sheetsFor([42.235, -8.715, 42.236, -8.714]), [[28000, 4690000]]);
});

test("a sheet that was cut off on its way isn't whole, wherever it was cut", () => {
  const b = sheet(field(8, 8, () => 5));
  assert.equal(wholeSheet(b), true);
  for (const size of [0, 2, 9, 60, 330, 402, b.length >> 1, b.length - 1]) assert.equal(wholeSheet(b.subarray(0, size)), false, `${size} of ${b.length} bytes`);
});

test("a building without a height gets the one measured inside its outline", () => {
  const tops = topsFrom([readSheet(sheet(field(40, 40, (c, r) => (c >= 10 && c < 20 && r >= 10 && r < 20 ? 12 : 0))))]), b = house(tops, [10, 10, 20, 20]);
  assert.equal(addMeasured([b], tops), 1);
  assert.equal(b.tags.height, "12");
});

test("a measured height is better than counted floors, but not where the building is newer than the flight", () => {
  const tops = topsFrom([readSheet(sheet(field(40, 40, () => 14)))]);
  const old = house(tops, [10, 10, 20, 20], { "building:levels": "4" }), tower = house(tops, [10, 10, 20, 20], { "building:levels": "20" }), dated = house(tops, [10, 10, 20, 20], { start_date: "2019" }), said = house(tops, [10, 10, 20, 20], { height: "13.2" });
  assert.equal(addMeasured([old, tower, dated, said], tops), 1);
  assert.deepEqual([old, tower, dated, said].map((b) => b.tags.height), ["14", undefined, undefined, "13.2"]);
});

test("a building that the survey saw as empty ground stays without a height", () => {
  const tops = topsFrom([readSheet(sheet(field(40, 40, () => 0)))]), b = house(tops, [10, 10, 20, 20]);
  assert.equal(addMeasured([b], tops), 0);
  assert.equal(b.tags.height, undefined);
});

test("a building that the map lacks gets an outline and a height, and one that it has doesn't", () => {
  const tops = topsFrom([readSheet(sheet(field(60, 40, (c, r) => (r >= 10 && r < 20 && c >= 5 && c < 15 ? 9 : r >= 10 && r < 22 && c >= 30 && c < 50 ? 7 : 0))))]);
  const found = missingFrom(tops, [house(tops, [5, 10, 15, 20])]);
  assert.equal(found.length, 1);
  const [{ ring, m, main }] = found, xy = ring.map((p) => tops.flat(p));
  assert.equal(m, 7);
  assert.equal(main, true);
  assert.ok(ring.length >= 4 && ring.length <= 6, `${ring.length} corners`);
  const span = [0, 1].map((k) => Math.max(...xy.map((p) => p[k])) - Math.min(...xy.map((p) => p[k])));
  assert.ok(Math.abs(span[0] - 50) < 1 && Math.abs(span[1] - 30) < 1, `${span}`);
});

test("the edge of a building that the map draws a little smaller is no building of its own", () => {
  const tops = topsFrom([readSheet(sheet(field(60, 40, (c, r) => (r >= 8 && r < 30 && c >= 8 && c < 40 ? 9 : 0))))]);
  assert.deepEqual(missingFrom(tops, [house(tops, [10, 10, 38, 28])]), []);
});

test("sheds under 60 square meters and tents of a fair are left out", () => {
  const tops = topsFrom([readSheet(sheet(field(60, 40, (c, r) => (r >= 10 && r < 13 && c >= 5 && c < 8 ? 4 : r >= 10 && r < 20 && c >= 30 && c < 40 ? 4 : 0))))]);
  assert.deepEqual(missingFrom(tops, [house(tops, [30, 10, 40, 20], { building: "tent", temporary: "yes" })]), []);
});

test("Seville leaves out the tents of its April Fair, and nothing else", async () => {
  const { default: seville } = await import("../src/builder/cities/es-seville.mjs");
  const { isUndrawn } = await import("../src/builder/undrawn.mjs");
  assert.equal(typeof seville.roofs, "function");
  const { withoutFair } = await import("../src/builder/cities/es-seville.mjs");
  const list = [{ tags: { building: "tent", temporary: "yes" } }, { tags: { building: "tent" } }, { tags: { building: "yes" } }];
  withoutFair(list);
  assert.deepEqual(list.map((b) => isUndrawn(b.tags)), [true, false, false]);
});

test("a boat or a bridge that the survey took for a building is left out, and a house on an island isn't", () => {
  const at = ([x0, y0, x1, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [-6 + x / 1e4, 37 + y / 1e4]), line = (r) => [...r, r[0]].map(([lon, lat]) => ({ lon, lat }));
  const boat = { ring: at([10, 10, 12, 12]) }, onIsland = { ring: at([50, 50, 52, 52]) }, onLand = { ring: at([200, 60, 203, 62]) }, onRoad = { ring: at([300, 10, 303, 12]) };
  const ground = [
    { type: "relation", tags: { natural: "water" }, members: [{ type: "way", role: "outer", geometry: line(at([0, 0, 100, 100])) }, { type: "way", role: "inner", geometry: line(at([40, 40, 60, 60])) }] },
    { type: "way", tags: { highway: "primary", bridge: "yes" }, geometry: [{ lon: -5.971, lat: 37.0011 }, { lon: -5.968, lat: 37.0011 }] },
    { type: "way", tags: { highway: "primary" }, geometry: [{ lon: -5.981, lat: 37.0061 }, { lon: -5.978, lat: 37.0061 }] },
  ];
  assert.deepEqual(ashore([boat, onIsland, onLand, onRoad], ground), [onIsland, onLand]);
});

test("Seville draws the Giralda from its six bodies, and the Plaza de España in brick", async () => {
  const { dressed } = await import("../src/builder/cities/es-seville.mjs");
  const spot = (lat, lon) => [{ lat, lon }], whole = { type: "way", id: 310065910, tags: { "building:part": "cathedral", height: "87.00" }, geometry: spot(37.3862, -5.9925) }, body = { type: "way", id: 378015533, tags: { "building:part": "yes" }, geometry: spot(37.3862, -5.9925) };
  const tower = { type: "way", id: 442264001, tags: { "building:part": "yes" }, geometry: spot(37.3779, -5.988) }, gray = { type: "way", id: 2, tags: { "building:part": "yes", "building:colour": "#eeeeee" }, geometry: spot(37.3779, -5.988) };
  const wing = { type: "relation", id: 3, tags: { "building:part": "yes", "roof:colour": "#C3707E" }, members: [{ type: "way", role: "outer", geometry: spot(37.377, -5.986) }] };
  dressed([whole, body, tower, gray, wing]);
  assert.deepEqual([wing.tags["building:colour"], wing.tags["roof:colour"]], ["#c39a80", "#b5735c"]);
  assert.deepEqual([whole, body].map((p) => p.tags["building:part"]), ["no", "yes"]);
  assert.deepEqual([body, tower, gray].map((p) => p.tags["building:colour"]), [undefined, "#c39a80", "#eeeeee"]);
});

test("the walls and towers of Málaga's castles aren't added as houses, and the houses beside them are", async () => {
  const { outsideWalls } = await import("../src/builder/cities/es-malaga.mjs");
  const house = (lat, lon) => ({ m: 9, ring: [[lon - 5e-5, lat - 5e-5], [lon + 5e-5, lat - 5e-5], [lon + 5e-5, lat + 5e-5], [lon - 5e-5, lat + 5e-5]] });
  const keep = house(36.71931, -4.4201), hotel = house(36.7228, -4.4108);
  // The keep of the Alcazaba, the long walls up the hill, and the northern gate of Gibralfaro
  const walls = [house(36.72155, -4.41515), house(36.7224, -4.4137), house(36.7239, -4.4110)];
  assert.deepEqual(outsideWalls([walls[0], keep, walls[1], hotel, walls[2]]), [keep, hotel]);
});

test("what stands in any water that the map draws is left out, by how much of it is wet", () => {
  const at = ([x0, y0, x1, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [-6 + x / 1e4, 37 + y / 1e4]), way = (r, tags) => ({ type: "way", tags, geometry: [...at(r), at(r)[0]].map(([lon, lat]) => ({ lon, lat })) });
  const ground = [way([0, 0, 40, 40], { waterway: "dock" }), way([100, 0, 110, 10], { leisure: "swimming_pool" }), way([200, 0, 210, 10], { leisure: "swimming_pool", location: "indoor" }), way([300, 0, 340, 40], { natural: "water", intermittent: "yes" }), way([400, 0, 440, 40], { natural: "water" })];
  const pontoon = { ring: at([10, 10, 20, 12]) }, tent = { ring: at([99, 0, 110, 11]) }, baths = { ring: at([199, 0, 211, 11]) }, drySpell = { ring: at([310, 10, 320, 20]) };
  // Many corners on the bank and few in the water, and the other way round.
  const mostlyWet = { ring: [...at([398, 0, 430, 20]), ...[18, 16, 14, 12, 10, 8, 6, 4, 2].map((y) => [-6 + 398 / 1e4, 37 + y / 1e4])] }, mostlyDry = { ring: at([360, 0, 410, 20]) };
  assert.deepEqual(ashore([pontoon, tent, baths, drySpell, mostlyWet, mostlyDry], ground), [baths, drySpell, mostlyDry]);
});
