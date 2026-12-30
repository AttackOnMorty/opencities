import { test } from "node:test";
import assert from "node:assert/strict";
import { asks, brakeOf, byAuthor, CHOICES, firstContext, firstWords, kindsOf, knownContext, readRules, readTakenBack, ruleContext, RULES_AT, RULES_URL, rulesOf, ruleWords, sentenceOf, textAsks } from "../scripts/kinds.mjs";

const people = new Map([["andyszy", "all"], ["mia", "places"]]), live = (id) => id === "us/boston";
const kinds = (files, author = "andyszy") => kindsOf(files, { author, people, live });
const rule = (kind, on, more = {}) => ({ context: ruleContext(kind), state: on ? "SUCCESS" : "FAILURE", description: ruleWords(kind, on, "andyszy"), targetUrl: RULES_URL, createdAt: "2026-12-30T08:00:00Z", creator: { login: "andyszy", __typename: "User" }, ...more });
const all = (more) => rulesOf(CHOICES.map((k) => rule(k, true, more)), people);

test("the kind comes from the files, and whatever isn't known asks a person", () => {
  for (const [file, kind] of [
    ["places/us/boston/buildings/w1.json", "small"], ["places/us/boston/models/old-church.json", "models"], ["places/us/boston/near/old-church.bin", "models"],
    ["places/us/boston/scene.json", "map"], ["places/us/boston/near.webp", "map"], ["places/us/oslo/scene.json", "new"], ["places/us/oslo/buildings/w1.json", "new"],
    ["places/us/boston/run.mjs", "always"], ["places/us/boston/.env", "always"], ["places/index.json", "always"],
    ["BUILDING.md", "words"], ["docs/contributing/README.fr.md", "words"], ["site/src/i18n/fr.json", "words"], ["docs/reviewing.md", "always"], ["docs/decision-cards.md", "always"],
    ["site/tests/shaders.test.mjs", "tests"], ["site/scripts/art/christmas.mjs", "tests"], ["site/tests/auto-merge.test.mjs", "always"], ["site/tests/kinds.test.mjs", "always"],
    ["site/src/lib/brand.ts", "code"], ["site/src/components/header.tsx", "code"], ["site/src/app/[place]/page.tsx", "code"], ["packages/opencities/src/engine/sky.ts", "code"],
    ["packages/opencities/src/check.mjs", "always"], ["packages/opencities/bin/opencities.mjs", "always"], ["site/scripts/kinds.mjs", "always"], ["site/scripts/run-train.mjs", "always"],
    ["site/src/lib/sign-in.ts", "always"], ["site/src/lib/decide.ts", "always"], ["site/src/lib/rules.ts", "always"], ["site/src/app/api/ask/route.ts", "always"], ["site/src/app/dev/page.tsx", "always"], ["site/src/app/[place]/privacy/page.tsx", "always"],
    ["package.json", "always"], ["site/package.json", "always"], ["package-lock.json", "always"], ["site/next.config.ts", "always"], ["vercel.json", "always"], ["LICENSE", "always"], ["ATTRIBUTION.md", "always"], ["AGENTS.md", "always"], ["CLAUDE.md", "always"], ["site/src/AGENTS.md", "always"],
    [".github/workflows/check.yml", "always"], [".github/claude-review.md", "always"], ["live/src/rules.ts", "always"], ["CONTRIBUTING.md", "always"], ["site/src/instrumentation.ts", "always"], ["site/src/proxy.ts", "always"],
    ["places/us/boston/../../../LICENSE", "always"], ["site/src/lib/../../scripts/kinds.mjs", "always"], ["new-folder/x.ts", "always"],
  ]) assert.deepEqual(kinds([file]), [kind], file);
  assert.deepEqual(kinds(["BUILDING.md", "places/us/boston/scene.json", "LICENSE"]), ["words", "map", "always"]);
  assert.deepEqual([kinds([]), kinds(null)], [["always"], ["always"]]);
});

