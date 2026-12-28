// A train: several pull requests joined to main one after another, checked together, and landed with one push.
// This file holds only the rules. It starts nothing by itself, writes nothing on GitHub and never pushes.
// It handles commits as data: `merge-tree` and `commit-tree` write no files, so nothing from a pull request runs here.
// The ideas come from Andy's own Merge Marshal: a train is bound to exact versions, an unclear answer is never a pass, and a pull request stays out only after failing alone.
import { must, run } from "./pull-request.mjs";

/** The most pull requests in one train. Their numbers and versions have to fit in the name of a check. */
export const MOST = 10;
const SHA = /^[0-9a-f]{40}$/, BOT = "github-actions[bot]", EMAIL = "41898282+github-actions[bot]@users.noreply.github.com";
// Without renames a change lands only in the files that the pull request names. Otherwise git carries it along when main has moved the file, to a place that nobody looked at.
// Settings from the machine could name a program to run, and hooks are programs, so git gets neither.
const PLAIN = { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null", GIT_ATTR_NOSYSTEM: "1", GIT_TERMINAL_PROMPT: "0" };
const args = (a) => ["-c", "core.hooksPath=/dev/null", "-c", "submodule.recurse=false", "-c", "merge.renames=false", "-c", "merge.directoryRenames=false", ...a];
export const git = (cwd, ...a) => must("git", args(a), { cwd, env: PLAIN });

/** Reads a train that another job wrote, and refuses anything unusual. */
export function readTrain(text) {
  const t = JSON.parse(text), sha = (s) => typeof s === "string" && SHA.test(s), whole = (n) => Number.isSafeInteger(n) && n > 0, line = (s) => typeof s === "string" && !/[\0\r\n]/.test(s);
  const good = t && sha(t.base) && sha(t.tip) && whole(t.at) && Array.isArray(t.cars) && t.cars.length > 0 && t.cars.length <= MOST
    && t.cars.every((c) => c && whole(c.number) && sha(c.sha) && line(c.title) && line(c.from))
    && new Set(t.cars.map((c) => c.number)).size === t.cars.length && new Set(t.cars.map((c) => c.sha)).size === t.cars.length;
  if (!good) throw new Error("This isn't a train.");
  return t;
}

/** Gets the newest commit of each pull request. Gives the reason for each that isn't at the version it was read at. */
export async function fetchCars(cwd, cars) {
  const out = new Map();
  for (const { number, sha } of cars) {
    await git(cwd, "fetch", "-q", "--no-tags", "--no-recurse-submodules", "origin", `refs/pull/${number}/head`);
    if (await git(cwd, "rev-parse", "FETCH_HEAD") !== sha) out.set(number, "it has just changed");
  }
  return out;
}

/** What differs between two commits: every path with its new mode. */
export async function changes(cwd, from, to) {
  const parts = (await git(cwd, "diff-tree", "-r", "-z", "--no-renames", from, to)).split("\0").filter(Boolean);
  return parts.flatMap((p, i) => (i % 2 ? [] : [{ mode: p.split(" ")[1], path: parts[i + 1] }]));
}

/** Why what a pull request really changes isn't what the rules looked at, or null: only ordinary files that GitHub lists for it. */
export function odd(changed, files) {
  const c = changed.find((x) => x.mode !== "100644" || !files.includes(x.path));
  return c ? `it would also change ${c.path}, which isn't among its files` : null;
}
/** The first of these files that also changed between two commits, if any. */
export async function alsoChanged(cwd, from, to, changed) {
  const there = new Set((await changes(cwd, from, to)).map((c) => c.path));
  return changed.find((c) => there.has(c.path))?.path;
}
/** The first of these files that anything on main ever changed and this version doesn't have, if any, even when it was taken back since. Its checks could have run in between. */
export async function everChanged(cwd, sha, main, changed) {
  for (const { path } of changed) if (await git(cwd, "--literal-pathspecs", "rev-list", "--full-history", "-n", "1", `${sha}..${main}`, "--", path)) return path;
}

/** What joining a pull request would change that isn't its own, or an empty list. `base` is main before anything was joined. A change that it made and took back shows in no list, and once another pull request brought that change along, it could undo the same change on main. */
export async function strays(cwd, base, tip, tree, sha) {
  const own = new Set((await changes(cwd, await git(cwd, "merge-base", base, sha), sha)).map((c) => c.path));
  return (await changes(cwd, tip, tree)).map((c) => c.path).filter((p) => !own.has(p));
}

/** Joins them to `base` in order, with one merge commit each, so the contributors page and the certificates find every one. One that doesn't fit stays out, and the rest go on. The same base, pull requests and time always give the same commit, so another job can build it again and compare. One with `files`, as GitHub lists them, may change only those. */
export async function joinCars(cwd, { base, cars, at }) {
  const joined = [], out = new Map(), changed = new Map();
  let tip = base;
  for (const car of cars) {
    const { number, sha, title, from, files } = car;
    const r = await run("git", args(["merge-tree", "--write-tree", tip, sha]), { cwd, env: PLAIN });
    const tree = r.said.split("\n")[0];
    // Git also ends with 1 when a commit is missing. Only a real conflict comes with a tree.
    if (r.code === 1 && SHA.test(tree)) { out.set(number, "it doesn't join main and the others cleanly"); continue; }
    if (!r.ok || !SHA.test(tree)) throw new Error(`#${number} couldn't be joined: ${r.out.split("\n").at(-1)}`);
    const now = await changes(cwd, tip, tree);
    if (!now.length) { out.set(number, "it changes nothing on main"); continue; }
    if (now.some((c) => c.path.startsWith(".github/"))) { out.set(number, "it changes .github, so a person has to merge it"); continue; }
    if (now.some((c) => c.mode === "160000")) { out.set(number, "it adds another repository"); continue; }
    const [stray] = await strays(cwd, base, tip, tree, sha);
    if (stray) { out.set(number, `it would also change ${stray}, which isn't among its files`); continue; }
    // Landing would refuse it, so it mustn't hold up the others in every train.
    const more = files && odd(now, files);
    if (more) { out.set(number, more); continue; }
    const date = `${at} +0000`, env = { ...PLAIN, GIT_AUTHOR_NAME: BOT, GIT_AUTHOR_EMAIL: EMAIL, GIT_AUTHOR_DATE: date, GIT_COMMITTER_NAME: BOT, GIT_COMMITTER_EMAIL: EMAIL, GIT_COMMITTER_DATE: date };
    tip = await must("git", args(["commit-tree", tree, "-p", tip, "-p", sha, "-m", `Merge pull request #${number} from ${from}`, "-m", title]), { cwd, env });
    joined.push({ number, sha, title, from });
    changed.set(number, now);
  }
  return { train: joined.length ? { base, tip, at, cars: joined } : null, out, changed };
}

/** Builds a train again from its pull requests, and refuses unless it is the very same commit. Gives what each one changes. */
export async function confirm(cwd, train) {
  await git(cwd, "cat-file", "-e", `${train.base}^{commit}`);
  for (const [number, why] of await fetchCars(cwd, train.cars)) throw new Error(`#${number} left the train: ${why}`);
  const { train: again, out, changed } = await joinCars(cwd, train);
  for (const [number, why] of out) throw new Error(`#${number} left the train: ${why}`);
  if (again.tip !== train.tip) throw new Error(`This isn't the same train: ${again.tip} instead of ${train.tip}`);
  return changed;
}

/** A pull request at one version, short enough for the name of a check. A new version has a new key, so what happened to the old one no longer counts. */
export const keyOf = ({ number, sha }) => `#${number}@${sha.slice(0, 12)}`;
export const PARTS = ["places", "tests", "build"], STEP = "Check the train";
export const nameOf = (cars) => cars.map(keyOf).join(" ");
/** What earlier trains did, newest first, from the names and answers of their checks on GitHub. Each run has its `checks` and the time it ended, `at`. Only a finished check that said no counts as failed, and only three that ran and said yes as passed. Everything else is unclear. */
export function historyOf(runs) {
  return runs.flatMap(({ checks, at }) => {
    const parts = checks.flatMap((c) => { const m = /^(\w+) of ((?:#\d+@[0-9a-f]{12} ?)+)$/.exec(c.name); return m && PARTS.includes(m[1]) ? [{ part: m[1], cars: m[2].trim(), c }] : []; });
    if (!parts.length || parts.some((p) => p.cars !== parts[0].cars)) return [];
    const says = (c, answer) => c.conclusion === answer && c.steps?.some((s) => s.name === STEP && s.conclusion === answer);
    const failed = parts.some(({ c }) => says(c, "FAILURE"));
    const passed = PARTS.every((name) => { const all = parts.filter((p) => p.part === name); return all.length === 1 && says(all[0].c, "SUCCESS"); });
    return [{ cars: parts[0].cars.split(" "), result: failed ? "failed" : passed ? "passed" : "unclear", at }];
  });
}

/** Who goes next. `ready` is in the order they came, and `history` is newest first.
 *  Those that weren't in a failed train go together, first come first served. In between, a failed train is tried again by halves, until one fails alone. Only that one stays out, and only after two tries, because main itself can be broken for a moment. One without a clear answer three times only rests for an hour. */
export function nextTrain(ready, history, now = Date.now()) {
  const out = new Map(), alone = (key, result) => history.filter((t) => t.result === result && t.cars.length === 1 && t.cars[0] === key);
  const left = ready.filter((p) => {
    const unclear = alone(keyOf(p), "unclear"), why = alone(keyOf(p), "failed").length >= 2 ? "its checks failed twice when it was alone" : unclear.length >= 3 && !(now - unclear[0].at > 3600_000) ? "its checks gave no clear answer three times, so it rests for an hour" : null;
    if (why) out.set(p.number, why);
    return !why;
  });
  // The last train that each was in. A pass clears it.
  const last = new Map(left.map((p) => [keyOf(p), history.find((t) => t.cars.includes(keyOf(p)))]));
  const suspect = (p) => { const t = last.get(keyOf(p)); return Boolean(t && t.result !== "passed"); };
  // Those that passed but didn't land go after the ones that haven't had a train yet, so ten that keep missing it never hold up the rest.
  const fresh = left.filter((p) => !suspect(p)).sort((a, b) => Boolean(last.get(keyOf(a))) - Boolean(last.get(keyOf(b)))), suspects = left.filter(suspect);
  // They take turns, so neither waits for the other forever. The last train was a second try when one in it had gone wrong before that.
  const again = history[0]?.cars.some((k) => { const before = history.slice(1).find((t) => t.cars.includes(k)); return before && before.result !== "passed"; });
  const turn = suspects.length && (!fresh.length || (!again && suspects.some((p) => !history[0]?.cars.includes(keyOf(p)))));
  if (!turn) return { cars: fresh.slice(0, MOST), out };
  // The suspects that waited longest go first.
  const seen = (p) => history.indexOf(last.get(keyOf(p))), oldest = Math.max(...suspects.map(seen)), group = suspects.filter((p) => seen(p) === oldest);
  return { cars: group.slice(0, Math.ceil(group.length / 2)), out };
}
/** The next train on this main, or null. When none of a group fits, the others get their turn, so one that keeps conflicting never holds them up. */
export async function makeTrain(cwd, { base, ready, history, at }) {
  const out = new Map();
  for (let left = ready; left.length;) {
    const next = nextTrain(left, history, at * 1000);
    for (const [number, why] of next.out) out.set(number, why);
    if (!next.cars.length) break;
    const changed = await fetchCars(cwd, next.cars), made = await joinCars(cwd, { base, at, cars: next.cars.filter((c) => !changed.has(c.number)) });
    for (const [number, why] of [...changed, ...made.out]) out.set(number, why);
    if (made.train) return { train: made.train, out };
    left = left.filter((p) => !out.has(p.number));
  }
  return { train: null, out };
}
