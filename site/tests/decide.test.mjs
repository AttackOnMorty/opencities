import assert from "node:assert/strict";
import test from "node:test";
import { ask } from "../src/lib/ask.ts";
import { BATCH, batchOf, closedSince, doesOf, saidOf, submit, undo, undoOf } from "../src/lib/decide.ts";
import { clearedBy, mergersOf, objection } from "../scripts/auto-merge.mjs";
import { answers, keptOf, MARKER, restore } from "../src/lib/decisions.ts";

const PR = "https://github.com/william-wei-zhu/opencities/pull", MAIN = "d".repeat(40), START = Date.parse("2026-12-30T10:00:00Z");
const GUIDE = "## Who can merge\n\n| Who | What |\n| --- | --- |\n| **Andy** (`andyszy`), **William** (`william-wei-zhu`) | Everything |\n| **Mia** (`mia`) | Cities and parks |\n\n## Next\n", PEOPLE = mergersOf(GUIDE);
const headOf = (n) => String(n).padStart(40, "a"), all = (nodes) => ({ totalCount: nodes.length, nodes }), iso = (at) => new Date(at).toISOString();
const checks = (result = "SUCCESS") => ["places", "tests", "build"].map((name) => ({ __typename: "CheckRun", name, status: "COMPLETED", conclusion: result, completedAt: iso(START - 9e6), checkSuite: { app: { slug: "github-actions" }, workflowRun: { workflow: { name: "Check" } } } }));
const claude = (n, state, description) => ({ __typename: "StatusContext", context: "claude-review", state, description, targetUrl: `${PR}/${n}#review-r1`, createdAt: iso(START - 8e6), creator: { __typename: "Bot", login: "github-actions" } });

