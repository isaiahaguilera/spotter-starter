#!/usr/bin/env node
// Brings newer rules, a newer plan check and new or corrected exercises from the public Spotter starter into this copy.
// Usage: node scripts/get-updates.mjs                      says what's new and changes nothing
//        node scripts/get-updates.mjs --apply <version>    brings that version in (the first run prints the line to use)
//        --check-workflows previews the two optional GitHub jobs. --workflows <version> stages just those jobs.
// Neither mode commits, pushes or updates plans, workouts, notes, flags, FORMAT or README.
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
let from = "https://github.com/isaiahaguilera/spotter-starter.git", apply = null, workflows = false;
while (args.length) {
  const flag = args.shift();
  if (flag === "--check-workflows" && !apply && !workflows) { workflows = true; continue; }
  const value = args.shift();
  if (["--apply", "--workflows"].includes(flag) && !apply && !workflows && /^[0-9a-f]{40}$/.test(value ?? "")) {
    apply = value;
    workflows = flag === "--workflows";
  }
  else if (flag === "--from" && value) from = value; // another starter, for the tests
  else stop("Usage: node scripts/get-updates.mjs [--apply <version> | --check-workflows | --workflows <version>]", 2);
}
function stop(why, code = 1) { console.error(why); process.exit(code); }

process.chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));
const git = (a, input) => execFileSync("git", a, {
  encoding: "utf8", input, maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
});
const lines = (s) => s.split("\n").filter(Boolean);
const NEWS = "scripts/whats-new.md";
const jobs = [".github/workflows/check.yml", ".github/workflows/land.yml"];
const shared = (p) => workflows ? jobs.includes(p) : p === "AGENTS.md" || /^scripts\/[\w.-]+$/.test(p) || /^exercises\/(?!custom-)[\w.-]+\.json$/.test(p);

try { git(["fetch", "--quiet", "--no-tags", from, "main"]); }
catch (e) { stop(`Couldn't reach the Spotter starter, so nothing was changed.\n${String(e.stderr ?? e.message).trim()}`); }
const newest = git(["rev-parse", "FETCH_HEAD"]).trim();
if (apply) {
  try { git(["merge-base", "--is-ancestor", apply, newest]); }
  catch { stop(`${apply} isn't a version of the Spotter starter. Nothing was changed.`); }
}
// The newest one that changed something a copy brings in, so a README fix isn't news.
const latest = git(["log", "-1", "--format=%H", newest, "--", "AGENTS.md", "scripts", "exercises", ...jobs]).trim();
const version = apply ?? latest;
if (workflows && version !== latest) stop("The starter changed. Preview the workflows again.");

// Every version of each file the starter has had by then: one that matches wasn't changed here, so it's safe to replace.
const had = new Map();
for (const l of lines(git(["log", "--format=", "--raw", "--no-abbrev", "--no-renames", version]))) {
  const [meta, path] = l.split("\t");
  if (shared(path)) had.set(path, (had.get(path) ?? new Set()).add(meta.split(" ")[3]));
}
const theirs = lines(git(["ls-tree", "-r", version])).flatMap((l) => {
  const [meta, path] = l.split("\t"), [mode, , blob] = meta.split(" ");
  return shared(path) && mode.startsWith("100") ? [{ path, blob }] : [];
});
// Do not follow a local link when comparing or replacing starter files.
for (const path of [...(workflows ? [".github", ".github/workflows"] : []), "scripts", "exercises", ...theirs.map(f => f.path)]) {
  if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) stop("Leave this link for manual review: " + path);
}
const here = theirs.filter((f) => existsSync(f.path)).map((f) => f.path);
const hashes = here.length ? lines(git(["hash-object", "--stdin-paths"], here.join("\n") + "\n")) : [];
const mine = new Map(here.map((p, i) => [p, hashes[i]]));

