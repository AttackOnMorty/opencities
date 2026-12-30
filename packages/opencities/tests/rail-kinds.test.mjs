import test from "node:test";
import assert from "node:assert/strict";
import { BEDS, systemOf, trackLook } from "../src/engine/rail-kinds.mjs";

const look = (country, tags, where) => trackLook(systemOf({ railway: "rail", ...tags }, country), country, where);

test("the gauge and the power of a track come from the map", () => {
  const bart = { railway: "subway", gauge: "1676", electrified: "rail", operator: "San Francisco Bay Area Rapid Transit District" };
  assert.deepEqual(systemOf(bart, "us"), { kind: "subway", gauge: 1676, power: "rail", sort: "concrete" });
  assert.deepEqual([look("us", bart).half, look("us", bart).third, look("us", bart).bed], [0.838, 1, BEDS.concrete]);
  assert.equal(look("us", bart, { bridge: true }).bed, BEDS.slab);
  assert.deepEqual(systemOf({ railway: "rail", gauge: "broad" }, "in"), { kind: "rail" });
});
test("a Shinkansen lies on a slab beside narrow tracks on stones, and the oldest one on stones too", () => {
  const fast = { gauge: "1435", highspeed: "yes", electrified: "contact_line" };
  assert.deepEqual([look("jp", { ...fast, name: "東北新幹線" }), look("jp", { ...fast, name: "東海道新幹線" }), look("jp", { gauge: "1067", electrified: "contact_line" })].map((l) => [l.half * 2, l.bed]), [[1.435, BEDS.slab], [1.435, BEDS.concrete], [1.067, BEDS.concrete]]);
  assert.equal(look("fr", fast).bed, BEDS.concrete);
});
test("two gauges on the same ties have three rails", () => {
  const l = look("jp", { gauge: "1067;1435" });
  assert.equal(l.half, 0.7175); assert.ok(Math.abs(l.half + l.inner - 1.067) < 1e-9);
});
test("rubber tires, racks, linear motors and old metros look like themselves", () => {
  const metro = (network, name, more) => ({ railway: "subway", gauge: "1435", electrified: "rail", network, name, ...more });
  assert.equal(look("fr", metro("", "Métro 6", { operator: "RATP" })).tires, 1);
  assert.equal(look("fr", metro("", "Métro 2", { operator: "RATP" })).tires, 0);
  assert.equal(look("fr", { railway: "subway", gauge: "2060" }).tires, 2);
  assert.equal(look("ch", { railway: "narrow_gauge", gauge: "800", rack: "riggenbach" }).middle, 1);
  assert.equal(look("ca", metro("SkyTrain", "Expo Line")).middle, 2);
  assert.deepEqual([look("us", metro("CTA", "Loop", { operator: "Chicago Transit Authority" }), { bridge: true })].map((l) => [l.bed, l.third]), [[BEDS.open, 2]]);
  assert.equal(look("gb", metro("London Underground", "District Line", { electrified: "4th_rail" })).middle, 3);
});
test("a track that nothing is known about looks like its country's", () => {
  assert.deepEqual(["us", "de"].map((c) => [trackLook(undefined, c).half, trackLook(undefined, c).bed]), [[0.7175, BEDS.wood], [0.7175, BEDS.concrete]]);
  assert.equal(trackLook(undefined, "us", { street: true }).bed, BEDS.street);
});
