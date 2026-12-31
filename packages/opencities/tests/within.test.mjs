import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { test } from "node:test";
import { placeFolders } from "../src/check.mjs";
import { answerOf, checkWithin, introOf, placesIn } from "../src/within.mjs";

const box = (lat, lon, r) => [[[lat - r, lon - r], [lat - r, lon + r], [lat + r, lon + r], [lat + r, lon - r]]];
const city = { id: "xx/city", name: "City", center: [10, 10], wikidata: "Q1", border: box(10, 10, 0.2) };
const part = { id: "xx/part", name: "Part", center: [10.1, 10.1], wikidata: "Q2", border: box(10.1, 10.1, 0.02) };
const town = { id: "xx/town", name: "Town", center: [10.5, 10], wikidata: "Q3", border: box(10.5, 10, 0.2) };
const yes = { city: "City", wikidata: "Q1", source: "https://en.wikipedia.org/wiki/Part", checked: "2026-12-30" }, no = { within: null, alone: { source: "https://en.wikipedia.org/wiki/Part", checked: "2026-12-30" } };

test("a place inside another's border has to say whether it is part of it, whichever came first", () => {
  assert.match(checkWithin(part, [city, town]).join(), /inside the border of City .*AGENTS\.md/);
  assert.match(checkWithin(city, [part, town]).join(), /xx\/part lies inside this place's border/);
  assert.deepEqual(checkWithin(town, [city, part]), [], "touching isn't inside");
  assert.deepEqual(checkWithin({ ...part, part: "xx/city" }, [city]), [], "a nameless second map says so already");
  for (const answer of [{ within: yes }, no]) { const p = { ...part, ...answer }; assert.deepEqual(checkWithin(p, [city, town]), []); assert.deepEqual(checkWithin(city, [p, town]), []); }
});

test("an answer needs its city, its page and its day, and names no district in between", () => {
  const says = (more) => checkWithin({ ...part, ...more }, [city]).length;
  assert.equal(says({ within: { ...yes, wikidata: "60" } }), 1); assert.equal(says({ within: { ...yes, city: " " } }), 1);
  assert.equal(says({ within: { ...yes, source: "Wikipedia" } }), 1); assert.equal(says({ within: { ...yes, checked: "today" } }), 1);
  assert.equal(says({ within: { ...yes, wikidata: "Q2" } }), 1); assert.equal(says({ within: yes, alone: no.alone }), 1);
  assert.equal(says({ within: null }), 1); assert.equal(says({ within: "City" }), 1);
  assert.match(checkWithin({ ...town, within: { ...yes, city: "Part", wikidata: "Q2" } }, [city, { ...part, within: yes }]).join(), /Name City instead/);
  assert.deepEqual(checkWithin({ ...town, within: { ...yes, wikidata: "Q99" } }, [city]), [], "the city may come later");
});

test("--within becomes what place.json keeps", async () => {
  const find = async (q) => (q === "City" ? { name: "City", wikidata: "Q1" } : null), today = "2026-12-30", place = { ...part, osm: "node/1" }, intro = { source: yes.source };
  assert.deepEqual(await answerOf("City", place, { find, intro, today }), { within: yes });
  assert.deepEqual(await answerOf("none", place, { find, intro, today }), no);
  assert.equal((await answerOf("none", place, { find, intro: null, today })).alone.source, "https://www.openstreetmap.org/node/1");
  await assert.rejects(answerOf("Nowhere", place, { find, intro, today }), /No city called/);
  await assert.rejects(answerOf("City", { ...place, wikidata: "Q1" }, { find, intro, today }), /within itself/);
});

test("the start of an article is optional, so a service that fails stops nothing", async () => {
  const ask = async (url) => (url.includes("wikidata") ? { entities: { Q2: { sitelinks: { commonswiki: { title: "x" }, enwiki: { title: "Part, City" } } } } } : { query: { pages: { 1: { extract: "Part is\na district of City." } } } });
  assert.deepEqual(await introOf("Q2", ask), { text: "Part is a district of City.", source: "https://en.wikipedia.org/wiki/Part,_City" });
  assert.equal(await introOf("Q2", async () => { throw new Error("busy"); }), null);
  assert.equal(await introOf(null, ask), null);
});

test("every place on the map has a Wikidata item, so its parts can find it, and an answer where it needs one", () => {
  const root = fileURLToPath(new URL("../../..", import.meta.url)), all = placesIn(placeFolders(join(root, "places")));
  assert.deepEqual(all.filter((p) => p.kind === "city" && !p.wikidata).map((p) => p.id), []);
  for (const p of all) assert.deepEqual(checkWithin({ ...JSON.parse(readFileSync(join(root, "places", p.id, "place.json"), "utf8")), border: p.border }, all.filter((o) => o !== p)), [], p.id);
});
