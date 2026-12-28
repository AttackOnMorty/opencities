// The three jobs of a merge train, for .github/workflows/auto-merge.yml. The rules are in train.mjs, and docs/reviewing.md explains them.
//   node site/scripts/run-train.mjs compose          joins whatever is ready, and gives the train to the next jobs
//   node site/scripts/run-train.mjs confirm FOLDER   builds the train of TRAIN again in that folder, and refuses unless it is the same one
//   node site/scripts/run-train.mjs land [--go]      asks everything again and says what would go on main. Only --go pushes it
// Everything here runs the code on main. The files of a pull request are only read, and never run.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { TRAIN, OWNER, ask, askAll, broken, label, minutesLeft, push, readOne, readPull, smallOnes, still, thankFor } from "./auto-merge.mjs";
import { must, REPO, run } from "./pull-request.mjs";
import { thank } from "./thank.mjs";
import { alsoChanged, confirm, git, historyOf, joinCars, keyOf, makeTrain, nameOf, readTrain } from "./train.mjs";

const HERE = process.env.GITHUB_RUN_ID ? `https://github.com/${REPO}/actions/runs/${process.env.GITHUB_RUN_ID}` : "", LAND = process.env.TRAINS?.toLowerCase() === "land";
const EVERY = /^\d{1,4}$/.test(process.env.TRAIN_MINUTES ?? "") ? Number(process.env.TRAIN_MINUTES) : 60;
/** Says it in the log and in the summary of the run. */
const say = (words) => { const line = words.replace(/\p{Cc}+/gu, " "); console.log(line); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n`); };
const give = (values) => { for (const [k, v] of Object.entries(values)) if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); };
const newest = async (cwd) => { await git(cwd, "fetch", "-q", "--no-tags", "origin", "+refs/heads/main:refs/remotes/origin/main"); return git(cwd, "rev-parse", "refs/remotes/origin/main"); };

/** Whether main's own workflow ran it. A pull request that changes the workflow can start one of the same name. */
export const ours = (r) => r.checkSuite?.branch?.name === "main" && ["push", "schedule", "workflow_run", "workflow_dispatch"].includes(r.checkSuite.workflowRun?.event);
/** What the trains of the last day did, newest first. Only runs with a train have more than five jobs, so only those are read in full, because every answer counts toward GitHub's limit. */
async function history() {
  const trains = [], runs = [], day = Date.now() - 86_400_000;
  for (let after = "null", left = 50; after && left; left--) {
    const { resource } = await askAll(`resource(url: "https://github.com/${REPO}/actions/workflows/auto-merge.yml") { ... on Workflow { runs(first: 100, after: ${after}) { nodes { createdAt updatedAt checkSuite { id branch { name } workflowRun { event } checkRuns { totalCount } } } pageInfo { hasNextPage endCursor } } } }`);
    if (!resource?.runs) throw new Error("GitHub didn't say what earlier trains did.");
    const recent = resource.runs.nodes.filter((r) => Date.parse(r.createdAt) > day);
    trains.push(...recent.filter((r) => ours(r) && r.checkSuite.checkRuns.totalCount > 5));
    after = recent.length === resource.runs.nodes.length && resource.runs.pageInfo.hasNextPage ? JSON.stringify(resource.runs.pageInfo.endCursor) : null;
  }
  for (let i = 0; i < trains.length; i += 50) {
    const some = trains.slice(i, i + 50), { nodes } = await askAll(`nodes(ids: ${JSON.stringify(some.map((r) => r.checkSuite.id))}) { ... on CheckSuite { checkRuns(first: 20) { nodes { name conclusion steps(first: 12) { nodes { name conclusion } } } } } }`);
    runs.push(...some.map((r, n) => ({ at: Date.parse(r.updatedAt), checks: (nodes[n]?.checkRuns.nodes ?? []).map((c) => ({ ...c, steps: c.steps?.nodes })) })));
  }
  return historyOf(runs);
}
/** The newest clear answer of the checks on main itself, from the runs that only a push to main starts. The very newest commit is usually still being checked, so an older answer counts until then: "success", "failure" or undefined. */
export const mainSays = (runs) => runs.filter((r) => r.head_branch === "main" && r.event === "push" && /^(success|failure)$/.test(r.conclusion)).sort((a, b) => b.run_number - a.run_number)[0]?.conclusion;
const mainWorks = async () => mainSays(JSON.parse(await must("gh", ["api", `repos/${REPO}/actions/workflows/check.yml/runs?branch=main&event=push&per_page=100`])).workflow_runs);

/** Why no train may leave or land now, or null. Every push to main builds the site, so trains keep the owner's limit too. Once the site follows the branch "release", TRAIN_MINUTES can be 0. */
async function mainStops(cwd) {
  const halt = await broken(cwd);
  if (halt) return halt.replace(/\.$/, "");
  const wait = LAND ? await minutesLeft(cwd, Date.now(), EVERY) : 0;
  if (wait) return `main was updated less than ${EVERY} minutes ago, and it has to wait ${wait} more`;
  const main = await mainWorks();
  return main === "success" ? null : main ? "the checks on main itself fail" : "the checks on main gave no answer yet";
}

async function compose(cwd) {
  give({ cars: "" });
  let ready = [];
  for (const number of await smallOnes()) {
    const p = await readOne(number);
    if (p.why) say(`- #${number} waits for a person: ${p.why}`); else ready.push(p);
  }
  if (!ready.length) return say("Nothing is ready, so no train leaves.");
  const stops = await mainStops(cwd);
  if (stops) return say(`No train leaves: ${stops}.`);
  const before = await history();
  // A train that only reports lands nothing, so the same ones would be checked again and again.
  if (!LAND) ready = ready.filter((p) => { const seen = before.find((t) => t.cars.includes(keyOf(p)))?.result === "passed"; if (seen) say(`- #${p.number} passed in its last train, and trains only report for now`); return !seen; });
  const { train, out } = await makeTrain(cwd, { base: await newest(cwd), ready, history: before, at: Math.floor(Date.now() / 1000) });
  for (const [number, why] of out) say(`- #${number} stays out of this train: ${why}`);
  if (!train) return say("Nothing is left, so no train leaves.");
  say(`A train of ${train.cars.length} leaves from ${train.base.slice(0, 12)} as ${train.tip.slice(0, 12)}: ${train.cars.map((c) => `#${c.number}`).join(", ")}`);
  give({ train: JSON.stringify(train), cars: nameOf(train.cars) });
}