test("code and tests are only those of somebody who can merge everything", () => {
  for (const author of ["mia", "stranger", null, undefined, ""]) for (const file of ["site/src/lib/brand.ts", "site/tests/shaders.test.mjs"]) assert.deepEqual(kindsOf([file], { author, people, live }), ["others"], `${author} ${file}`);
  assert.deepEqual(kinds(["site/src/lib/brand.ts"], "AndySzy"), ["code"]);
  assert.deepEqual(kinds(["BUILDING.md"], "stranger"), ["words"]);
});

test("until somebody chooses, only small changes land by themselves", () => {
  const none = rulesOf([], people);
  assert.deepEqual(CHOICES.filter((k) => !asks(1, [k], none, [])), ["small"]);
  assert.deepEqual(CHOICES.filter((k) => !asks(1, [k], all(), [])), CHOICES);
  assert.equal(asks(1, ["words", "map"], rulesOf([rule("words", true)], people), []), "a place's map and facts ask a person");
  for (const k of ["new", "others", "always"]) assert.ok(asks(1, [k], all(), []), k);
  // Nobody could read them, so nothing lands.
  assert.deepEqual([asks(1, ["small"], null, []), asks(1, ["small"], rulesOf(null, people), []), asks(1, ["small"], none, null), asks(1, [], all(), [])].filter(Boolean).length, 4);
});

test("a rule counts only in the words of somebody who can merge everything today", () => {
  for (const [what, more] of Object.entries({
    "by somebody who clears only places": { creator: { login: "mia", __typename: "User" }, description: ruleWords("small", true, "mia") }, "by a stranger": { creator: { login: "stranger", __typename: "User" }, description: ruleWords("small", true, "stranger") },
    "by an app": { creator: { login: "andyszy", __typename: "Bot" } }, "by nobody": { creator: null }, "with other words": { description: "Lands by itself" }, "in somebody else's name": { description: ruleWords("small", true, "sze") },
    "with another link": { targetUrl: "https://example.com" }, "without a time": { createdAt: "" }, "that failed": { state: "FAILURE" }, "that waits": { state: "PENDING" },
  })) assert.ok(asks(1, ["small"], rulesOf([rule("small", true, more)], people), []), what);
  assert.ok(asks(1, ["small"], rulesOf([rule("small", false)], people), []));
  assert.equal(rulesOf([rule("small", false)], people).kinds.small.by, "andyszy");
  // Somebody who left the list takes their rules along.
  assert.ok(asks(1, ["words"], rulesOf([rule("words", true)], new Map()), []));
});

test("somebody can ask to decide about one of them, whatever its kind", () => {
  const first = (on, more = {}) => rulesOf([rule("words", true), { ...rule("words", true), context: firstContext(12), state: on ? "SUCCESS" : "FAILURE", description: firstWords(12, on, "andyszy"), ...more }], people);
  assert.ok(asks(12, ["words"], first(true), []));
  assert.equal(asks(13, ["words"], first(true), []), null);
  assert.equal(asks(12, ["words"], first(false), []), null);
  // Nobody else can end it.
  for (const more of [{ creator: { login: "mia", __typename: "User" }, description: firstWords(12, false, "mia") }, { description: "over" }, { state: "PENDING" }, { creator: null }]) assert.ok(asks(12, ["words"], first(false, more), []));
});

test("a list that doesn't know who can merge is put right by its author", () => {
  assert.deepEqual(byAuthor(["words", "tests", "code", "always"], "AndySzy", people), ["words", "tests", "code", "always"]);
  for (const author of ["mia", null]) assert.deepEqual([byAuthor(["words", "code"], author, people), byAuthor(["tests", "always"], author, people), byAuthor(["map"], author, people)], [["words", "others"], ["others", "always"], ["map"]]);
});

