# What's new for your coach

Changes to the coach's rules, the plan check and the exercises since you copied this repo. Newest first. Your coach brings
them in with `node scripts/get-updates.mjs`, after asking you.

## 2027-01-01: Cardio is Easy, Steady or Hard

Spotter 1.1 names how hard cardio was: Easy (Could chat), Steady (Short sentences) and Hard (Few words). Your coach now
uses the same names. Nothing about how it's saved or counted changed, and hard minutes still count double. On an older
Spotter the buttons show only the words in brackets.

**In the plan:** if `plan/cardioday.json` has a note that says "log it as Few words", make it "log it as Hard (Few words)".

## 2027-01-01: Keep in mind stays up to date

Injuries that healed are now kept one by one, each with the day it cleared, instead of together in a sentence. At the end
of each block your coach goes through Keep in mind with you: old advice comes off or your coach says why it stays, and an
injury that has been quiet for a whole block leaves the Coach tab. Your coach still remembers it.

**In the plan:** if `meta/state.json` `flags[]` has a sentence that lists healed injuries, make each one its own flag in
`flags.json` at stage `past`, with `changedAt` the day it cleared, then take the sentence out. Keep everything else there.

## 2026-12-31: Fixes and plans, one at a time

Ask for a corrected workout and a new plan together, and your coach now sends the fix first, then the plan, so the check
before delivery doesn't stop it. It's also clearer how a plan gets to you when your coach can't push to `main`.

**In the plan:** nothing to change.

## 2026-12-31: Check each delivery, with any coach

Your coach checks exactly which files will change and confirms the plan reached your repo. Notes cannot grant access.
Before accepting this update, review the changes to AGENTS.md and scripts for the offered version. Start with a clean
copy. Check staged changes before following new rules or running new code.

**In the plan:** no workout changes. On this same check-in, after the rules land, run
`node scripts/get-updates.mjs --check-workflows`. Review both jobs, then ask separately before applying the offered
version. If you cannot edit workflows, the owner can review and copy `.github/workflows/check.yml` and `land.yml`
from that exact starter version. Keep local edits. Existing plan delivery still works while this is pending.

## 2026-12-30: Machines you added, and safer updates

When your coach writes a proper version of a machine you added, the plan check now makes sure your history can follow it. It
also refuses a block that starts on a date that doesn't exist. "Painless" and "catching my breath" in a note no longer count
as pain. Bringing in updates stops, and says so, if there are edits here that were never committed.

An option in a slot can have its own `sets`, `rest`, `rir`, `role` and `warm`. Older versions of the app use the slot's
instead.

**In the plan:** run `node scripts/check-plan.mjs .` and fix any `replaces` it reports. If an option's `sets` or `rest` differs
from its slot's, make sure that's what you mean: the app follows it now.

## 2026-12-30: A stricter plan check

The plan check now catches more slips before they reach your phone: reps or rest below zero, weights in kilograms, a short
day or cardio day in the main rotation, a cardio choice with nothing in it, a weight marked unknown that has a number, a birth
month it can't read, and a plan for someone under 18 that could go up more than one step at a time.

**In the plan:** run `node scripts/check-plan.mjs .` and fix what it reports. For someone under 18, `rules.json` needs
`"bigJump": {"maxSteps": 1}`.

## 2026-12-30: Doctors, injuries and early workouts

Your coach may suggest seeing a doctor, once, and then helps you anyway. It won't hold your plan back over it. It also reads
the workouts and notes you logged before you had a coach, never guesses the weight on an assisted machine, asks why before
it makes a swap permanent, and asks about updates again when you say "later".

**In the plan:**
- If a `limits[]` entry waits for a doctor only because the coach said so, ask them whether it still helps, and take it out
  if not.
- If an assisted machine they've never used has a weight, set it back to `needsWeight: true` and `weight` 0.
- If they trained before their first plan, read the notes from those workouts and answer any that never got one.

## 2026-12-30: A full week for people who already lift

Your coach has a complete plan to start from in `scripts/full-plan-*.json`: legs, push and pull with full Swap lists, smaller
lifts that take turns, 30-minute versions for short days, and a cardio day. It fits it to your answers. New lifters still
start small.

**In the plan:** nothing has to change. If they've kept lifting for a few months, ask at the next block review whether
they want a fuller week. Ask anyone whether they'd like the 30-minute days or the cardio day.

## 2026-12-30: The README is yours to change

The plan check no longer fails, or emails you, when your README changes along with a plan.

**In the plan:** nothing to change.

## 2026-12-30: Updates from Spotter

Your coach can now bring in newer rules, a newer plan check, and new or corrected exercises. It tells you what changed and
asks first. Your plan, workouts, notes and injury flags are never part of it.

**In the plan:** nothing to change.