/** Puts a checked train on main, or only says that it would. Every rule is asked again right before each push. One that no longer holds stops all of it, because what is left was never checked without it.
 *  When main moved, the same versions join the newest main and land if they still fit (Andy, December 28, 2026). That exact mix is checked on main afterwards, not before, and no train lands while those checks fail.
 *  But when the same file changed on main too, nobody has checked those two edits together, so the next train checks it.
 *  Gives the merge of each number, or null when nothing went in. */
export async function land(cwd, train, { go = false, why = still, warm = async () => {}, stops = mainStops, tell = say } = {}) {
  const first = await confirm(cwd, train);
  const list = train.cars.map((c) => `#${c.number}`).join(", "), later = (reason) => { tell(`Nothing landed: ${reason}. The next train tries again.`); return null; };
  // The files are read first, so that the questions right before the push take a moment.
  await Promise.all(train.cars.map((c) => warm(c)));
  let base = null, tip = null;
  for (let left = 4; ; left--) {
    const main = await newest(cwd);
    // A push can work even when its answer gets lost.
    if (tip && (await run("git", ["merge-base", "--is-ancestor", tip, main], { cwd })).ok) break;
    if (main === base) throw new Error("The push didn't work, and main didn't move.");
    if (!left) return later("main kept moving during the push");
    const joined = main === train.base ? { train, out: new Map(), changed: first } : await joinCars(cwd, { ...train, base: main });
    if (joined.out.size) return later(`main moved, and ${[...joined.out].map(([n, r]) => `#${n} stays out because ${r}`).join(", ")}`);
    // Every file has to be the same as when it was checked. Main can hold it unchanged and still give git another starting point, so the results are compared too.
    const files = [...first.values(), ...joined.changed.values()].flat(), twice = main !== train.base && (await alsoChanged(cwd, train.base, main, files) ?? await alsoChanged(cwd, train.tip, joined.train.tip, files));
    if (twice) return later(`main moved, and ${twice} changed there too`);
    const halt = await stops(cwd);
    if (halt) return later(halt);
    const reasons = (await Promise.all(train.cars.map(async (c) => [c.number, await why(c, joined.changed.get(c.number))]))).filter(([, r]) => r);
    if (reasons.length) return later(reasons.map(([n, r]) => `#${n} has to wait because ${r}`).join(", "));
    const mix = main === train.base ? "exactly as it was checked" : `on ${main.slice(0, 12)}, because main moved. The checks on main will say whether that mix works`;
    if (!go) { tell(`This train would land now as ${joined.train.tip.slice(0, 12)}: ${list}, ${mix}. Trains only report for now, so nothing was pushed.`); return null; }
    base = main; tip = joined.train.tip;
    const r = await push(cwd, main, tip);
    if (r.ok) { tell(`Pushed ${tip.slice(0, 12)} ${mix}.`); break; }
    console.log(`The push didn't work: ${r.out.split("\n")[0]}`);
  }
  const merges = (await git(cwd, "rev-list", "--first-parent", "--reverse", `${base}..${tip}`)).split("\n");
  return new Map(train.cars.map((c, i) => [c.number, merges[i]]));
}

async function finish(cwd, go) {
  const train = readTrain(process.env.TRAIN), merged = await land(cwd, train, { go, warm: (c) => readOne(c.number, (n) => readPull(n, { quick: true })) });
  if (!merged) return;
  say(`A train landed ${train.cars.map((c) => `#${c.number}`).join(", ")} on main with one push.`);
  const note = `${TRAIN} ${HERE}`.trim();
  // A label comes first, because it is what counts how many were taken back. What fails here, `auto-merge.mjs --thanks` does later.
  for (const { number } of train.cars) await label(number);
  for (const { number, sha } of train.cars) {
    const login = (await ask(`pullRequest(number: ${number}) { author { login } }`)).pullRequest.author?.login;
    if (login && login !== OWNER) await thankFor(number, login, merged.get(number), sha, note);
    else console.log(`#${number} ${await thank({ number: String(number), user: login ?? "", own: note, me: "github-actions", cwd })}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [what, folder] = process.argv.slice(2), cwd = process.cwd();
  if (what === "compose") await compose(cwd);
  else if (what === "confirm" && folder) { await confirm(folder, readTrain(process.env.TRAIN)); console.log("It is the same train."); }
  else if (what === "land") await finish(cwd, process.argv.includes("--go") && LAND);
  else throw new Error("Say compose, confirm FOLDER or land.");
}