/** A GitHub with these pull requests. It answers every question with all that it has, carries out what is written, and its clock goes on by itself. */
function hub(pulls, { me = "andyszy", main = [MAIN], before = () => {}, refuse = () => 0 } = {}) {
  const at = { now: START + 60_000 }, wrote = [], state = new Map(pulls.map((p) => [p.number, { state: "OPEN", author: "ana", files: ["site/src/lib/a.ts"], labels: [], comments: [], reviews: [], assigned: [], checks: checks(), claude: ["SUCCESS", "Nothing found"], mark: null, head: headOf(p.number), body: "", branch: "work", mergeable: "MERGEABLE", ...p }]));
  const word = (login, more) => ({ author: { __typename: "User", login }, editor: null, authorAssociation: PEOPLE.has(login) ? "MEMBER" : "NONE", lastEditedAt: null, ...more });
  const say = (n, login, body) => { const at0 = iso(at.now), c = word(login, { id: `c${wrote.length}`, body, url: `${PR}/${n}#issuecomment-${wrote.length}`, createdAt: at0, updatedAt: at0 }); state.get(n).comments.push(c); return c; };
  const shape = (s) => {
    const c = claude(s.number, ...s.claude), status = { mark: s.mark, claude: c, context: s.mark };
    return { number: s.number, headRefOid: s.head, isDraft: !!s.draft, mergeable: s.mergeable, author: { login: s.author }, labels: all(s.labels.map((name) => ({ name }))), assignees: all(s.assigned.map((login) => ({ login }))), reviewRequests: all([]), reviews: all(s.reviews), comments: all(s.comments),
      commits: { nodes: [{ commit: { committedDate: iso(START - 1e7), status, statusCheckRollup: { contexts: { nodes: [...s.checks, c] } } } }] }, state: s.state, baseRefName: s.base ?? "main", headRefName: s.branch, body: s.body, tags: all(s.labels.map((name) => ({ name }))), said: { ...all(s.comments), ...s.said }, judged: { ...all(s.reviews), ...s.judged }, shut: { nodes: s.shut ? [{ actor: { login: s.shut } }] : [] },
      changed: s.changed ?? all(s.files.map((path) => ({ path, changeType: "MODIFIED" }))), newest: { nodes: [{ commit: { oid: s.head, status, statusCheckRollup: { contexts: { totalCount: 4 } } } }] } };
  };
  let looks = 0;
  const tools = {
    me, id: 7, now: () => at.now, wait: async (ms) => { at.now += ms; },
    files: async (n, page) => state.get(n).files.slice((page - 1) * 100, page * 100).map((f) => (typeof f === "string" ? { filename: f } : { filename: f.to, previous_filename: f.from })),
    ask: async (query) => {
      at.now += 300;
      if (query.includes("pageInfo")) { const nodes = [...state.values()].filter((s) => s.state === "OPEN").map((s) => ({ number: s.number, headRefOid: s.head })); return { repository: { pullRequests: { ...all(nodes), pageInfo: { hasNextPage: false } } } }; }
      before(++looks, state, { say, at });
      return { repository: { main: { target: { history: { nodes: main.map((oid) => ({ oid })) } } }, page: { text: GUIDE }, ...Object.fromEntries([...query.matchAll(/p(\d+): pullRequest/g)].map(([, n]) => [`p${n}`, state.has(+n) ? shape(structuredClone(state.get(+n))) : null])) }, user: { databaseId: 7 } };
    },
    write: async (method, path, body) => {
      const no = refuse(method, path, body);
      if (no && no !== "lost") return { ok: false, status: no };
      wrote.push(`${method} ${path} ${body.body ?? body.state}`);
      const n = +/(?:issues|pulls)\/(\d+)/.exec(path)?.[1], s = state.get(n);
      let url;
      if (path.endsWith("/comments")) url = say(n, me, body.body).url;
      else if (path.endsWith("/reviews")) { url = `${PR}/${n}#pullrequestreview-1`; s.reviews.push(word(me, { state: "CHANGES_REQUESTED", body: body.body, url, submittedAt: iso(at.now), commit: { oid: body.commit_id } })); }
      else if (path.startsWith("statuses/")) for (const p of state.values()) { if (p.head === path.slice(9)) p.mark = { context: body.context, state: body.state.toUpperCase(), description: body.description, targetUrl: body.target_url, createdAt: iso(at.now), creator: { __typename: "User", login: me } }; }
      else { s.state = body.state.toUpperCase(); if (s.state === "CLOSED") s.shut = me; }
      if (no === "lost") throw new Error("timeout");
      return { ok: true, status: 201, url };
    },
  };
  /** What a train would say about a mark on this pull request now. */
  const train = (n) => { const s = state.get(n), by = clearedBy(s.mark, { number: n, author: s.author, files: s.files }, PEOPLE); return by ? objection({ author: s.author, comments: s.comments, reviews: s.reviews }, by) ?? "takes it" : "no mark"; };
  return { tools, state, wrote, at, train };
}
const said = (number, choice = "Go", more = {}) => ({ number, sha: headOf(number), head: headOf(number), read: iso(START), main: MAIN, card: "", choice, note: "", settled: [], ...more });
async function send(h, decisions, more = {}) {
  const got = [];
  await submit({ dry: false, decisions, ...more }, h.tools, (a) => got.push(a));
  assert.equal(new Set(got.map((a) => a.number)).size, decisions.length, "one answer for each"); assert.equal(got.length, decisions.length);
  return Object.fromEntries(got.map(({ number, ...a }) => [number, a]));
}
const card = (number, more = {}) => ({ author: { __typename: "User", login: "william-wei-zhu" }, editor: null, authorAssociation: "OWNER", lastEditedAt: null, id: "k", url: `${PR}/${number}#issuecomment-9`, createdAt: iso(START - 5e6), updatedAt: iso(START - 5e6), body: `${MARKER}\n**OpenCities decision card** for /dev/queue\n\n\`\`\`json\n${JSON.stringify({ sha: headOf(number), kind: "engine", summary: "Remembers roofs.", evidence: [], risk: "Memory.", recommendation: "Go", options: ["Go", "Not yet", "No"], ...more })}\n\`\`\`\n` });
const cardKey = (number) => `${PR}/${number}#issuecomment-9@${iso(START - 5e6)}`;

