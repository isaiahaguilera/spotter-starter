#!/usr/bin/env node
// The plan checker: the same checks Spotter runs before it uses a coach update (WorkoutCore's checkCoachFiles).
// Usage: node scripts/check-plan.mjs [repo-dir] [--changed <path>]...
// Prints one line per problem ("path: message", or "warning path: message"), sorted by path, and exits 1 when any
// line isn't a warning. --changed names what an update touched; each must be a file the coach writes.
// No dependencies. Its messages are a contract with the app: the shared fixtures in the code repo hold both to them.
import { readFileSync, readdirSync, lstatSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

const args = process.argv.slice(2);
let root = ".";
const changed = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--changed") {
    if (i + 1 >= args.length) usage();
    changed.push(args[++i]);
  } else if (args[i].startsWith("--")) usage();
  else root = args[i];
}
function usage() { console.error("Usage: node scripts/check-plan.mjs [repo-dir] [--changed <path>]..."); process.exit(2); }
if (!existsSync(root)) usage();

// Every file under the repo, by its repo path (forward slashes), except .git.
const files = {};
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === ".git") continue;
    const full = join(dir, name);
    const item = lstatSync(full);
    if (item.isDirectory()) walk(full);
    else if (!item.isFile()) { console.error("Expected a plain file: " + relative(root, full)); process.exit(1); }
    else files[relative(root, full).split(sep).join("/")] = readFileSync(full);
  }
})(root);

const LOADS = ["plates", "stack", "each", "db", "bw", "lb", "cardio"];
const UNITS = ["reps", "sec", "min"];
const RIRS = ["1-2", "3+", ""];
const ROLES = ["anchor", "accessory", "core", "cardio"];
const STAGES = ["restricted", "watch", "past"];
const KINDS = ["hold", "hinge-carry", "one-arm"];
const ROWS = ["heel", "back"];
const OUTCOMES = ["adopted", "declined", "cleared", "kept"];
const BAR = 45;

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const isStr = (v) => typeof v === "string";
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const present = (v) => v !== undefined && v !== null;
/** 12.50 -> "12.5", 100 -> "100": one decimal, JS rounding (the app's trimNum). */
const trimNum = (n) => String(Math.round(n * 10) / 10);

/** Months since year 0, from a date that starts "yyyy-mm"; null when it doesn't. */
const monthNumber = (v) => {
  const m = isStr(v) ? /^(\d{4})-(0[1-9]|1[0-2])/.exec(v) : null;
  return m ? Number(m[1]) * 12 + Number(m[2]) : null;
};

/** Who writes a path (the app's writer(of:person:)): "app", "coach", "phone", or null. */
function writer(path, person) {
  const parts = path.split("/");
  if (!parts.length || parts.some((p) => p === "" || p === "." || p === "..")) return null;
  switch (parts[0]) {
    case "app": case "sync": case "staging": return "phone";
    case "AGENTS.md": case "FORMAT": return parts.length === 1 ? "coach" : null;
    case "scripts": case ".github": return "coach";
    case "exercises": return parts.length === 2 ? (parts[1].startsWith("custom-") ? "app" : "coach") : null;
    case "people": {
      if (parts.length < 3 || parts[1] !== person) return null;
      const rest = parts.slice(2).join("/");
      if (["profile.json", "rules.json", "flags.json", "meta/state.json", "meta/review.json"].includes(rest)) return "coach";
      if (["meta/queue.json", "meta/prefs.json", "meta/bests.json", "meta/seen.json", "digest.json", "weights.json", "my-flags.json"].includes(rest)) return "app";
      if (parts.length !== 4) return null;
      if (["plan", "changes"].includes(parts[2])) return "coach";
      if (["sessions", "drafts", "checks", "notes", "photos"].includes(parts[2])) return "app";
      return null;
    }
    default: return null;
  }
}

/** Plates for one side that make exactly `side` lb (repeats allowed), or null: the app's PlateSet.combo. */
function canLoad(side, perSide) {
  const t = Math.round(side * 2) / 2;
  if (t < 0) return false;
  if (t === 0) return true;
  const units = Math.round(t * 2);
  const ok = new Array(units + 1).fill(false);
  ok[0] = true;
  for (let v = 1; v <= units; v++) for (const p of perSide) { const prev = v - Math.round(p * 2); if (prev >= 0 && ok[prev]) { ok[v] = true; break; } }
  return ok[units];
}

