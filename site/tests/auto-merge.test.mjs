import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { joinMain, minutesLeft, ownReview, ownRuns, readOne, reasonFor, broken, landed, onlyMissing, still, stopped, toThank } from "../scripts/auto-merge.mjs";

const file = (path, more) => ({ path, change: "ADDED", mode: "100644", text: "{}", ...more });
const good = { draft: false, conflicts: false, labels: [], touched: undefined, review: "SUCCESS", checks: ["places", "tests", "build"].map((name) => ({ name, app: "github-actions", from: "pull_request /william-wei-zhu/opencities/actions/workflows/check.yml", result: "SUCCESS" })), files: [file("places/pl/krakow/buildings/w1.json"), file("places/pl/krakow/SOURCES.md", { change: "MODIFIED", text: "Sources" })] };
const why = (more) => reasonFor({ ...good, ...more });

test("a small change to one place goes in by itself", () => assert.equal(why({}), null));
test("code, maps, facts, models and other places wait for a person", () => {
  for (const path of ["package.json", ".github/workflows/check.yml", "places/pl/krakow/scene.json", "places/pl/krakow/facts.json", "places/pl/krakow/place.json", "places/pl/krakow/models/tower.json", "places/pl/krakow/buildings/../../../../x.json", "site/scripts/art/x.mjs"]) assert.match(why({ files: [...good.files, file(path)] }), /it changes/, path);
  assert.match(why({ files: [file("places/pl/krakow/buildings/w1.json"), file("places/pl/warsaw/buildings/w2.json")] }), /more than one place/);
});
test("links, programs, deleted and large files wait for a person", () => {
  for (const more of [{ mode: "120000" }, { mode: "100755" }, { change: "DELETED" }, { change: "RENAMED" }]) assert.match(why({ files: [file("places/pl/krakow/buildings/w1.json", more)] }), /deletes or renames/);
  assert.match(why({ files: [file("places/pl/krakow/buildings/w1.json", { text: JSON.stringify("x".repeat(2_000_001)) })] }), /large/);
  assert.match(why({ files: Array.from({ length: 41 }, (_, i) => file(`places/pl/krakow/buildings/w${i}.json`)) }), /41 files/);
  assert.match(why({ files: [] }), /0 files/);
});
test("closed maps and private details wait for a person", () => {
  const says = (data) => why({ files: [file("places/pl/krakow/buildings/w1.json", { text: JSON.stringify(data) })] });
  assert.match(says({ notes: "From https://www.google.com/maps/x" }), /closed map/);
  assert.match(says({ name: "+48 501 234 567" }), /phone number/);
  assert.match(says({ notes: "me@example.org" }), /email/);
  assert.match(says({ notes: "A private home" }), /private home/);
  assert.equal(says({ name: "Sydney Opera House", notes: "Home of the opera" }), null);
  assert.match(why({ files: [file("places/pl/krakow/buildings/w1.json", { text: "{" })] }), /can't be read/);
});
test("every check has to pass, and only GitHub's own count", () => {
  assert.match(why({ checks: [] }), /hasn't passed/);
  assert.match(why({ checks: good.checks.map((c) => (c.name === "tests" ? { ...c, result: "FAILURE" } : c)) }), /"tests"/);
  assert.match(why({ checks: good.checks.map((c) => ({ ...c, app: "somebody-else" })) }), /hasn't passed/);
  assert.match(why({ checks: good.checks.map((c) => ({ ...c, from: "push /william-wei-zhu/opencities/actions/workflows/check.yml" })) }), /hasn't passed/);
  // Another pull request can have the same version, and its pass says nothing about this one.
  for (const result of [null, "FAILURE"]) assert.match(why({ checks: [...good.checks, { ...good.checks[1], result }] }), /"tests"/);
});
test("Claude has to pass it too", () => {
  assert.match(why({ review: "FAILURE" }), /found something/);
  for (const review of [undefined, "PENDING", "ERROR"]) assert.match(why({ review }), /hasn't passed it/);
});
test("drafts, held ones and ones that a person started wait", () => {
  assert.match(why({ draft: true }), /draft/);
  assert.match(why({ labels: ["hold"] }), /hold/);
  assert.match(why({ touched: "Grimnoth" }), /Grimnoth/);
  assert.match(why({ conflicts: true }), /cleanly/);
});
test("only open ones for main go in", () => { assert.match(why({ state: "CLOSED" }), /open/); assert.match(why({ base: "other" }), /main/); });
test("everything is asked again right before the push", async () => {
  const pull = { number: 1, sha: "a" }, says = (now, changed = [{ path: "a.json", mode: "100644" }]) => still(pull, changed, async () => ({ files: ["a.json"], ...now }));
  assert.equal(await says({ sha: "a", why: null }), null);
  assert.match(await says({ sha: "a", why: "Claude hasn't passed it" }), /Claude/);
  assert.match(await says({ sha: "b", why: null }), /changed/);
  // What joining it changes has to be in the list that the rules looked at.
  for (const more of [{ path: "b.json", mode: "100644" }, { path: "a.json", mode: "000000" }, { path: "a.json", mode: "120000" }]) assert.match(await says({ sha: "a", why: null }, [{ path: "a.json", mode: "100644" }, more]), /isn't among its files/);
  assert.match(await still(pull, [], async () => { throw new Error("HTTP 502"); }), /502/);
});
test("two mistakes stop everything", () => {
  assert.equal(stopped([["taken-back"], [], ["merged-by-itself", "taken-back"]]), true);
  assert.equal(stopped([["taken-back"], ...Array(9).fill([]), ["taken-back"]]), false);
});
test("people are thanked once, and not for what was taken back", () => {
  const p = (number, more = {}) => ({ number, author: { login: "ann" }, mergeCommit: { oid: `c${number}` }, labels: { nodes: [{ name: "merged-by-itself" }] }, comments: { nodes: [] }, ...more }), by = (login, body) => ({ comments: { nodes: [{ author: { login }, body }] } }), link = "https://opencities.dev/contributors/ann/";
  const list = [p(1), p(2), p(3, by("will", `Yours: ${link}3`)), p(4, by("github-actions", `Yours: ${link}4`)), p(5, by("ann", `Is it ${link}5?`)), p(6, { labels: { nodes: [{ name: "taken-back" }] } }), p(7, { author: null }), p(8, { author: { login: "william-wei-zhu" } })];
  assert.deepEqual(toThank(list).map((x) => x.number), [1, 2, 5]);
});
test("a batch goes in with one push, never forces, and leaves out another commit or a conflict", async () => {
  const at = mkdtempSync(join(tmpdir(), "auto-merge-test-")), far = join(at, "far.git"), here = join(at, "here");
  const git = (cwd, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.org", ...a], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const save = (name, text) => { writeFileSync(join(here, name), text); git(here, "add", "."); git(here, "commit", "-qm", name); return git(here, "rev-parse", "HEAD"); };
  try {
    git(at, "init", "-q", "--bare", "-b", "main", far); git(at, "init", "-q", "-b", "main", here); git(here, "remote", "add", "origin", far);
    const first = save("a", "1"); git(here, "push", "-q", "origin", "main");
    const pull = save("b", "2"); git(here, "push", "-q", "origin", `${pull}:refs/pull/1/head`);
    git(here, "checkout", "-q", "-B", "main", first); const clash = save("a", "3"); git(here, "push", "-q", "origin", `${clash}:refs/pull/2/head`);
    git(here, "checkout", "-q", "-B", "main", first); const newer = save("a", "4"); git(here, "push", "-q", "origin", "main");
    git(here, "checkout", "-q", "-B", "main", first); const third = save("c", "5"); git(here, "push", "-q", "origin", `${third}:refs/pull/3/head`);
    assert.equal(await minutesLeft(here), 0);
    const none = await joinMain(here, [{ number: 1, sha: first, title: "x" }, { number: 2, sha: clash, title: "x" }], () => null);
    assert.deepEqual([none.merged.size, none.out.get(1), none.out.get(2)], [0, "it has just changed", "it doesn't join main cleanly"]);
    assert.equal(git(far, "rev-parse", "main"), newer);
    writeFileSync(join(far, "hooks/post-receive"), "#!/bin/sh\necho push >> pushes\n", { mode: 0o755 });
    const held = await joinMain(here, [{ number: 1, sha: pull, title: "x" }], () => "Claude hasn't passed it");
    assert.deepEqual([held.merged.size, held.out.get(1)], [0, "Claude hasn't passed it"]);
    const { merged, out } = await joinMain(here, [{ number: 1, sha: pull, title: "Add b" }, { number: 2, sha: clash, title: "x" }, { number: 3, sha: third, title: "Add c" }], () => null);
    assert.deepEqual([[...merged.keys()], [...out.keys()]], [[1, 3], [2]]);
    assert.equal(git(far, "rev-parse", "main"), merged.get(3));
    assert.equal(git(far, "log", "-1", "--format=%P|%s", "main"), `${merged.get(1)} ${third}|Merge pull request #3: Add c`);
    assert.equal(git(far, "log", "-1", "--format=%P|%s", merged.get(1)), `${newer} ${pull}|Merge pull request #1: Add b`);
    assert.equal(["a", "b", "c"].map((f) => git(far, "show", `main:${f}`)).join(""), "425");
    assert.equal(readFileSync(join(far, "pushes"), "utf8"), "push\n");
    const say = (labels) => (list) => list.map((n) => ({ number: n, state: "MERGED", mergedAt: new Date().toISOString(), mergeCommit: { oid: merged.get(n) }, labels: { nodes: (labels[n] ?? []).map((name) => ({ name })) } }));
    // Main itself says which were the last, so nobody needs the label "merged-by-itself" to be counted.
    assert.equal(await broken(here, say({ 1: ["taken-back"] })), false);
    assert.match(await broken(here, say({ 1: ["taken-back"], 3: ["taken-back"] })), /^Stopped/);
    await assert.rejects(broken(here, () => [null, null]), /didn't say/);
    // Someone who merges main into a branch and pushes that swaps the parents, and a commit that only looks like a landing doesn't count.
    const both = say({ 1: ["taken-back"], 3: ["taken-back"] });
    git(here, "checkout", "-q", "-B", "main", third); git(here, "merge", "-q", "--no-edit", merged.get(3));
    git(here, "-c", "user.name=github-actions[bot]", "commit", "-q", "--allow-empty", "-m", "Merge pull request #1: again"); git(here, "push", "-q", "origin", "main");
    assert.deepEqual((await landed(here, "", { read: both })).map((p) => p.number), [3, 1]);
    assert.match(await broken(here, both), /^Stopped/);
    // A number that no pull request has never stops it.
    git(here, "-c", "user.name=github-actions[bot]", "commit", "-q", "--allow-empty", "-m", "Merge pull request #99999999 from a/b"); git(here, "push", "-q", "origin", "main");
    assert.deepEqual((await landed(here, "", { read: (list) => list.map((n) => (n === 99999999 ? { number: n, state: "MISSING" } : both([n])[0])) })).map((p) => p.number), [3, 1]);
    // GitHub's time of the merge counts, and one it hasn't recorded yet stops everything.
    const left = (now, every = 60) => minutesLeft(here, now, every, say({})), soon = await left();
    assert.ok(soon >= 59 && soon <= 60); assert.equal(await left(undefined, 0), 0);
    await assert.rejects(broken(here, (list) => say({})(list).map((p) => (p.number === 3 ? { ...p, state: "OPEN", mergeCommit: null } : p))), /hasn't recorded/);
    assert.equal(await left(Date.now() + 61 * 60_000), 0);
  } finally { rmSync(at, { recursive: true, force: true }); }
});

test("checks count only when they ran for this very pull request", async () => {
  const pr = { number: 1, createdAt: "2026-12-28T10:00:00Z", headRefOid: "a", headRefName: "b", headRepository: { nameWithOwner: "ann/opencities" }, timelineItems: { totalCount: 4, filteredCount: 0 } }, r = { created_at: "2026-12-28T10:00:05Z", head_sha: "a", head_branch: "b", head_repository: { full_name: "ann/opencities" }, status: "completed", conclusion: "success" };
  const use = (more) => ({ number: 1, headRefOid: "a", updatedAt: "2026-12-28T10:00:00Z", baseRefName: "main", headRepository: { nameWithOwner: "ann/opencities" }, timelineItems: { filteredCount: 0 }, ...more });
  const says = (runs, total = runs.length, from = pr, uses = [use()], count = uses.length) => ownRuns(from, async () => ({ total_count: total, workflow_runs: runs }), async () => ({ totalCount: count, nodes: uses }));
  assert.equal(await says([r]), null);
  for (const runs of [[], [{ ...r, head_branch: "c" }], [{ ...r, head_repository: { full_name: "bob/opencities" } }], [{ ...r, head_repository: null }], [r, { ...r, status: "in_progress", conclusion: null }], [r, { ...r, conclusion: "failure" }]]) assert.match(await says(runs), /own checks/);
  assert.match(await says([r], 101), /too many/);
  assert.match(await says([r], 1, { ...pr, headRepository: null }), /own checks/);
  // Against another branch the checks compare it with other files.
  for (const other of [use({ baseRefName: "next" }), use({ timelineItems: { filteredCount: 1 } }), use({ timelineItems: undefined })]) assert.match(await says([r], 1, pr, [use(), other]), /also meant for another/);
  // A closed one with the same version may have had its checks in the same second.
  assert.match(await says([r], 1, pr, [use(), use({ number: 2 })]), /had this version too/);
  assert.equal(await says([r], 1, pr, [use(), use({ number: 2, headRefOid: "z" })]), null);
  const old = { baseRefName: "next", updatedAt: "2026-12-28T09:59:59Z" };
  for (const other of [use(old), use({ baseRefName: "next", headRepository: { nameWithOwner: "bob/opencities" } })]) assert.equal(await says([r], 1, pr, [use(), other]), null);
  assert.equal(await says([r], 1, pr, [use(), use(old)], 300), null);
  for (const [uses, count] of [[[], 0], [[use()], 2]]) assert.match(await says([r], 1, pr, uses, count), /doesn't say/);
  assert.match(await says([{ ...r, created_at: "2026-12-28T09:59:59Z" }]), /before it was opened/);
  for (const timelineItems of [{ filteredCount: 1 }, { totalCount: 0 }, undefined]) assert.match(await says([r], 1, { ...pr, timelineItems }), /another branch before/);
});
test("Claude's yes counts only for this pull request, and when no other review overlapped", async () => {
  const s = (state, minute, more) => ({ context: "claude-review", state, description: state === "pending" ? "Claude is reading it" : "x", creator: { login: "github-actions[bot]" }, target_url: "https://github.com/william-wei-zhu/opencities/pull/7#review-b", created_at: new Date(minute * 60_000).toISOString(), ...more });
  const says = (...list) => ownReview({ number: 7, headRefOid: "a" }, async () => list), yes = s("success", 60), start = s("pending", 58);
  assert.equal(await says(yes, start), null);
  assert.equal(await says({ ...yes, context: "Vercel", state: "failure" }, yes, start, s("failure", 40), s("pending", 38)), null);
  assert.equal(await says(yes, start, s("pending", 20)), null, "one that stopped long ago");
  for (const list of [[yes, start, s("pending", 57)], [yes, s("failure", 59), start], [yes]]) assert.match(await says(...list), /overlapped/);
  assert.match(await says(yes, { ...start, target_url: start.target_url.replace("-b", "-c") }), /overlapped/, "a late yes of an older review");
  for (const target_url of [null, "https://github.com/william-wei-zhu/opencities/pull/7", "https://github.com/william-wei-zhu/opencities/pull/8#review-b", "https://github.com/william-wei-zhu/opencities/pull/70#review-b"]) assert.match(await says({ ...yes, target_url }, start), /about this pull request/);
  for (const list of [[], [start, yes], [{ ...yes, creator: { login: "ann" } }, start]]) assert.match(await says(...list), /hasn't passed/);
});
test("no answer about one pull request doesn't stop the others", async () => assert.deepEqual(await readOne(7, async () => { throw new Error("busy"); }), { number: 7, why: "GitHub couldn't say enough about it: busy" }));
test("only a number that doesn't exist is left out of an answer, never an error", () => {
  const gone = { type: "NOT_FOUND", path: ["repository", "p9"] }, say = (errors, repository = { p1: { number: 1 }, p9: null }) => onlyMissing(JSON.stringify({ data: { repository }, errors }));
  assert.deepEqual(say([gone]), { repository: { p1: { number: 1 }, p9: null } });
  assert.deepEqual([say([]), say(undefined), say([gone, { type: "RATE_LIMITED" }]), say([{ ...gone, path: ["repository"] }]), say([gone], null), say([gone], { p9: { number: 9 } }), onlyMissing("<html>")], Array(7).fill(null));
});