test("each choice is carried out on GitHub in the person's own name, and a merge train takes the Go", async () => {
  const h = hub([{ number: 1 }, { number: 2 }, { number: 3 }, { number: 4 }]);
  const got = await send(h, [said(1), said(2, "Not yet", { note: "Measure it on a phone.\r\nThen again." }), said(3, "No", { note: "We have one." }), said(4, "Go", { note: "Lovely." })]);
  assert.deepEqual([got[1].ok, got[2].ok, got[3].ok, got[4].ok], ["train", "author", "closed", "train"]);
  assert.deepEqual(h.wrote, ["POST pulls/2/reviews Measure it on a phone.\nThen again.", `POST statuses/${headOf(2)} pending`, "POST issues/3/comments We have one.", "PATCH pulls/3 closed", "POST issues/4/comments Lovely.", `POST statuses/${headOf(1)} success`, `POST statuses/${headOf(4)} success`]);
  assert.equal(h.train(1), "takes it"); assert.equal(h.train(4), "takes it", "a note with a Go doesn't hold it back");
  assert.equal(h.state.get(1).mark.description, `#1 cleared by andyszy for the next merge train, read on main ${"d".repeat(12)}`);
  assert.match(got[2].url, /pullrequestreview/); assert.equal(h.state.get(2).reviews[0].commit.oid, headOf(2));
});

test("sending the same again writes nothing twice", async () => {
  const h = hub([{ number: 1 }, { number: 2 }, { number: 3 }]), what = [said(1, "Go", { note: "Lovely." }), said(2, "Not yet", { note: "Measure it." }), said(3, "No", { note: "We have one." })];
  await send(h, what);
  const before = h.wrote.length, got = await send(h, what);
  assert.equal(h.wrote.length, before);
  assert.deepEqual([got[1].ok, got[2].ok, got[3].why], ["train", "author", "closed"]);
  // An answer that got lost halfway: the note is there, the mark isn't.
  h.state.get(1).mark = null;
  assert.equal((await send(h, [what[0]]))[1].ok, "train");
  assert.deepEqual(h.wrote.slice(before), [`POST statuses/${headOf(1)} success`]); assert.equal(h.train(1), "takes it");
});

test("a dry run says what can't be sent, and writes nothing", async () => {
  const cases = {
    moved: { head: "b".repeat(40) }, closed: { state: "CLOSED" }, merged: { state: "MERGED" }, draft: { draft: true }, hold: { labels: ["hold"] }, conflicts: { mergeable: "CONFLICTING" }, checks: { checks: checks("FAILURE") }, claude: { claude: ["FAILURE", "Found something"] }, waiting: { claude: ["PENDING", "Claude is reading it"] },
    github: { files: [".github/workflows/check.yml"] }, assigned: { assigned: ["mia"] }, card: { comments: [card(11)] },
  };
  const list = Object.values(cases).map((c, i) => ({ number: i + 1, ...c, ...(c.comments && { comments: [card(i + 1)] }) }));
  for (let i = 0; i < list.length; i += BATCH) {
    const h = hub(list), got = await send(h, list.slice(i, i + BATCH).map((p) => said(p.number)), { dry: true });
    for (const p of list.slice(i, i + BATCH)) assert.equal(got[p.number].why, Object.keys(cases)[p.number - 1]);
    assert.deepEqual(h.wrote, []);
  }
  const look = hub([{ number: 1, branch: "take-back/7" }, { number: 2, body: "<!-- take-back 7 -->" }, { number: 3, base: "release" }, { number: 4, changed: { totalCount: 101, nodes: [] } }, { number: 5 }]);
  const got = await send(look, [1, 2, 3, 4, 5].map((n) => said(n)), { dry: true });
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => got[n].why ?? got[n].ok), ["look", "look", "look", "look", "ready"]);
  const twins = hub([{ number: 1 }, { number: 2, head: headOf(1) }]);
  assert.deepEqual((await send(twins, [said(1)], { dry: true }))[1], { why: "twin", who: "#2" });
  for (const main of ["e".repeat(40), ""]) assert.equal((await send(hub([{ number: 1 }]), [said(1, "Go", { main })], { dry: true }))[1].why, "card", "a choice beside a main of long ago, or of nobody knows when, has to be made again");
});