/** The bar under a plate-loaded barbell lift (the app's barWeight). */
function barWeight(exId, load) {
  let l = load;
  if (l === "stack" && exId.startsWith("barbell-") && exId !== "barbell-upright-row") l = "plates";
  return l === "plates" && exId.startsWith("barbell-") ? BAR : 0;
}

// rules.json: the app's loadRules (types, then ranges, then the run window).
const RULES_SCHEMA = {
  format: "int", steps: "object", "steps.stack": "number", "steps.lb": "number", "steps.db": "number",
  "steps.eachUnder15": "number", "steps.eachFrom15": "number", "steps.bwReps": "bool",
  bigJump: "object", "bigJump.capPercent": "number", "bigJump.capRounding": "string", "bigJump.minSteps": "int",
  "bigJump.maxSteps": "int",
  morning: "object", "morning.cleanMax": "number", "morning.stepDownClean": "int", "morning.stepDownOf": "int",
  "morning.noRowWeeks": "int", "morning.noRowSessions": "int", "morning.watchWeeks": "int", "morning.reviewWeeks": "int",
  "morning.returnAt": "number", "morning.returnTwoInARowAt": "number",
  heelHoldAbove: "number", carriesWatch: "object", "carriesWatch.timeFirst": "numbers", "carriesWatch.weightStep": "number",
  timedStepSeconds: "number", warmUp: "object", "warmUp.fraction": "number", "warmUp.reps": "number",
  nudge: "object", "nudge.dropPercent": "number", painWords: "strings", cardioDouble: "strings",
};
const isInt = (v) => isNum(v) && Math.round(v) === v && Math.abs(v) < 9e15;
const FITS = {
  number: isNum, int: isInt, bool: (v) => typeof v === "boolean", string: isStr, object: isObj,
  numbers: (v) => Array.isArray(v) && v.every(isNum), strings: (v) => Array.isArray(v) && v.every(isStr),
};
const positive = (v) => (isNum(v) ? v : 0) > 0;
const atLeast = (n) => (v) => (isNum(v) ? v : -Infinity) >= n;
const RULE_LIMITS = [
  ["steps.stack", positive], ["steps.lb", positive], ["steps.db", positive],
  ["steps.eachUnder15", positive], ["steps.eachFrom15", positive],
  ["bigJump.capPercent", (v) => isNum(v) && v > 0 && v <= 100],
  ["bigJump.capRounding", (v) => ["nearest", "down", "up"].includes(isStr(v) ? v : "")],
  ["bigJump.minSteps", atLeast(0)], ["bigJump.maxSteps", atLeast(1)],
  ["morning.cleanMax", atLeast(0)], ["morning.stepDownClean", atLeast(1)], ["morning.stepDownOf", atLeast(1)],
  ["morning.noRowWeeks", atLeast(1)], ["morning.noRowSessions", atLeast(1)],
  ["morning.watchWeeks", atLeast(1)], ["morning.reviewWeeks", atLeast(1)],
  ["morning.returnAt", atLeast(0)], ["morning.returnTwoInARowAt", atLeast(0)],
  ["heelHoldAbove", atLeast(0)],
  ["carriesWatch.timeFirst", (a) => Array.isArray(a) && a.length > 0 && a.every(positive)],
  ["carriesWatch.weightStep", positive], ["timedStepSeconds", positive],
  ["warmUp.fraction", (v) => isNum(v) && v > 0 && v <= 1], ["warmUp.reps", atLeast(1)],
  ["nudge.dropPercent", (v) => isNum(v) && v > 0 && v < 100],
  ["painWords", (a) => Array.isArray(a) && a.every((w) => isStr(w) && w.trim() !== "")],
];
const at = (o, path) => path.split(".").reduce((cur, k) => (isObj(cur) ? cur[k] : undefined), o);
function rulesProblem(text) {
  let o;
  try { o = JSON.parse(text); } catch { o = undefined; }
  if (!isObj(o)) return "Your coach's rules file didn't load. Using the built-in rules.";
  if ("format" in o && !(isInt(o.format) && o.format <= 1)) return "Your coach's rules file is newer than this app. Update the app to use it.";
  for (const [path, kind] of Object.entries(RULES_SCHEMA)) {
    const v = at(o, path);
    if (v !== undefined && !FITS[kind](v)) return `Your coach's rules file has a mistake in ${path}. Using the built-in rules.`;
  }
  for (const [path, ok] of RULE_LIMITS) {
    const v = at(o, path);
    if (v !== undefined && !ok(v)) return `Your coach's rules file has a value out of range in ${path}. Using the built-in rules.`;
  }
  const clean = at(o, "morning.stepDownClean") ?? 7, of = at(o, "morning.stepDownOf") ?? 8;
  if (clean > of) return "Your coach's rules file has a value out of range in morning.stepDownClean (more clean mornings than the run counts). Using the built-in rules.";
  return null;
}

