import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { MOST, PARTS, STEP, confirm, fetchCars, historyOf, joinCars, joinsAs, keyOf, makeTrain, nameOf, nextTrain, readAs, readTrain, readWord, sinceRead } from "../scripts/train.mjs";
import { joinMain } from "../scripts/auto-merge.mjs";
import { land, mainSays, ours } from "../scripts/run-train.mjs";

const at = 1_798_000_000, git = (cwd, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.org", "-c", "protocol.file.allow=always", ...a], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
/** Two repositories: `far` is GitHub's, and `here` is the job's. `pull` makes a pull request from the first commit. */
async function repo(work) {
  const root = mkdtempSync(join(tmpdir(), "train-test-")), far = join(root, "far.git"), here = join(root, "here"), make = join(root, "make");
  try {
    git(root, "init", "-q", "--bare", "-b", "main", far); git(root, "init", "-q", "-b", "main", make); git(make, "remote", "add", "origin", far);
    const commit = (files) => { for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(make, f)), { recursive: true }); writeFileSync(join(make, f), text); } git(make, "add", "."); git(make, "commit", "-qm", "x"); return git(make, "rev-parse", "HEAD"); };
    const base = commit({ a: "1\n" }); git(make, "push", "-q", "origin", "main"); git(root, "clone", "-q", far, here);
    const pull = (number, files) => { git(make, "checkout", "-q", "--detach", base); const sha = commit(files); git(make, "push", "-qf", "origin", `${sha}:refs/pull/${number}/head`); return { number, sha, title: `Add ${number}`, from: `ann/b${number}` }; };
    const onMain = (files) => { git(make, "checkout", "-q", "main"); const sha = commit(files); git(make, "push", "-q", "origin", "main"); git(here, "fetch", "-q", "origin", "main"); return sha; };
    await work({ far, here, make, base, pull, onMain });
  } finally { rmSync(root, { recursive: true, force: true }); }
}