test("a choice counts only for the card that was on the page", async () => {
  const questions = ["May it use 4 MB more?"], h = () => hub([{ number: 1, comments: [card(1, { questions })] }]), key = { card: cardKey(1) };
  assert.equal((await send(h(), [said(1)], { dry: true }))[1].why, "card");
  assert.equal((await send(h(), [said(1, "Go", key)], { dry: true }))[1].why, "open", "a Go needs every question answered");
  assert.equal((await send(h(), [said(1, "Go", { ...key, settled: questions })], { dry: true }))[1].ok, "ready");
  assert.equal((await send(h(), [said(1, "Go: ship it", { ...key, settled: questions })], { dry: true }))[1].why, "option", "words that the card doesn't offer");
  const older = hub([{ number: 1, head: "b".repeat(40), comments: [card(1)] }]), now = { ...key, head: "b".repeat(40) };
  assert.equal((await send(older, [said(1, "Go", now)], { dry: true }))[1].why, "stale", "a Go needs a card about the newest commit");
  assert.equal((await send(older, [said(1, "Not yet", { ...now, note: "Later." })]))[1].ok, "author", "the others don't");
  assert.equal(older.state.get(1).reviews[0].commit.oid, "b".repeat(40));
  const own = hub([{ number: 1, comments: [card(1, { options: ["Go: leave it off", "Go, but later", "No"], recommendation: "No" })] }]);
  assert.equal((await send(own, [said(1, "Go, but later", key)]))[1].why, "option", "only a person can carry out other words");
  assert.equal((await send(own, [said(1, "Go: leave it off", { ...key, note: "Thanks." })]))[1].ok, "train");
  assert.equal(own.wrote[0], "POST issues/1/comments Go: leave it off\n\nThanks."); 
  assert.deepEqual(["Go", "go", "Not yet: wait", "No", "Nope", "Go, but", "Nothing"].map(doesOf), ["go", "go", "not yet", "no", null, null, null]);
});

test("nobody can do more than Who can merge lets them", async () => {
  const place = ["places/us/boston/buildings/w1.json"], pulls = [{ number: 1 }, { number: 2, files: place }, { number: 3, files: place, author: "mia" }];
  const as = async (me) => { const h = hub(pulls, { me }), got = await send(h, [said(1), said(2), said(3)]); return [1, 2, 3].map((n) => got[n].why ?? got[n].ok); };
  assert.deepEqual(await as("mia"), ["role", "train", "role"]);
  assert.deepEqual(await as("andyszy"), ["train", "train", "train"]);
  assert.deepEqual(await as("mallory"), ["role", "role", "role"]);
  const h = hub([{ number: 1 }], { me: "mallory" });
  await send(h, [said(1, "No", { note: "x" })]); assert.deepEqual(h.wrote, []);
});

test("Not yet and No need a note, and nobody asks themselves for changes", async () => {
  const h = hub([{ number: 1, author: "andyszy" }, { number: 2 }]);
  assert.deepEqual(await send(h, [said(1, "Not yet"), said(2, "No", { note: "  " })]), { 1: { why: "note" }, 2: { why: "note" } });
  assert.equal((await send(h, [said(1, "Not yet", { note: "Later." })]))[1].ok, "author");
  assert.deepEqual(h.wrote, ["POST issues/1/comments Later.", `POST statuses/${headOf(1)} pending`]);
  assert.equal(h.state.get(1).mark.description, "#1 not yet, says andyszy", "no train takes that commit, also when it is a small change of one's own");
  assert.equal((await send(h, [said(1)]))[1].ok, "train", "a later Go of the same person counts"); assert.equal(h.train(1), "takes it");
});