test("one taken back makes its own kind ask, until somebody chooses again", () => {
  const at = Date.parse("2026-12-30T08:00:00Z"), back = (kinds, late) => [{ number: 7, kinds, at: at + late }];
  assert.match(asks(1, ["words"], all(), back(["words"], 1)), /#7 was taken back/);
  assert.equal(asks(1, ["words"], all(), back(["words"], -1)), null);
  assert.equal(asks(1, ["words"], all(), back(["map"], 1)), null);
  assert.equal(asks(1, ["small"], all(), back(["small"], 1)), null);
  assert.ok(brakeOf("map", all().kinds.map, back(["map"], NaN)));
});

test("a sentence that Claude knows is one short line, by somebody who can merge everything", () => {
  const known = (words, more = {}) => rulesOf([{ ...rule("words", true), context: knownContext(12), description: words, ...more }], people).known;
  assert.deepEqual(known("A road that moves less than a meter is fine.").map((k) => [k.number, k.words, k.by]), [[12, "A road that moves less than a meter is fine.", "andyszy"]]);
  assert.deepEqual([known("short"), known("x".repeat(141)), known("Two lines\nof words here"), known("A road is fine here.", { state: "FAILURE" }), known("A road is fine here.", { creator: { login: "mia", __typename: "User" } }), known("A road is fine here.", { context: "known/x" })], [[], [], [], [], [], []]);
  assert.equal(sentenceOf("  A road\n that\tmoves\u202e is fine. "), "A road that moves is fine.");
  assert.deepEqual([sentenceOf("x".repeat(141)), sentenceOf(3), sentenceOf("")], [null, null, null]);
});

test("code that reads the computer's settings asks, and so do words about privacy and decisions", () => {
  assert.equal(textAsks("site/src/lib/brand.ts", "export const a = 1;", "export const a = 2;"), null);
  for (const t of ["process.env.KEY", "process?.env", "process [\"env\"]", "import.meta.env.X"]) assert.ok(textAsks("site/src/lib/brand.ts", t, ""), t);
  assert.ok(textAsks("site/src/lib/brand.ts", "", "process.env.KEY"));
  const words = (now, before) => textAsks("site/src/i18n/fr.json", JSON.stringify(now), before && JSON.stringify(before));
  assert.equal(words({ "home.open": "b", "privacy.live": "x" }, { "home.open": "a", "privacy.live": "x" }), null);
  assert.ok(words({ "privacy.live": "y" }, { "privacy.live": "x" }));
  assert.ok(words({}, { "privacy.live": "x" }));
  assert.ok(words({ "dev.submit.live": "y" }, { "dev.submit.live": "x" }));
  assert.ok(words({ "privacy.live": "y" }, null));
  assert.ok(textAsks("site/src/i18n/fr.json", "{", "{}"));
  assert.equal(textAsks("BUILDING.md", "process.env", ""), null);
});

test("the rules and what was taken back are read from GitHub", async () => {
  const at = { oid: RULES_AT, status: { contexts: [rule("words", true)] } };
  assert.equal((await readRules(async () => ({ object: at }), people)).kinds.words.on, true);
  assert.equal((await readRules(async () => ({ object: { oid: RULES_AT, status: null } }), people)).kinds.small.on, true);
  for (const object of [null, {}, { ...at, oid: "f".repeat(40) }]) assert.equal((await readRules(async () => ({ object }), people)).kinds.small.on, false);
  const page = (nodes, next) => ({ pullRequests: { nodes, pageInfo: { hasNextPage: !!next, endCursor: next } } }), one = (number, paths, total = paths.length) => ({ number, mergedAt: "2026-12-30T08:00:00Z", files: { totalCount: total, nodes: paths.map((path) => ({ path })) } });
  const back = await readTakenBack(async (q) => (q.includes('after: "b"') ? page([one(3, ["site/src/lib/brand.ts"])]) : page([one(1, ["BUILDING.md"]), one(2, ["BUILDING.md"], 101)], "b")));
  assert.deepEqual(back.map((b) => [b.number, b.kinds]), [[1, ["words"]], [2, [...CHOICES]], [3, ["code"]]]);
});