const problems = [];
const add = (path, message, warning = false) => problems.push({ path, message, warning });

// What the update touched must be the coach's. The README is the owner's to change, and no phone reads it.
for (const path of [...changed].sort()) {
  if (path === "README.md") continue;
  const person = path.startsWith("people/") ? path.split("/")[1] : "";
  if (writer(path, person) !== "coach") add(path, "the coach doesn't write this file");
}

// Every JSON file parses.
const json = {};
for (const [path, data] of Object.entries(files)) {
  if (!path.endsWith(".json")) continue;
  try { json[path] = JSON.parse(data.toString("utf8")); } catch { add(path, "not valid JSON"); }
}
const exerciseIds = new Set(Object.keys(json).filter((p) => /^exercises\/[^/]+\.json$/.test(p)).map((p) => p.slice(10, -5)));
const people = [...new Set([...Object.keys(files), ...changed].filter((p) => p.startsWith("people/")).map((p) => p.split("/")[1]))].sort();

// Exercises the coach writes (custom- ones are the app's).
for (const [path, v] of Object.entries(json)) {
  if (!path.startsWith("exercises/") || writer(path, "") !== "coach") continue;
  if (!isObj(v)) { add(path, "isn't an object"); continue; }
  if (!isStr(v.name) || v.name === "") add(path, "needs a name");
  if (present(v.id) && v.id !== path.slice("exercises/".length, -5)) add(path, "id must match the file name");
}

// `replaces`: the old ids an exercise stands for. The app skips one it can't follow without a word, so the history just
// wouldn't come along.
const replacedBy = {};
for (const path of Object.keys(json).sort()) {
  const old = json[path]?.replaces, id = path.slice("exercises/".length, -5);
  if (!path.startsWith("exercises/") || writer(path, "") !== "coach" || !isObj(json[path]) || !present(old)) continue;
  if (!(Array.isArray(old) && old.every((x) => isStr(x) && x !== ""))) { add(path, "replaces must be a list of exercise ids"); continue; }
  for (const o of new Set(old)) if (o === id) add(path, "can't replace itself"); else (replacedBy[o] ??= []).push(id);
}
for (const [old, by] of Object.entries(replacedBy)) {
  if (by.length > 1) for (const id of by) add(`exercises/${id}.json`, `replaces ${old}, and so does ${by.filter((x) => x !== id).join(", ")}`);
  const seen = [];
  let at = old;
  while (replacedBy[at]?.length === 1 && !seen.includes(at)) { seen.push(at); at = replacedBy[at][0]; }
  if (seen.length && at === old) add(`exercises/${old}.json`, "is in a loop of exercises that replace each other");
}