test("when Claude isn't sure, a Go says so in a comment first, as a train asks for", async () => {
  const h = hub([{ number: 1, claude: ["PENDING", "Claude isn't sure, so a person decides"] }, { number: 2, claude: ["PENDING", "Claude isn't sure, so a person decides"] }]);
  const got = await send(h, [said(1), said(2, "Go", { note: "The sizes are fine." })]);
  assert.deepEqual([got[1].ok, got[2].ok], ["train", "train"]);
  assert.equal(h.wrote[0], `POST issues/1/comments Clearing ${headOf(1)}: andyszy decided it on the review queue, https://opencities.dev/dev/queue.`);
  assert.equal(h.wrote[1], `POST issues/2/comments Clearing ${headOf(2)}: The sizes are fine.`);
  assert.equal(h.train(1), "takes it");
});

test("what somebody else says stops a Go, however late it comes", async () => {
  const stop = (n) => hub([{ number: 1 }], { before: (look, _, { say }) => { if (look === n) say(1, "william-wei-zhu", "Wait, I found something."); } });
  for (const look of [1, 2]) { const h = stop(look); assert.deepEqual((await send(h, [said(1)]))[1], { why: "spoke", who: "william-wei-zhu" }); assert.deepEqual(h.wrote, []); }
  const late = stop(3);
  assert.equal((await send(late, [said(1)]))[1].why, "spoke", "between the last look and the mark");
  assert.deepEqual(late.wrote.map((w) => w.split(" ").at(-1)), ["success", "failure"]); assert.equal(late.train(1), "no mark", "so the mark is taken off again");
  const asked = hub([{ number: 1, reviews: [{ author: { login: "mia" }, authorAssociation: "MEMBER", state: "CHANGES_REQUESTED", submittedAt: iso(START - 9e6), lastEditedAt: null, body: "", url: "", commit: null }] }]);
  assert.deepEqual((await send(asked, [said(1)]))[1], { why: "changes", who: "mia" }, "an older no still stands");
  const pushed = hub([{ number: 1 }], { before: (look, state) => { if (look === 3) state.get(1).head = "b".repeat(40); } });
  assert.equal((await send(pushed, [said(1)]))[1].why, "moved");
});

test("one that fails leaves the others alone", async () => {
  const h = hub([{ number: 1 }, { number: 2 }, { number: 3 }], { refuse: (_, path) => (path.includes(headOf(1)) ? 403 : path.startsWith("pulls/2") ? 500 : 0) });
  assert.deepEqual(await send(h, [said(1), said(2, "Not yet", { note: "Later." }), said(3)]), { 1: { why: "look" }, 2: { why: "down" }, 3: { ok: "train" } });
  const out = hub([{ number: 1 }], { refuse: () => 401 });
  assert.equal((await send(out, [said(1)]))[1].why, "signin");
  // GitHub did it, and its answer got lost.
  const lost = hub([{ number: 1 }], { refuse: () => "lost" });
  assert.equal((await send(lost, [said(1)]))[1].ok, "train");
  const away = hub([{ number: 1 }, { number: 2 }]); away.tools.ask = async () => { throw new Error("GitHub answered 502"); };
  assert.deepEqual(await send(away, [said(1), said(2)]), { 1: { why: "down" }, 2: { why: "down" } });
});

test("a mark that can't be checked again is taken off", async () => {
  const h = hub([{ number: 1 }], { before: (look) => { if (look === 3) throw new Error("GitHub answered 502"); } });
  assert.equal((await send(h, [said(1)]))[1].why, "down"); assert.equal(h.train(1), "no mark");
});