test("they are joined one by one, and one that doesn't fit stays out", () => repo(async ({ here, far, base, pull }) => {
  const cars = [pull(1, { b: "2\n" }), pull(2, { a: "3\n" }), pull(3, { a: "4\n" }), pull(4, { c: "5\n" }), pull(5, { ".github/workflows/x.yml": "x" }), pull(6, { b: "2\n", d: "" })];
  assert.equal((await fetchCars(here, cars)).size, 0);
  const { train, out, changed } = await joinCars(here, { base, cars, at }), files = (m) => [...new Set([...m.values()].flat().map((c) => c.path))].sort();
  assert.deepEqual([train.cars.map((c) => c.number), [...out.keys()], files(changed)], [[1, 2, 4, 6], [3, 5], ["a", "b", "c", "d"]]);
  assert.match(out.get(3), /cleanly/); assert.match(out.get(5), /\.github/);
  const log = git(here, "log", "--first-parent", "--format=%P|%B|%ct", `${base}..${train.tip}`);
  assert.equal(log.split("\n")[0].split("|")[0].split(" ")[1], cars[5].sha);
  assert.match(log, /\|Merge pull request #4 from ann\/b4\n\nAdd 4\n+\|1798000000/);
  assert.equal(git(here, "status", "--porcelain"), "");
  assert.equal(git(here, "ls-remote", far, "refs/heads/main").split("\t")[0], base);
  assert.deepEqual((await joinCars(here, { base, cars, at })).train, train);
  assert.deepEqual(files(await confirm(here, readTrain(JSON.stringify(train)))), files(changed));
}));
test("what a person cleared is read from git in full, and may only become ordinary files or programs, or go", () => repo(async ({ here, make, base, pull }) => {
  const many = pull(1, Object.fromEntries(Array.from({ length: 61 }, (_, i) => [`places/x/y/buildings/w${i}.json`, "{}"])));
  assert.equal((await joinsAs(here, base, 1)).changed.length, 61); assert.equal((await joinsAs(here, base, 1)).sha, many.sha);
  git(make, "checkout", "-q", "--detach", base); git(make, "mv", "a", "moved"); git(make, "commit", "-qm", "x"); git(make, "push", "-qf", "origin", "HEAD:refs/pull/2/head");
  assert.deepEqual((await joinsAs(here, base, 2)).changed.map((c) => c.path).sort(), ["a", "moved"]);
  const save = (number, work) => { git(make, "checkout", "-q", "--detach", base); work(); git(make, "add", "-A"); git(make, "commit", "-qm", "x"); const sha = git(make, "rev-parse", "HEAD"); git(make, "push", "-qf", "origin", `${sha}:refs/pull/${number}/head`); return { number, sha, title: "x", from: "ann/b", cleared: true }; };
  const link = save(3, () => symlinkSync("a", join(make, "l"))), program = save(4, () => { writeFileSync(join(make, "run"), "x", { mode: 0o755 }); rmSync(join(make, "a")); });
  await fetchCars(here, [link, program]);
  const { train, out } = await joinCars(here, { base, cars: [link, program], at });
  assert.deepEqual(train.cars.map((c) => c.number), [4]); assert.match(out.get(3), /also change l,/);
}));
test("what a person read on main stops counting once main changes one of its files", () => repo(async ({ here, base, pull, onMain }) => {
  const car = pull(1, { b: "2\n" }), read = base.slice(0, 12), since = (r, main) => sinceRead(here, r, main, car.sha);
  await fetchCars(here, [car]);
  assert.equal(await since(read, onMain({ c: "3\n" })), null);
  for (const r of [base.slice(0, 11), "ffffffffffff", car.sha.slice(0, 12), undefined]) assert.match(await since(r, git(here, "rev-parse", "FETCH_HEAD")), /isn't on main/, String(r));
  const main = onMain({ b: "9\n" });
  assert.equal(await since(read, main), "main has changed b since someone read it");
  assert.equal(await since(main.slice(0, 12), main), null);
}));
test("what a person acknowledged is the head and the main they were shown, and main changing their files asks again", () => repo(async ({ here, base, pull, onMain }) => {
  const car = pull(1, { b: "2\n" }), shown = readWord(car.sha, base), as = (given, main) => readAs(here, given, car.sha, main);
  await fetchCars(here, [car]);
  assert.equal(await as(shown, base), null);
  for (const r of [car.sha, car.sha.slice(0, 12), `${base.slice(0, 12)}:${base.slice(0, 12)}`, undefined]) assert.match(await as(r, base), /nobody read/, String(r));
  assert.equal(await as(shown, onMain({ c: "3\n" })), null);
  assert.equal(await as(shown, onMain({ b: "9\n" })), "main has changed b since someone read it");
}));
test("one that a person read waits when an earlier one in the train changes the same file", () => repo(async ({ here, base, pull }) => {
  const one = pull(1, { c: "x\n" }), two = pull(2, { b: "2\n", c: "x\n" });
  await fetchCars(here, [one, two]);
  const read = await joinCars(here, { base, cars: [one, { ...two, cleared: true }], at });
  assert.deepEqual(read.train.cars.map((c) => c.number), [1]); assert.match(read.out.get(2), /#1 in this train also changes c/);
  assert.deepEqual((await joinCars(here, { base, cars: [one, two], at })).train.cars.map((c) => c.number), [1, 2]);
  const { train } = await joinCars(here, { base, cars: [one, two], at }), before = new Map();
  await land(here, train, { why: (c, changed, main, b) => { before.set(c.number, b); return null; }, stops: () => null, tell: () => {} });
  assert.equal(before.get(1), base); assert.equal(git(here, "rev-parse", `${before.get(2)}^2`), one.sha);
  assert.equal(await sinceRead(here, base.slice(0, 12), before.get(2), two.sha), "main has changed c since someone read it");
}));
test("an edit that git carries to where main renamed the file asks again once main changes it there", () => repo(async ({ here, make, base, onMain }) => {
  const lines = Array.from({ length: 20 }, (_, i) => `${i}\n`).join(""), start = onMain({ a: lines });
  git(make, "checkout", "-q", "-b", "pr", start); writeFileSync(join(make, "a"), lines.replace("5\n", "five\n")); git(make, "commit", "-qam", "edit a"); const sha = git(make, "rev-parse", "HEAD");
  git(make, "checkout", "-q", "main"); git(make, "mv", "a", "b"); git(make, "commit", "-qm", "rename"); const shown = git(make, "rev-parse", "HEAD");
  git(make, "checkout", "-q", "--detach", sha); git(make, "merge", "-q", "--no-edit", shown); const merged = git(make, "rev-parse", "HEAD");
  const changed = git(make, "diff", "--no-renames", "--name-only", shown, merged).split("\n").map((path) => ({ path }));
  assert.deepEqual(changed, [{ path: "b" }]);
  git(make, "checkout", "-q", "main"); writeFileSync(join(make, "b"), lines.replace("15\n", "fifteen\n")); git(make, "commit", "-qam", "edit b"); const main = git(make, "rev-parse", "HEAD");
  assert.equal(await readAs(make, readWord(sha, shown), sha, main), null);
  assert.equal(await readAs(make, readWord(sha, shown), sha, main, changed), "main has changed b since someone read it");
}));
test("one that someone read waits behind an earlier one that changed its file and took it back", () => repo(async ({ here, make, base, pull }) => {
  git(make, "checkout", "-q", "--detach", base); writeFileSync(join(make, "c"), "x\n"); git(make, "add", "c"); git(make, "commit", "-qm", "c");
  git(make, "rm", "-q", "c"); writeFileSync(join(make, "d"), "y\n"); git(make, "add", "d"); git(make, "commit", "-qm", "back");
  const one = { number: 1, sha: git(make, "rev-parse", "HEAD"), title: "x", from: "ann/b1" }; git(make, "push", "-qf", "origin", `${one.sha}:refs/pull/1/head`);
  const two = pull(2, { c: "z\n" });
  await fetchCars(here, [one, two]);
  const { train, out } = await joinCars(here, { base, cars: [one, { ...two, cleared: true }], at });
  assert.deepEqual(train.cars.map((c) => c.number), [1]); assert.match(out.get(2), /#1 in this train also changes c/);
}));
test("a change never follows a file that main has moved", () => repo(async ({ here, make, pull }) => {
  const car = pull(1, { a: "1\n2\n" });
  git(make, "checkout", "-q", "main"); mkdirSync(join(make, "scripts")); git(make, "mv", "a", "scripts/a"); git(make, "commit", "-qm", "x"); git(make, "push", "-q", "origin", "main"); git(here, "fetch", "-q", "origin", "main");
  await fetchCars(here, [car]);
  const { train, out } = await joinCars(here, { base: git(make, "rev-parse", "HEAD"), cars: [car], at });
  assert.deepEqual([train, [...out.keys()]], [null, [1]]);
  // An older git, like the one trains are checked with, follows the move whatever its settings say. Then the list of files stops it
  assert.match((await joinMain(here, [car], () => null)).out.get(1), /cleanly|also change scripts\/a,/);
}));
test("a pull request never undoes something on main that it doesn't list", () => repo(async ({ here, make, base, onMain }) => {
  // Two of them share a change that each took back, and main made the same change for good.
  const save = (files) => { for (const [f, text] of Object.entries(files)) writeFileSync(join(make, f), text); git(make, "add", "."); git(make, "commit", "-qm", "x"); return git(make, "rev-parse", "HEAD"); };
  git(make, "checkout", "-q", "--detach", base); const shared = save({ a: "2\n" });
  const cars = [[1, "b"], [2, "c"]].map(([number, f]) => { git(make, "checkout", "-q", "--detach", shared); const sha = save({ a: "1\n", [f]: "x" }); git(make, "push", "-q", "origin", `${sha}:refs/pull/${number}/head`); return { number, sha, title: "x", from: "ann/b" }; });
  const main = onMain({ a: "2\n", z: "" }); await fetchCars(here, cars);
  const { train, out } = await joinCars(here, { base: main, cars, at });
  assert.deepEqual(train.cars.map((c) => c.number), [1]); assert.match(out.get(2), /also change a,/);
  assert.equal(git(here, "show", `${train.tip}:a`), "2");
  const batch = await joinMain(here, cars, () => null);
  assert.deepEqual([[...batch.merged.keys()], [...batch.out.keys()]], [[1], [2]]);
  assert.equal(git(make, "ls-remote", "origin", "refs/heads/main").split("\t")[0], batch.merged.get(1));
}));
test("only the very same train counts", () => repo(async ({ here, base, pull }) => {
  const cars = [pull(1, { b: "2\n" }), pull(2, { c: "3\n" })];
  await fetchCars(here, cars);
  const { train } = await joinCars(here, { base, cars, at });
  await assert.rejects(confirm(here, { ...train, tip: base }), /same train/);
  await assert.rejects(confirm(here, { ...train, cars: [...cars].reverse() }), /same train/);
  await assert.rejects(confirm(here, { ...train, cars: [{ ...cars[0], title: "Other" }, cars[1]] }), /same train/);
  pull(2, { c: "4\n" });
  await assert.rejects(confirm(here, train), /#2 left the train: it has just changed/);
}));
test("a pull request that is on main already, or adds another repository, stays out", () => repo(async ({ here, make, base, pull }) => {
  const same = pull(1, { b: "2\n" });
  git(make, "checkout", "-q", "--detach", base); git(make, "update-index", "--add", "--cacheinfo", `160000,${base},other`); git(make, "commit", "-qm", "x");
  const sha = git(make, "rev-parse", "HEAD"); git(make, "push", "-q", "origin", `${sha}:refs/pull/2/head`);
  git(make, "push", "-q", "origin", `${same.sha}:refs/pull/3/head`);
  const cars = [same, { ...same, number: 3 }, { number: 2, sha, title: "x", from: "ann/x" }];
  await fetchCars(here, cars);
  const { train, out } = await joinCars(here, { base, cars, at });
  assert.deepEqual([train.cars.map((c) => c.number), out.get(3), out.get(2)], [[1], "it changes nothing on main", "it adds another repository"]);
  assert.equal((await joinCars(here, { base, cars: [cars[2]], at })).train, null);
}));
test("a broken download is an error, not a conflict", () => repo(async ({ here, base }) => {
  await assert.rejects(joinCars(here, { base, cars: [{ number: 1, sha: "f".repeat(40), title: "x", from: "a/b" }], at }), /#1 couldn't be joined/);
  await assert.rejects(fetchCars(here, [{ number: 9, sha: base }]));
}));
test("no program from the repository's settings runs", () => repo(async ({ here, base, pull }) => {
  const cars = [pull(1, { a: "2\n", ".gitattributes": "a merge=evil filter=evil diff=evil\n" })], ran = join(here, "ran");
  for (const hook of ["reference-transaction", "post-checkout", "post-index-change"]) writeFileSync(join(here, ".git/hooks", hook), `#!/bin/sh\necho ran >> ${ran}\n`, { mode: 0o755 });
  await fetchCars(here, cars); await joinCars(here, { base, cars, at });
  assert.equal(existsSync(ran), false);
}));
test("an odd train is refused", () => {
  const sha = "a".repeat(40), car = { number: 1, sha, title: "x", from: "a/b" }, good = { base: sha, tip: sha, at, cars: [car] }, says = (t) => () => readTrain(JSON.stringify(t));
  assert.deepEqual(readTrain(JSON.stringify(good)), good);
  for (const bad of [null, {}, { ...good, tip: "main" }, { ...good, base: "--upload-pack=x" }, { ...good, at: "now" }, { ...good, cars: [] }, { ...good, cars: [car, car] }, { ...good, cars: [car, { ...car, number: 2 }] }, { ...good, cars: [{ ...car, number: "1" }] }, { ...good, cars: [{ ...car, title: "x\ny" }] }, { ...good, cars: Array.from({ length: MOST + 1 }, (_, i) => ({ ...car, number: i + 1, sha: String(i).padStart(40, "0") })) }]) assert.throws(says(bad), /isn't a train/);
});

const cars = Array.from({ length: 12 }, (_, i) => ({ number: i + 1, sha: String(i + 1).padStart(12, "0").padEnd(40, "0") })), was = (result, ...n) => ({ cars: n.map((i) => keyOf(cars[i - 1])), result, at: 0 });
const next = (ready, ...history) => nextTrain(ready.map((n) => cars[n - 1]), history).cars.map((c) => c.number);
test("whatever is ready goes together, up to a limit", () => {
  assert.deepEqual(next([]), []);
  assert.deepEqual(next([1, 2, 3], was("failed", 4)), [1, 2, 3]);
  assert.equal(next(cars.map((c) => c.number)).length, MOST);
});
test("after a failure the others go first, then the suspects by halves until one fails alone twice", () => {
  const h = [], go = (result, ready) => { const t = next(ready, ...h); h.unshift(was(result, ...t)); return t; }, bad = [1, 2, 3, 4], all = [...bad, 5];
  assert.deepEqual(go("failed", bad), bad);
  assert.deepEqual(go("passed", all), [5]);
  assert.deepEqual(go("failed", bad), [1, 2]);
  assert.deepEqual(go("passed", bad), [3]);
  assert.deepEqual(go("passed", [1, 2, 4]), [4]);
  assert.deepEqual(go("passed", [1, 2]), [1]);
  assert.deepEqual(go("failed", [2]), [2]);
  assert.deepEqual(go("failed", [2]), [2]);
  const { cars: none, out } = nextTrain([cars[1]], h);
  assert.deepEqual([none, out.get(2)], [[], "its checks failed twice when it was alone"]);
  assert.deepEqual(next([2]), [2], "a new version starts again");
});
test("no clear answer is no pass, and never a failure", () => {
  assert.deepEqual(next([1, 2], was("unclear", 1, 2)), [1]);
  assert.deepEqual(next([1], was("unclear", 1), was("unclear", 1)), [1]);
  const three = [was("unclear", 1), was("unclear", 1), was("unclear", 1)];
  assert.match(nextTrain([cars[0]], three, 3_000_000).out.get(1), /rests for an hour/);
  assert.equal(nextTrain([cars[0]], three, 4_000_000).cars.length, 1);
});
test("new ones that fail never keep the suspects waiting", () => {
  assert.deepEqual(next([1, 2, 3, 4, 5, 6], was("failed", 3, 4), was("failed", 1, 2)), [1]);
  assert.deepEqual(next([1, 2, 5, 6], was("failed", 1), was("failed", 1, 2)), [5, 6]);
});
test("two that only fail together never keep another suspect waiting", () => {
  const turns = [was("failed", 1, 2, 3)];
  for (let i = 0; i < 30; i++) { const ns = next([1, 2, 3], ...turns); turns.unshift(was(ns.includes(1) && ns.includes(2) ? "failed" : "passed", ...ns)); }
  assert.ok(turns.slice(0, 10).some((t) => t.cars.includes(keyOf(cars[2]))));
});
test("one that keeps conflicting never holds the others up", () => repo(async ({ here, pull, onMain }) => {
  const ready = [pull(1, { a: "2\n" }), pull(2, { b: "2\n" }), pull(3, { c: "2\n" })], base = onMain({ a: "9\n" });
  const history = [{ cars: ready.slice(0, 2).map(keyOf), result: "failed", at: 0 }], make = (list) => makeTrain(here, { base, ready: list, history, at });
  assert.deepEqual((await make(ready.slice(0, 2))).train.cars.map((c) => c.number), [2]);
  const alone = await make(ready.slice(0, 1));
  assert.deepEqual([alone.train, [...alone.out.keys()]], [null, [1]]);
  pull(3, { c: "3\n" });
  assert.match((await make([ready[2]])).out.get(3), /just changed/);
}));
test("what earlier trains did is read from their checks", () => {
  const run = (...answers) => PARTS.map((part, i) => { const [conclusion, step] = answers[i] ?? answers[0]; return { name: `${part} of ${nameOf(cars.slice(0, 2))}`, conclusion, steps: [{ name: "Set up", conclusion: "SUCCESS" }, { name: STEP, conclusion: step }] }; });
  const ok = ["SUCCESS", "SUCCESS"], no = ["FAILURE", "FAILURE"], result = (r) => historyOf([{ checks: r, at: 0 }])[0]?.result;
  assert.deepEqual(historyOf([{ checks: run(ok), at: 0 }]), [was("passed", 1, 2)]);
  assert.equal(result(run(ok, no, ok)), "failed");
  for (const r of [run(ok, ["CANCELLED", "CANCELLED"], ok), run(ok, ["TIMED_OUT", "FAILURE"], ok), run(ok, ["FAILURE", "SKIPPED"], ok), run(ok, ok, [null, null]), run(ok, ["SUCCESS", "SKIPPED"], ok), run(ok).map((c) => ({ ...c, steps: [] })), run(ok).slice(1), [...run(ok), run(ok)[0]]]) assert.equal(result(r), "unclear");
  assert.deepEqual(historyOf([{ checks: [{ name: "merge", conclusion: "SUCCESS", steps: [] }] }, { checks: [] }]), []);
});

/** A checked train of two buildings in two places, ready to land. */
const checked = (work) => repo(async (r) => {
  const cars = [r.pull(1, { "places/us/one/buildings/w1.json": "{}" }), r.pull(2, { "places/us/two/buildings/w2.json": "{}" })];
  await fetchCars(r.here, cars);
  const { train } = await joinCars(r.here, { base: r.base, cars, at }), said = [], main = () => git(r.here, "ls-remote", r.far, "refs/heads/main").split("\t")[0];
  await work({ ...r, train, main, said, go: (more) => land(r.here, train, { go: true, why: () => null, stops: () => null, tell: (l) => said.push(l), ...more }) });
});
test("a train that only reports pushes nothing", () => checked(async ({ base, main, said, go }) => {
  assert.equal(await go({ go: false }), null);
  assert.equal(main(), base);
  assert.match(said.at(-1), /would land now.*#1, #2.*nothing was pushed/);
}));
test("a train lands with one push, exactly as it was checked", () => checked(async ({ here, train, main, go }) => {
  const merged = await go();
  assert.equal(main(), train.tip);
  assert.deepEqual([...merged.keys()], [1, 2]);
  for (const c of train.cars) assert.equal(git(here, "rev-parse", `${merged.get(c.number)}^2`), c.sha);
  assert.equal(await go(), null);
  assert.equal(main(), train.tip);
}));
test("nothing lands when one of them has to wait, or when the train isn't the same", () => checked(async ({ here, base, train, main, said, go }) => {
  assert.equal(await go({ stops: () => "the checks on main itself fail" }), null);
  assert.match(said.at(-1), /main itself fail/);
  assert.equal(await go({ why: (c) => c.number === 2 ? "it has the label hold" : null }), null);
  assert.match(said.at(-1), /#2 has to wait because it has the label hold/);
  await assert.rejects(land(here, { ...train, tip: base }, { go: true, why: () => null, stops: () => null }));
  assert.equal(main(), base);
}));
test("when main moved, the same ones join the newest main, and nothing is forced", () => checked(async ({ here, main, onMain, train, said, go }) => {
  const moved = onMain({ "package.json": "{}" }), merged = await go();
  assert.equal(git(here, "rev-parse", `${merged.get(1)}^1`), moved);
  assert.equal(main(), merged.get(2));
  assert.deepEqual(train.cars.map((c) => git(here, "rev-parse", `${merged.get(c.number)}^2`)), train.cars.map((c) => c.sha));
  assert.match(said.at(-1), /checks on main will say/);
}));
/** Two edits of one file, far enough apart that git joins them. */
const twice = (r) => {
  const lines = (first, last) => `${first}\n${"x\n".repeat(12)}${last}\n`, start = r.onMain({ s: lines("1", "1") });
  const from = (first, last, n) => { git(r.make, "checkout", "-q", "--detach", start); writeFileSync(join(r.make, "s"), lines(first, last)); git(r.make, "commit", "-qam", "x"); const sha = git(r.make, "rev-parse", "HEAD"); git(r.make, "push", "-qf", "origin", `${sha}:refs/pull/${n}/head`); return { number: n, sha, title: "x", from: "ann/b" }; };
  return { start, one: from("2", "1", 1), two: from("1", "2", 2), other: () => r.onMain({ s: lines("1", "2") }) };
};
test("two edits of one file never land together unless they were checked together", () => repo(async (r) => {
  const { start, one, two, other } = twice(r), main = () => git(r.here, "ls-remote", r.far, "refs/heads/main").split("\t")[0], said = [];
  await fetchCars(r.here, [one, two]);
  // Within one train they are checked together.
  assert.equal((await joinCars(r.here, { base: start, cars: [one, two], at })).train.cars.length, 2);
  const { train } = await joinCars(r.here, { base: start, cars: [one], at }), moved = other();
  assert.equal(await land(r.here, train, { go: true, why: () => null, stops: () => null, tell: (l) => said.push(l) }), null);
  assert.match(said.at(-1), /s changed there too/);
  assert.match((await joinMain(r.here, [one], () => null)).out.get(1), /changed on main too/);
  assert.equal(main(), moved);
}));
test("today's batch takes only one of two edits of one file", () => repo(async (r) => {
  const { one, two } = twice(r), { merged, out } = await joinMain(r.here, [one, two], () => null);
  assert.deepEqual([[...merged.keys()], [...out.keys()]], [[1], [2]]);
}));
test("one that changes more than GitHub lists never holds the others up", () => repo(async ({ here, base, pull }) => {
  const { train, out } = await makeTrain(here, { base, history: [], at, ready: [{ ...pull(1, { b: "2\n", c: "2\n" }), files: ["b"] }, { ...pull(2, { d: "2\n" }), files: ["d"] }] });
  assert.deepEqual([train.cars.map((c) => c.number), "files" in train.cars[0]], [[2], false]);
  assert.match(out.get(1), /also change c/);
}));
test("one that changes more than it lists doesn't keep out one that shares that file", () => repo(async ({ here, base, pull }) => {
  const { train, out } = await makeTrain(here, { base, history: [], at, ready: [{ ...pull(1, { b: "2\n", c: "2\n" }), files: ["b"] }, { ...pull(2, { c: "3\n" }), files: ["c"] }] });
  assert.deepEqual([train.cars.map((c) => c.number), [...out.keys()]], [[2], [1]]);
}));
test("a file that main had and took back is compared too when main moved", () => repo(async ({ here, far, make, base, onMain }) => {
  // The first check had `a` from main already, so its train didn't change it.
  const save = (files) => { for (const [f, text] of Object.entries(files)) writeFileSync(join(make, f), text); git(make, "add", "."); git(make, "commit", "-qm", "x"); return git(make, "rev-parse", "HEAD"); };
  const checkedOn = onMain({ a: "2\n" });
  git(make, "checkout", "-q", "--detach", base); const sha = save({ a: "2\n", b: "x" }); git(make, "push", "-q", "origin", `${sha}:refs/pull/1/head`);
  const car = { number: 1, sha, title: "x", from: "ann/b" }; await fetchCars(here, [car]);
  const { train, changed } = await joinCars(here, { base: checkedOn, cars: [car], at }), said = [];
  assert.deepEqual(changed.get(1).map((c) => c.path), ["b"]);
  const moved = onMain({ a: "1\n" });
  assert.equal(await land(here, train, { go: true, why: () => null, stops: () => null, tell: (l) => said.push(l) }), null);
  assert.match(said.at(-1), /a changed there too/);
  assert.equal(git(here, "ls-remote", far, "refs/heads/main").split("\t")[0], moved);
}));
test("a file that comes out differently on the new main never lands unchecked", () => repo(async ({ here, far, make, base, onMain }) => {
  const lines = (top, low) => `${top}\n${"-\n".repeat(8)}${low}\n`;
  const save = (text) => { writeFileSync(join(make, "s"), text); git(make, "add", "."); git(make, "commit", "-qm", "its own"); return git(make, "rev-parse", "HEAD"); };
  // Main and the pull request both raise the top, and then the pull request takes that back and raises the foot.
  const start = onMain({ s: lines(10, 0) }), checkedOn = onMain({ s: lines(20, 0) });
  git(make, "checkout", "-q", "--detach", start); const early = save(lines(20, 0)), sha = save(lines(10, 15));
  git(make, "push", "-q", "origin", `${sha}:refs/pull/1/head`);
  const car = { number: 1, sha, title: "x", from: "ann/b" }; await fetchCars(here, [car]);
  const { train } = await joinCars(here, { base: checkedOn, cars: [car], at }), said = [];
  assert.equal(git(here, "show", `${train.tip}:s`), lines(20, 15).trim());
  // Then main takes in that early version, which leaves the file as it is there.
  git(make, "checkout", "-q", "--detach", checkedOn); git(make, "merge", "-q", "--no-ff", "-m", "early", early); git(make, "push", "-q", "origin", "HEAD:main");
  const moved = git(make, "rev-parse", "HEAD");
  assert.equal(git(make, "diff", "--name-only", checkedOn, moved), "");
  assert.equal(await land(here, train, { go: true, why: () => null, stops: () => null, tell: (l) => said.push(l) }), null);
  assert.match(said.at(-1), /s changed there too/);
  assert.equal(git(here, "ls-remote", far, "refs/heads/main").split("\t")[0], moved);
}));
test("today's batch leaves out a file that main changed and took back", () => repo(async (r) => {
  // Its checks could have run on the version in between.
  const { one, other, start } = twice(r); other(); const back = r.onMain({ s: git(r.here, "show", `${start}:s`) + "\n" });
  assert.equal(git(r.here, "diff", "--name-only", start, back), "");
  assert.match((await joinMain(r.here, [one], () => null)).out.get(1), /s changed on main too/);
}));
test("when one no longer fits the newest main, nothing lands", () => checked(async ({ main, onMain, said, go }) => {
  const moved = onMain({ "places/us/two/buildings/w2.json": "[]" });
  assert.equal(await go(), null);
  assert.equal(main(), moved);
  assert.match(said.at(-1), /#2 stays out because it doesn't join/);
}));
test("when main moves right before the push, everything is asked again, about the main that it goes onto", () => checked(async ({ here, base, main, onMain, go }) => {
  let asked = 0, moved;
  const onto = [], merged = await go({ why: (c, changed, at) => { onto.push(at); if (++asked === 1) moved = onMain({ "docs/a.md": "x" }); return null; } });
  assert.equal(asked, 4);
  assert.deepEqual(onto, [base, base, moved, moved]);
  assert.equal(git(here, "rev-parse", `${merged.get(1)}^1`), moved);
  assert.equal(main(), merged.get(2));
}));
test("a train gives up when main keeps moving", () => checked(async ({ main, onMain, said, go }) => {
  let n = 0, moved;
  assert.equal(await go({ why: (c) => { if (c.number === 1) moved = onMain({ [`docs/${++n}.md`]: "x" }); return null; } }), null);
  assert.equal(main(), moved);
  assert.match(said.at(-1), /kept moving/);
}));
test("only runs of main's own workflow tell what earlier trains did", () => {
  const run = (event, name) => ({ checkSuite: { branch: name && { name }, workflowRun: { event } } });
  assert.deepEqual([run("push", "main"), run("schedule", "main"), run("pull_request", "main"), run("push", "other"), run("workflow_run", null), {}].map(ours), [true, true, false, false, false, false]);
});
test("a push that lost its answer still counts, and one that GitHub refuses is an error", () => checked(async ({ far, base, main, train, go }) => {
  writeFileSync(join(far, "hooks/pre-receive"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
  await assert.rejects(go(), /push didn't work/);
  assert.equal(main(), base);
  // This one updates main itself and then says no.
  writeFileSync(join(far, "hooks/pre-receive"), `#!/bin/sh\nunset GIT_QUARANTINE_PATH\nread old new ref\necho $new > "$GIT_DIR/refs/heads/main"\nmkdir -p "$GIT_DIR/objects/pack"\ncp -R "$GIT_OBJECT_DIRECTORY"/. "$GIT_DIR/objects/"\nexit 1\n`, { mode: 0o755 });
  assert.deepEqual([...(await go()).keys()], [1, 2]);
  assert.equal(main(), train.tip);
}));
test("when main moves to something inside the train, the push stops", () => checked(async ({ here, far, main, train, said, go }) => {
  const inside = git(here, "rev-parse", `${train.tip}^1`);
  let asked = 0;
  // Git alone would push here, because this version of main is already part of the train.
  const merged = await go({ why: () => { if (++asked === 1) git(here, "push", "-q", far, `${inside}:refs/heads/main`); return null; } });
  assert.equal(merged, null);
  assert.equal(main(), inside);
  assert.match(said.at(-1), /main moved, and #1 stays out/);
}));
test("no answer about main is never a pass", () => {
  let n = 9;
  const of = (conclusion, event = "push", head_branch = "main") => ({ conclusion, event, head_branch, run_number: n-- });
  assert.equal(mainSays([of(null), of("cancelled"), of("failure"), of("success")].reverse()), "failure");
  assert.equal(mainSays([of(null), of("success"), of("failure")]), "success");
  assert.equal(mainSays([of("success", "pull_request"), of("success", "push", "other"), of("skipped")]), undefined);
});
test("ten that passed but keep missing their landing let the others go first", () => {
  const many = Array.from({ length: 11 }, (_, i) => ({ number: i + 1, sha: String(i).padStart(40, "a") })), before = [{ cars: many.slice(0, 10).map(keyOf), result: "passed", at: 0 }];
  assert.equal(nextTrain(many, before).cars[0].number, 11);
});
