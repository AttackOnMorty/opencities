// The script that tells Vercel when to skip a production build must never skip one for anything under places/.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "../scripts/vercel-ignore.sh");
const git = (cwd, ...args) => execFileSync("git", ["-c", "user.email=a@b", "-c", "user.name=t", ...args], { cwd, stdio: "pipe" });

/** Commits the given files on top of a first commit and says whether the script skips the build (exit 0) or builds (exit 1). */
function decide(files, env = { VERCEL_ENV: "production" }) {
  const dir = mkdtempSync(join(tmpdir(), "ignore-"));
  git(dir, "init", "-q");
  writeFileSync(join(dir, "first.txt"), "a");
  git(dir, "add", "-A"); git(dir, "commit", "-qm", "first");
  for (const f of files) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), "b"); }
  git(dir, "add", "-A"); git(dir, "commit", "-qm", "second");
  return spawnSync("bash", [script], { cwd: dir, env: { PATH: process.env.PATH, VERCEL_GIT_PREVIOUS_SHA: "HEAD~1", ...env } }).status;
}

test("words, workflows, the live server and tests skip the production build", () => {
  for (const f of ["README.md", "docs/a.md", ".github/workflows/x.yml", "live/src/a.ts", "tests/a.mjs", "site/tests/a.mjs", "packages/opencities/tests/a.mjs"]) assert.equal(decide([f]), 0, f);
});

test("anything under places/ builds, even a .md file or a tests folder", () => {
  for (const f of ["places/us/portland/LESSONS.md", "places/us/portland/tests/a.json", "places/us/portland/buildings/w1.json"]) assert.equal(decide([f]), 1, f);
});

test("one file that matters makes the whole push build", () => {
  assert.equal(decide(["docs/a.md", "site/src/app/page.tsx"]), 1);
});

test("previews skip unless asked", () => {
  assert.equal(decide(["site/src/app/page.tsx"], { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "feature" }), 0);
  assert.equal(decide(["site/src/app/page.tsx"], { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "preview/x" }), 1);
});