if (workflows) {
  // A workflow commit needs additional GitHub permissions. Keep it separate so refusal cannot strand a plan.
  const take = [];
  for (const path of jobs) {
    const job = theirs.find(f => f.path === path), local = mine.get(path);
    if (job && job.blob === local) continue;
    if (!job || !local || !had.get(path)?.has(local)) {
      stop("Missing or customized workflow. Left both alone for manual review: " + path);
    }
    take.push(path);
  }
  if (!take.length) { console.log("Workflows up to date."); process.exit(0); }
  for (const path of ["scripts/check-update.mjs", "scripts/check-plan.mjs"]) {
    if (!existsSync(path) || git(["hash-object", path]).trim() !== git(["rev-parse", version + ":" + path]).trim()) {
      stop("Review and install the matching plan checks first. Workflows unchanged.");
    }
  }
  if (git(["status", "--porcelain"]).trim()) stop("Start from a clean checkout. Workflows unchanged.");
  if (!apply) {
    console.log(git(["diff", "--no-ext-diff", "--no-textconv", "HEAD", version, "--", ...take]));
    console.log("After review and separate approval: node scripts/get-updates.mjs --workflows " + version);
  } else {
    git(["checkout", version, "--", ...take]);
    console.log("Only the reviewed workflows are staged. Verify the diff, commit separately and confirm delivery on main.");
  }
  process.exit(0);
}

// The version this copy last took: the one that wrote its list of what's new.
const base = lines(git(["log", "--format=%H", newest, "--", NEWS])).find((c) => {
  try { return git(["rev-parse", `${c}:${NEWS}`]).trim() === mine.get(NEWS); } catch { return false; }
});
if (apply && base && base !== version) {
  let newer = true;
  try { git(["merge-base", "--is-ancestor", version, base]); } catch { newer = false; }
  if (newer) stop("This copy already has a newer version than that one. Nothing was changed.");
}
const atBase = new Set(base ? lines(git(["ls-tree", "-r", "--name-only", base])) : []);

const take = [], changedHere = [];
for (const { path, blob } of theirs) {
  const m = mine.get(path);
  if (m === blob || (m === undefined && atBase.has(path))) continue; // the same, or deleted here
  (m === undefined || had.get(path)?.has(m) ? take : changedHere).push(path);
}
// Of what was changed here, only what the starter changed too since then is worth raising.
const since = base ? new Set(lines(git(["diff", "--name-only", base, version]))) : null;
const kept = changedHere.filter((p) => !since || since.has(p));

if (!take.length && !kept.length) { console.log("Up to date with the Spotter starter."); process.exit(0); }

const entries = (t) => t.split(/^(?=## )/m).slice(1);
const known = new Set(existsSync(NEWS) ? entries(readFileSync(NEWS, "utf8")).map((e) => e.split("\n")[0].trim()) : []);
const fresh = entries(git(["show", `${version}:${NEWS}`])).filter((e) => !known.has(e.split("\n")[0].trim()));

if (!apply && take.length) {
  console.log("Review before approval: git diff --no-ext-diff --no-textconv HEAD " + version + " -- AGENTS.md scripts/");
}
if (apply && take.length) {
  // Bringing files in replaces what git has waiting to be committed too, so an edit there would be gone.
  const unsaved = git(["status", "--porcelain", "--untracked-files=all", "--", "AGENTS.md", "scripts", "exercises"]).trimEnd();
  if (unsaved) stop(`Some rules, scripts or exercises here have edits that aren't committed yet:\n${unsaved}\nCommit them or put them back, then run this again. Nothing was changed.`);
  git(["checkout", version, "--", ...take]);
}
console.log(fresh.length ? fresh.map((e) => e.trim()).join("\n\n") : "Small corrections, nothing new to explain.");
if (take.length) console.log(`\n${apply ? "Brought in" : "Would bring in"}:\n${take.map((p) => `  ${p}`).join("\n")}`);
if (kept.length) {
  console.log("\nChanged in this copy, so left as they are. What the starter changed in each:");
  for (const p of kept) console.log(base ? `  git diff ${base} ${version} -- ${p}` : `  git diff HEAD:${p} ${version}:${p}`);
}
console.log(`\nVersion: ${version}`);
if (take.length) console.log(apply
  ? "Review git diff --cached before following new instructions or running code. After the rules land, run node scripts/get-updates.mjs --check-workflows."
  : `Nothing has changed yet. After a yes: node scripts/get-updates.mjs --apply ${version}`);