test("a mark that can't be taken off again says so, and doesn't say that nothing happened", async () => {
  const late = { before: (look, _, { say }) => { if (look === 3) say(1, "william-wei-zhu", "Stop."); } };
  let tries = 0;
  const h = hub([{ number: 1 }], { ...late, refuse: (_, __, body) => (body.state === "failure" ? (tries++, 502) : 0) });
  assert.deepEqual((await send(h, [said(1)]))[1], { why: "still" }); assert.equal(tries, 3); assert.equal(h.state.get(1).mark.state, "SUCCESS", "which is why the person has to know");
  tries = 0;
  const second = hub([{ number: 1 }], { ...late, refuse: (_, __, body) => (body.state === "failure" && tries++ < 1 ? 502 : 0) });
  assert.equal((await send(second, [said(1)]))[1].why, "spoke", "the second try worked"); assert.equal(second.train(1), "no mark");
});

test("a mark that no train takes any more is written again, and a note is never lost", async () => {
  const [M2, M1] = [MAIN, "e".repeat(40)], main = [M2, M1], go = (more) => said(1, "Go", { main: M1, ...more });
  const h = hub([{ number: 1 }], { main });
  await send(h, [go()]); assert.equal(h.state.get(1).mark.description.slice(-12), "e".repeat(12), "from the main beside which it was chosen, not the newest");
  const n = h.wrote.length;
  await send(h, [go()]); assert.equal(h.wrote.length, n);
  // main went on, and the person looked again.
  await send(h, [go({ main: M2 })]); assert.equal(h.wrote.length, n + 1); assert.equal(h.state.get(1).mark.description.slice(-12), "d".repeat(12));
  await send(h, [go()]); assert.equal(h.wrote.length, n + 1, "an older look doesn't take the place of a newer one");
  const c = { author: { __typename: "User", login: "william-wei-zhu" }, editor: null, authorAssociation: "OWNER", lastEditedAt: null, id: "w", body: "One more thing.", url: `${PR}/1#issuecomment-8`, createdAt: iso(h.at.now + 1000), updatedAt: iso(h.at.now + 1000) };
  h.state.get(1).comments.push(c); h.at.now += 60_000;
  assert.match(h.train(1), /said something/);
  assert.equal((await send(h, [go({ main: M2, read: iso(h.at.now) })]))[1].ok, "train"); assert.equal(h.train(1), "takes it");
  const m = h.wrote.length;
  assert.equal((await send(h, [go({ main: M2, read: iso(h.at.now), note: "Thanks." })]))[1].ok, "train");
  assert.deepEqual(h.wrote.slice(m), ["POST issues/1/comments Thanks.", `POST statuses/${headOf(1)} success`]); assert.equal(h.train(1), "takes it");
});

test("every file counts, also in a long list and under the name that a file had", async () => {
  const lots = Array.from({ length: 150 }, (_, i) => `places/us/boston/buildings/w${i}.json`), long = (files, count = files.length) => ({ files, changed: { totalCount: count, nodes: files.slice(0, 100).map((f) => ({ path: f.to ?? f, changeType: f.to ? "RENAMED" : "MODIFIED" })) } });
  const h = hub([{ number: 1, ...long(lots) }, { number: 2, ...long([...lots.slice(1), "site/src/lib/a.ts"]) }, { number: 3, ...long([{ from: "site/src/lib/a.ts", to: "places/us/boston/a.json" }]) }, { number: 4, ...long(lots, 151) }], { me: "mia" }), got = await send(h, [said(1), said(2), said(3), said(4)], { dry: true });
  assert.deepEqual([1, 2, 3, 4].map((n) => got[n].why ?? got[n].ok), ["ready", "role", "role", "look"]);
});

