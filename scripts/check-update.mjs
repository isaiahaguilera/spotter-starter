#!/usr/bin/env node
// Run from the repo root after committing a plan, before pushing. The backup workflow
// uses main's copy against the merged result. No commit message grants write permission.
import { execFileSync } from "node:child_process";
const fail = (why) => { console.error("Coach update: " + why); process.exit(1); };
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const [who, ...rest] = process.argv.slice(2);
if (rest.length || (who !== undefined && !/^[a-z0-9-]+$/.test(who))) fail("Expected one person's folder name.");
if (git("rev-parse", "--show-prefix").trim() || git("status", "--porcelain").trim()) fail("Start at a clean repo root.");
try { git("merge-base", "--is-ancestor", "origin/main", "HEAD"); }
catch { fail("Fetch main, review new records and rebase before retrying."); }

// Check both names of a move and the exact committed tree, including permissions.
const entries = git("diff", "--raw", "--no-renames", "-z", "origin/main", "HEAD").split("\0");
const paths = [];
let person = who;
for (let i = 0; i < entries.length - 1; i += 2) {
  const mode = entries[i].split(" ")[1], path = entries[i + 1];
  if (mode !== "100644" && mode !== "000000") fail("Expected plain data files.");
  const match = /^people\/([a-z0-9-]+)\/(?:(?:plan|changes)\/[\w.-]+|profile|flags|rules|meta\/(?:state|review))\.json$/.exec(path);
  if (match) {
    person ??= match[1];
    if (person !== match[1]) fail("Update only one person at a time.");
  } else if (!/^exercises\/(?!custom-)[\w.-]+\.json$/.test(path)) {
    fail("Only coach records belong in a plan update. Check git diff --stat origin/main HEAD.");
  }
  paths.push(path);
}
if (!paths.length) fail("No new coach records.");
execFileSync(process.execPath, ["scripts/check-plan.mjs", ".", ...paths.flatMap(p => ["--changed", p])], { stdio: "inherit" });