for (const person of people) {
  const pd = `people/${person}`;
  // A coach file that parses but isn't an object, or that the plan needs and is gone, never replaces a good copy.
  // rules.json and changes/ have their own words below.
  for (const [path, v] of Object.entries(json)) {
    if (!path.startsWith(`${pd}/`) || isObj(v) || writer(path, person) !== "coach") continue;
    if (path !== `${pd}/rules.json` && !path.startsWith(`${pd}/changes/`)) add(path, "isn't an object");
  }
  const hasPlan = Object.keys(files).some((p) => p.startsWith(`${pd}/plan/`));
  for (const path of [`${pd}/flags.json`, `${pd}/meta/state.json`, `${pd}/profile.json`]) {
    if (!files[path] && (hasPlan || changed.includes(path))) add(path, "is missing");
  }
  // A folder copied from someone else's, with their profile still in it.
  const givenId = json[`${pd}/profile.json`]?.id;
  if (present(givenId) && givenId !== person) add(`${pd}/profile.json`, "id must match the folder");
  // An age the check can't read would skip the under-18 rule below.
  const bornField = json[`${pd}/profile.json`]?.born, born = monthNumber(bornField);
  if (present(bornField) && born === null) add(`${pd}/profile.json`, "born must be a year and month, like 1990-05");
  // Every weight is read as pounds, so another unit would load the wrong plates.
  const units = json[`${pd}/profile.json`]?.units;
  if (present(units) && units !== "lb") add(`${pd}/profile.json`, "units must be lb: Spotter counts in pounds, so convert the weights");
  const givenPlates = json[`${pd}/profile.json`]?.plates;
  let plates = [45, 35, 25, 10];
  if (present(givenPlates)) {
    if (!(Array.isArray(givenPlates) && givenPlates.every(isNum))) add(`${pd}/profile.json`, "plates must be a list of numbers");
    else if (!givenPlates.every((p) => p > 0 && p <= 100)) add(`${pd}/profile.json`, "plates must be above 0 and at most 100 lb");
    // canLoad counts in half pounds, so a 1.25 would come out as a 1.
    else if (!givenPlates.every((p) => Number.isInteger(p * 2))) add(`${pd}/profile.json`, "plates must be in steps of 0.5 lb");
    else plates = givenPlates;
  }

  function setPlan(path, where, list) {
    if (!Array.isArray(list) || !list.length) { add(path, `${where} needs a setPlan`); return; }
    list.forEach((s, k) => {
      const min = isObj(s) && isNum(s.min) ? s.min : 0, effort = isObj(s) && isStr(s.effort) ? s.effort : "";
      if (min <= 0 || effort === "") add(path, `${where}.setPlan[${k}] needs min above 0 and an effort`);
    });
  }

  // One option: a slot (full: every field must be there) or an alt (checks what it has, the rest from its slot).
  function option(path, where, o, slot, full) {
    const has = (k) => present(o[k]);
    const value = (k) => (has(k) ? o[k] : slot[k]);
    const exId = isStr(o.exId) ? o.exId : "";
    if (!exId) { add(path, `${where} needs exId`); return; }
    if (!exerciseIds.has(exId)) add(path, `${where} uses ${exId}, which isn't in exercises/`);
    const unit = isStr(value("unit")) ? value("unit") : "";
    const load = isStr(value("load")) ? value("load") : "";
    if ((full || has("unit")) && !UNITS.includes(unit)) add(path, `${where} unit must be reps, sec or min`);
    if ((full || has("load")) && !LOADS.includes(load)) add(path, `${where} load must be plates, stack, each, db, bw, lb or cardio`);
    if (full || has("sets")) {
      const n = isNum(value("sets")) ? value("sets") : 0;
      if (n < 1 || n > 10 || n !== Math.round(n)) add(path, `${where} sets must be 1 to 10`);
    }
    if (has("rest") && !(isNum(o.rest) && o.rest >= 0)) add(path, `${where} rest must be 0 seconds or more`);
    if ((full || has("rir")) && present(value("rir")) && !(isStr(value("rir")) && RIRS.includes(value("rir")))) {
      add(path, `${where} rir must be 1-2, 3+ or empty`);
    }
    if ((full || has("role")) && !(isStr(value("role")) && ROLES.includes(value("role")))) {
      add(path, `${where} role must be anchor, accessory, core or cardio`);
    }
    if (unit === "min") {
      // Cardio: minutes and effort per interval, no weight or rep range.
      if (full || has("setPlan")) setPlan(path, where, value("setPlan"));
      return;
    }
    if (full || has("repLow") || has("repHigh")) {
      const lo = value("repLow"), hi = value("repHigh");
      if (isNum(lo) && isNum(hi)) {
        if (lo > hi) add(path, `${where} repLow is above repHigh`);
        if (lo < 1) add(path, `${where} repLow must be 1 or more`);
      } else add(path, `${where} needs repLow and repHigh`);
    }
    if (has("reps") && !(isNum(o.reps) && o.reps >= 1)) add(path, `${where} reps must be 1 or more`);
    // The app asks for this weight, so a number here says two things at once. An empty bar is a barbell lift's 0.
    if (o.needsWeight === true && isNum(o.weight) && o.weight > 0 && o.weight !== barWeight(exId, load)) {
      add(path, `${where} has needsWeight, so its weight must be 0, or 45 for a barbell lift`);
    }
    // Another option's own numbers: without them it would start at 0 lb.
    if (!full && !(has("weight") && has("load"))) add(path, `${where} needs a weight and a load`);
    if (full || has("weight")) {
      const w = value("weight");
      if (!isNum(w) || w < 0) { add(path, `${where} needs a number weight`); return; }
      if (w > 2000) { add(path, `${where} weight must be at most 2000 lb`); return; }
      if (load === "plates") {
        const bar = barWeight(exId, load);
        const p = w - bar;
        if (p < 0) add(path, `${where} ${trimNum(w)} lb is less than the ${trimNum(bar)} lb bar`);
        else if (p > 0 && !canLoad(p / 2, plates)) add(path, `${where} ${trimNum(w)} lb can't be split into your plates`, true);
      }
    }
  }

  function items(path, list, prefix) {
    // Two rotating slots of a day with the same option can land on it together; the app then skips it in one of them.
    const rotating = new Map();
    (Array.isArray(list) ? list : []).forEach((it, i) => {
      if (!isObj(it) || it.rotate !== true || it.unit === "min") return;
      const ids = [it, ...(Array.isArray(it.alts) ? it.alts : [])].filter((o) => isObj(o) && o.swapOnly !== true && isStr(o.exId)).map((o) => o.exId);
      for (const id of [...new Set(ids)].sort()) {
        if (rotating.has(id)) add(path, `${prefix}[${rotating.get(id)}] and ${prefix}[${i}] both rotate ${id}, so the app may skip it in one of them`, true);
        else rotating.set(id, i);
      }
    });
    (Array.isArray(list) ? list : []).forEach((it, i) => {
      if (!isObj(it)) { add(path, `${prefix}[${i}] isn't an object`); return; }
      option(path, `${prefix}[${i}]`, it, {}, true);
      if (present(it.alts) && !Array.isArray(it.alts)) add(path, `${prefix}[${i}].alts must be a list`);
      (Array.isArray(it.alts) ? it.alts : []).forEach((a, j) => {
        if (isObj(a)) option(path, `${prefix}[${i}].alts[${j}]`, a, it, false);
        else add(path, `${prefix}[${i}].alts[${j}] isn't an object`);
      });
    });
  }

  const planKeys = new Set();
  for (const path of Object.keys(json).sort()) {
    if (!path.startsWith(`${pd}/plan/`) || path.split("/").length !== 4) continue;
    const key = path.slice(`${pd}/plan/`.length, -5);
    const v = json[path];
    planKeys.add(key);
    if (!isObj(v)) continue;   // said above
    const title = isStr(v.title) ? v.title : "", focus = isStr(v.focus) ? v.focus : "";
    if (title === "") add(path, "needs a title");
    // A quick day's name shows in a list, not on a button.
    if (key !== "cardioday" && v.kind !== "quick" && (title.length > 14 || (focus !== "" && title !== focus && title.includes(focus)))) {
      add(path, "title is too long for the Start button: 14 characters at most, and what the day works goes in focus", true);
    }
    if (present(v.format) && v.format !== 1) add(path, "format must be 1");
    if (key === "cardioday") {
      if (!Array.isArray(v.options) || !v.options.length) add(path, "needs options");
      (Array.isArray(v.options) ? v.options : []).forEach((o, i) => {
        const ok = isObj(o) && isStr(o.id) && o.id !== "" && isStr(o.label) && o.label !== "" && isStr(o.exId) && o.exId !== "" && Array.isArray(o.sets);
        if (!ok) { add(path, `options[${i}] needs id, label, exId and sets`); return; }
        if (!exerciseIds.has(o.exId)) add(path, `options[${i}] uses ${o.exId}, which isn't in exercises/`);
        if (!o.sets.length) add(path, `options[${i}] needs at least one interval`);
        o.sets.forEach((s, k) => {
          const min = isObj(s) && isNum(s.min) ? s.min : 0, effort = isObj(s) && isStr(s.effort) ? s.effort : "";
          if (min <= 0 || effort === "") add(path, `options[${i}].sets[${k}] needs min above 0 and an effort`);
        });
      });
    } else {
      if (!Array.isArray(v.items) || !v.items.length) add(path, "needs items");
      items(path, v.items, "items");
    }
    if (present(v.addon)) {
      if (isObj(v.addon) && Array.isArray(v.addon.items)) items(path, v.addon.items, "addon.items");
      else add(path, "addon needs items");
    }
  }

  const st = json[`${pd}/meta/state.json`];
  if (isObj(st)) {
    const queue = Array.isArray(st.queue) ? st.queue : [];
    if (!queue.length || !queue.every(isStr)) add(`${pd}/meta/state.json`, "needs a queue of days");
    // The app finds the next day by its name, so a day can be in the rotation only once.
    const days = queue.filter(isStr);
    for (const k of [...new Set(days)].sort()) {
      if (days.filter((d) => d === k).length > 1) add(`${pd}/meta/state.json`, `queue lists ${k} twice`);
    }
    for (const k of days) {
      if (!planKeys.has(k)) add(`${pd}/meta/state.json`, `queue lists ${k}, which has no plan`);
    }
    // Quick days and the cardio day are picked when he feels like one; in the rotation they'd take a lifting day's turn.
    for (const k of [...new Set(days)].sort()) {
      if (k === "cardioday" || json[`${pd}/plan/${k}.json`]?.kind === "quick") add(`${pd}/meta/state.json`, `queue lists ${k}, which isn't a lifting day`);
    }
    // The app would skip a goal it can't read and quietly use 3 days or 150 minutes.
    const realDate = (v) => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(Date.UTC(...v.split("-").map((n, i) => n - (i === 1)))).toISOString().slice(0, 10) === v;
    const goal = (g) => isObj(g) && realDate(g.from) && Number.isInteger(g.days) && g.days >= 1 && g.days <= 7;
    if (present(st.liftGoal) && !(Array.isArray(st.liftGoal) && st.liftGoal.every(goal))) {
      add(`${pd}/meta/state.json`, "liftGoal must be a list of {from: a real date (yyyy-mm-dd), days: 1 to 7}");
    }
    // The week of the block is counted from it, so a slip shows the wrong week.
    if (present(st.blockStart) && !realDate(st.blockStart)) add(`${pd}/meta/state.json`, "blockStart must be a real date (yyyy-mm-dd)");
    if (present(st.cardioTarget) && !(isNum(st.cardioTarget) && st.cardioTarget >= 0)) {
      add(`${pd}/meta/state.json`, "cardioTarget must be minutes a week, 0 or more");
    }
  }

  // The app replays every workout finished after this moment, so a bare date would replay a day already reviewed.
  const through = json[`${pd}/meta/review.json`]?.reviewedThrough;
  if (present(through) && !(isStr(through) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(through))) {
    add(`${pd}/meta/review.json`, "reviewedThrough must be a full time, like 2026-12-22T18:00:00.000Z");
  }

  // The notes there are, by the id an answer uses (<sessionId or notes date>/<note id>). Null without any of his
  // records: the phone checks the coach's files alone, so there it can't say a note is missing.
  const records = Object.keys(json).filter((p) => p.startsWith(`${pd}/sessions/`) || p.startsWith(`${pd}/notes/`));
  const noteIds = records.length ? new Set(records.flatMap((p) => {
    const list = isObj(json[p]) && Array.isArray(json[p].notes) ? json[p].notes : [];
    return list.filter((n) => isObj(n) && isStr(n.id)).map((n) => `${p.split("/").pop().slice(0, -5)}/${n.id}`);
  })) : null;
  for (const path of Object.keys(json).sort()) {
    if (!path.startsWith(`${pd}/changes/`)) continue;
    const v = json[path];
    const ok = isObj(v) && isStr(v.date) && v.date !== "" && isStr(v.title) && v.title !== "" && Array.isArray(v.items);
    if (!ok) add(path, "needs date, title and items");
    const answers = isObj(v) ? v.answers : undefined;
    if (present(answers) && !Array.isArray(answers)) add(path, "answers must be a list");
    (Array.isArray(answers) ? answers : []).forEach((a, i) => {
      if (!isObj(a) || !isStr(a.noteId) || a.noteId === "" || !isStr(a.text) || a.text === "") {
        add(path, `answers[${i}] needs noteId and text`);
      } else if (noteIds && !noteIds.has(a.noteId)) {
        // A warning: he can delete a note after it was answered, and that must not stop the plan.
        add(path, `answers[${i}] is for note ${a.noteId}, which isn't there`, true);
      }
    });
  }

  const rulesFile = files[`${pd}/rules.json`];
  if (rulesFile) {
    const p = rulesProblem(rulesFile.toString("utf8"));
    if (p) add(`${pd}/rules.json`, p);
  }
  // Under 18: one step up at a time. `born` is yyyy-mm, so the month they turn 18 still counts as under.
  if (born !== null && monthNumber(new Date().toISOString()) - born <= 18 * 12 && json[`${pd}/rules.json`]?.bigJump?.maxSteps !== 1) {
    add(`${pd}/rules.json`, "someone under 18 needs bigJump maxSteps 1");
  }

  const fl = json[`${pd}/flags.json`];
  if (isObj(fl)) {
    const path = `${pd}/flags.json`;
    if (!Array.isArray(fl.flags)) add(path, "needs a flags list");
    if (present(fl.answers) && !Array.isArray(fl.answers)) add(path, "answers must be a list");
    const isDate = (v) => !present(v) || (isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v));
    (Array.isArray(fl.flags) ? fl.flags : []).forEach((f0, i) => {
      const where = `flags[${i}]`;
      const f = isObj(f0) ? f0 : {};
      if (!isStr(f.id) || f.id === "") add(path, `${where} needs an id`);
      if (!(isStr(f.stage) && STAGES.includes(f.stage))) add(path, `${where} stage must be restricted, watch or past`);
      if (present(f.kind) && !(isStr(f.kind) && KINDS.includes(f.kind))) add(path, `${where} kind must be hold, hinge-carry or one-arm`);
      if (present(f.row) && !(isStr(f.row) && ROWS.includes(f.row))) add(path, `${where} row must be heel, back or null`);
      for (const k of ["since", "changedAt", "reviewBy"]) if (!isDate(f[k])) add(path, `${where} ${k} must be a date (yyyy-mm-dd)`);
      if (present(f.exIds) && !Array.isArray(f.exIds)) add(path, `${where} exIds must be a list`);
      const exIds = Array.isArray(f.exIds) ? f.exIds : [];
      exIds.forEach((id, k) => {
        if (!isStr(id)) add(path, `${where} exIds[${k}] must be an exercise id`);
        else if (!exerciseIds.has(id)) add(path, `${where} covers ${id}, which isn't in exercises/`);
      });
      // A warning: a flag can be only for the morning check. But one meant to hold a lift would do nothing.
      if (["restricted", "watch"].includes(f.stage) && !exIds.length) add(path, `${where} covers no exercises, so it holds nothing`, true);
    });
    (Array.isArray(fl.answers) ? fl.answers : []).forEach((a, i) => {
      if (!isObj(a) || !isStr(a.request) || a.request === "" || !isNum(a.rev) || !isStr(a.outcome)) {
        add(path, `answers[${i}] needs request, rev and outcome`);
      } else if (!OUTCOMES.includes(a.outcome)) {
        add(path, `answers[${i}] outcome must be adopted, declined, cleared or kept`);
      }
    });
  }
}

// No em dash in what he reads: the coach's records (not AGENTS.md, scripts or workflows).
for (const path of Object.keys(files).sort()) {
  const person = path.startsWith("people/") ? path.split("/")[1] : "";
  if (writer(path, person) !== "coach" || !(path.startsWith("people/") || path.startsWith("exercises/"))) continue;
  if (files[path].toString("utf8").includes("\u2014")) add(path, "has an em dash");
}

problems.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
for (const p of problems) console.log(`${p.warning ? "warning " : ""}${p.path}: ${p.message}`);
process.exit(problems.some((p) => !p.warning) ? 1 : 0);