test("a Go can be taken back while it waits, and a closed one opened again", async () => {
  const h = hub([{ number: 1 }, { number: 2 }]);
  await send(h, [said(1), said(2, "No", { note: "We have one." })]);
  assert.deepEqual(await undo({ number: 1, sha: headOf(1), what: "back" }, h.tools), { number: 1, ok: "back" });
  assert.equal(h.state.get(1).mark.description, "#1 isn't cleared for a merge train any more"); assert.equal(h.train(1), "no mark");
  assert.deepEqual(await undo({ number: 2, sha: headOf(2), what: "open" }, h.tools), { number: 2, ok: "open" }); assert.equal(h.state.get(2).state, "OPEN");
  const n = h.wrote.length;
  await undo({ number: 1, sha: headOf(1), what: "back" }, h.tools); await undo({ number: 2, sha: headOf(2), what: "open" }, h.tools);
  assert.equal(h.wrote.length, n, "twice does it once");
  h.state.get(1).state = "MERGED";
  assert.equal((await undo({ number: 1, sha: headOf(1), what: "back" }, h.tools)).why, "merged", "too late");
  assert.equal((await undo({ number: 2, sha: headOf(2), what: "open" }, { ...h.tools, me: "mallory" })).why, "role");
  h.state.get(2).state = "CLOSED"; h.state.get(2).shut = "ana";
  assert.equal((await undo({ number: 2, sha: headOf(2), what: "open" }, h.tools)).why, "look", "only what this person closed"); assert.equal(h.state.get(2).state, "CLOSED");
});

test("what a maintainer said after a choice stops that one, also when the page was read again since", async () => {
  const word = { author: { __typename: "User", login: "william-wei-zhu" }, editor: null, authorAssociation: "OWNER", lastEditedAt: null, id: "w", body: "Wait for me.", createdAt: iso(START - 60_000), updatedAt: iso(START - 60_000) };
  const h = hub([1, 2].map((number) => ({ number, comments: [{ ...word, url: `${PR}/${number}#issuecomment-8` }] })));
  assert.deepEqual(await send(h, [said(1, "Go", { read: iso(START - 120_000) }), said(2)]), { 1: { why: "spoke", who: "william-wei-zhu" }, 2: { ok: "train" } });
});

test("no choice counts for a newer commit, and no Go where GitHub doesn't show every word", async () => {
  const h = hub([{ number: 1, head: headOf(9) }, { number: 2, head: headOf(8) }, { number: 3, said: { totalCount: 101 } }, { number: 4, judged: { totalCount: 101 } }]);
  assert.deepEqual(await send(h, [said(1, "Not yet", { note: "Smaller, please." }), said(2, "No", { note: "We have one." }), said(3), said(4)]), { 1: { why: "moved" }, 2: { why: "moved" }, 3: { why: "look" }, 4: { why: "look" } });
  assert.deepEqual(h.wrote, []);
});

test("somebody else who has the name now can do nothing", async () => {
  const h = hub([{ number: 1 }, { number: 2, state: "CLOSED", shut: "andyszy" }]), other = { ...h, tools: { ...h.tools, id: 8 } };
  assert.deepEqual(await send(other, [said(1)]), { 1: { why: "signin" } });
  assert.deepEqual(await send(other, [said(1, "No", { note: "We have one." })]), { 1: { why: "signin" } });
  assert.equal((await undo({ number: 2, sha: headOf(2), what: "open" }, other.tools)).why, "signin");
  assert.deepEqual(h.wrote, []);
});

test("a choice keeps the main that was on the page when it was made, whatever the page reads later", async () => {
  const OLD = "e".repeat(40), item = { number: 1, head: headOf(1), card: null }, first = { at: iso(START), queue: { tip: OLD } }, later = { at: iso(START + 9e5), queue: { tip: MAIN } };
  const made = keptOf({ sha: headOf(1), card: "", head: headOf(1), choice: "Go", note: "" }, first), noted = keptOf({ ...made, note: "Lovely." }, later), again = restore([item], { 1: noted })[1];
  assert.ok(answers(again, item));
  assert.deepEqual(saidOf(item, again, later.at), said(1, "Go", { main: OLD, note: "Lovely." }));
  const { main, ...before } = noted;
  assert.equal(saidOf(item, restore([item], { 1: before })[1], later.at).main, "", "one that an older page kept has none");
  // Another choice is about what is on the page now, and each goes with its own.
  const next = saidOf({ ...item, number: 2, head: headOf(2) }, keptOf({ sha: headOf(2), card: "", head: headOf(2), choice: "Go", note: "" }, later), later.at), h = hub([{ number: 1 }, { number: 2 }], { main: [MAIN, OLD] });
  await send(h, [saidOf(item, again, later.at), { ...next, read: iso(START) }]);
  assert.deepEqual([1, 2].map((n) => clearedBy(h.state.get(n).mark, { number: n, author: "ana", files: h.state.get(n).files }, PEOPLE).read), [OLD.slice(0, 12), MAIN.slice(0, 12)]);
});

test("one that somebody closed later doesn't go on waiting", () => {
  for (const ok of ["train", "author"]) { assert.equal(closedSince({ number: 7, ok }, { closed: true }), true); assert.equal(closedSince({ number: 7, ok }, { closed: false }), false); assert.equal(closedSince({ number: 7, ok }), false); }
  // What this person closed can be opened again, and a refusal keeps its reason.
  assert.equal(closedSince({ number: 7, ok: "closed" }, { closed: true }), false);
  assert.equal(closedSince({ number: 7, why: "still" }, { closed: true }), false);
});

test("two tabs never renew a sign-in at the same time", async () => {
  // The lock as a browser has it, one for all tabs. GitHub ends a refresh token as soon as it is used.
  let before = Promise.resolve(), cookie = 1, valid = 1, renewing = 0;
  const locks = { request: (name, work) => { assert.equal(name, "opencities-sign-in"); return (before = before.then(work)); } };
  const post = async () => {
    const sent = cookie;
    assert.equal(++renewing, 1, "one at a time");
    await new Promise((done) => setTimeout(done, 5));
    renewing--;
    if (sent !== valid) return new Response(null, { status: 401 });
    cookie = ++valid;
    return new Response("");
  };
  assert.deepEqual((await Promise.all([ask({}, post, locks), ask({}, post, locks)])).map((r) => r.status), [200, 200]);
  let n = 0;
  assert.equal((await ask({}, async () => new Response(null, { status: n++ ? 200 : 401 }), locks)).status, 200, "one more try when another tab renewed it");
  assert.equal(await ask({}, async () => { throw new Error("offline"); }, locks), null);
});

test("the server takes only what our page sends", () => {
  const good = { dry: false, decisions: [said(1)] };
  assert.ok(batchOf(good)); assert.equal(undoOf(good), null);
  for (const bad of [null, [], {}, { ...good, dry: "no" }, { ...good, decisions: [said(1, "Go", { main: "main" })] }, { ...good, decisions: [said(1, "Go", { read: "yesterday" })] }, { ...good, decisions: [] }, { ...good, decisions: Array.from({ length: BATCH + 1 }, (_, i) => said(i + 1)) }, { ...good, decisions: [said(1), said(1)] }, { ...good, decisions: [null] }, { ...good, decisions: [said(1, "Go", { sha: "../../x" })] }, { ...good, decisions: [said(1.5)] }, { ...good, decisions: [said(1, "Go", { note: "x".repeat(4001) })] }, { ...good, decisions: [said(1, "Go", { settled: [1] })] }]) assert.equal(batchOf(bad), null, JSON.stringify(bad)?.slice(0, 80));
  assert.deepEqual(undoOf({ undo: { number: 1, sha: MAIN, what: "back" } }), { number: 1, sha: MAIN, what: "back" });
  for (const bad of [{ undo: { number: 1, sha: MAIN, what: "merge" } }, { undo: { number: "1/merge", sha: MAIN, what: "open" } }, { undo: { number: 1, sha: "x", what: "back" } }]) assert.equal(undoOf(bad), null);
});
