<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/isaiahaguilera/spotter-starter/media/wordmark-dark.png">
    <img src="https://raw.githubusercontent.com/isaiahaguilera/spotter-starter/media/wordmark-light.png" width="340" alt="Spotter">
  </picture>
</h1>
<p align="center">
  <strong>A gym log for iPhone, with a coach that reads every set.</strong><br>
  Your workouts live in a private GitHub repo that you own. This is the starter for it.
</p>
<p align="center">
  <a href="https://github.com/new?template_owner=isaiahaguilera&template_name=spotter-starter&name=spotter-data&visibility=private"><img src="https://raw.githubusercontent.com/isaiahaguilera/spotter-starter/media/button-make-repo.svg" width="236" height="48" alt="Make your own repo"></a>
</p>
<p align="center">
  <a href="#what-you-get">What you get</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#set-up-in-four-steps">Set up</a> ·
  <a href="#get-a-coach">Get a coach</a> ·
  <a href="#your-data-is-yours">Your data</a> ·
  <a href="#whats-in-this-repo">What's in here</a>
</p>
<p align="center">
  <img src="https://raw.githubusercontent.com/isaiahaguilera/spotter-starter/media/showcase.png" width="900" alt="Three iPhones running Spotter: a note from the coach, a barbell bench press being logged with the plates for each side, and the muscles trained this week."><br>
  <sub>Every picture here shows a made-up lifter.</sub>
</p>

> [!NOTE]
> The app is invite-only for now. If someone sent you here, you're in the right place.

## What you get

- **Fast logging.** Say how many reps you had left and the set is saved. Plates for each side, warm-ups and the rest timer are worked out for you.
- **Weights that move with you.** After every workout Spotter works out your next weight: up when you've earned it, down when it was too much.
- **A plan from day one.** Three simple full-body days are already in here, so you can train before you have a coach.
- **Your own coach.** Point your AI agent at your repo. It interviews you, writes your plan and answers the notes you leave.
- **Careful with injuries.** Flag a sore spot, and the lifts that load it stop going up until it settles.
- **Works without signal.** Everything saves on your phone first and goes up when you're back online.

<p align="center">
  <img src="https://raw.githubusercontent.com/isaiahaguilera/spotter-starter/media/panel-log.png" width="900" alt="Log a set in one tap. Two iPhones: a finished set with the rest timer counting down, and the next set waiting to be logged.">
</p>
<p align="center">
  <img src="https://raw.githubusercontent.com/isaiahaguilera/spotter-starter/media/panel-coach.png" width="900" alt="A coach that reads every set. Two iPhones: today's workout ready to start, and the coach's latest note with a knee being watched.">
</p>
<p align="center">
  <img src="https://raw.githubusercontent.com/isaiahaguilera/spotter-starter/media/panel-progress.png" width="900" alt="See it add up. Two iPhones: the muscles trained this week on a body map, and the best set of every lift with its change over six weeks.">
</p>

## How it works

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/isaiahaguilera/spotter-starter/media/loop-dark.svg">
    <img src="https://raw.githubusercontent.com/isaiahaguilera/spotter-starter/media/loop-light.svg" width="900" alt="You train and log on your phone. It saves to your own private repo. Your AI agent reads it. The next plan lands on your phone, and round again.">
  </picture>
</p>

There's no Spotter account and no Spotter server. Your phone talks to your GitHub repo, and so does your coach.

## Set up in four steps

> [!IMPORTANT]
> Nobody is watching while you train, so stop if something feels wrong. For chest pain, fainting or trouble breathing, call emergency services (911 in the US). If you have a heart condition, a recent surgery, or pain that is sharp or getting worse, it's a good idea to see a doctor before you start.

In Spotter, tap **Set up my own** on Today. It walks you through these:

1. **[Make your repo.](https://github.com/new?template_owner=isaiahaguilera&template_name=spotter-starter&name=spotter-data&visibility=private)** Sign in to GitHub or make a free account. Leave it set to **Private**, then tap **Create repository**.
2. **Make a key.** Spotter opens the right page. Under **Repository access**, choose **Only select repositories** and pick the one you just made. Tap **Generate** and copy the key.
3. **Paste it** into Spotter. It stays on your phone.
4. **Connect.** Your first day is on Today. The first time you do a lift, Spotter asks for your weight: start light.

Already logged a few workouts? Spotter asks whether to bring them along.

## Get a coach

The starter plan works on its own. When you want one made for you, use any AI agent that can read and change a GitHub repo, with Git and Node.js available. A plain chat window can't do it.

The **Coach** tab in Spotter has this message ready to copy, with your repo's name filled in:

```text
Read AGENTS.md in my GitHub repo. Interview me about my goals, equipment, schedule and anything
that hurts. Show me a plan and wait for my OK. Then write it, run the plan checker, push it, and
tell me which day I'll see next in Spotter.
```

Already lifting? Your coach has a fuller week to start from: legs, push and pull, with 30-minute versions and a cardio day. It changes that to fit you.

After that, whenever you've trained a few times, say:

```text
Read AGENTS.md in my GitHub repo, then update my plan.
```

The coach's rules get better over time. Before it updates your plan, your coach checks the [Spotter starter](https://github.com/isaiahaguilera/spotter-starter) for newer ones, tells you what changed and asks before bringing them in. Your plan and workouts are never part of that.
The coach checks the files before running any new code. Updating the two optional GitHub workflows needs a separate yes.
If your coach cannot change workflows, you can review and copy the two files yourself from the exact version it shows.
If your copy predates `scripts/get-updates.mjs`, see [upgrading an early copy](https://github.com/isaiahaguilera/spotter-starter/blob/main/README.md#upgrading-an-early-copy).

> [!NOTE]
> An AI coach is not a doctor. It may suggest you see one, and it will still help you train around what hurts.

## Your data is yours

- **It's in your repo.** Workouts, notes and plans are plain files you can read, copy or delete.
- **Keep the repo private.** If it's ever public, Spotter stops uploading and tells you.
- **The key opens one repo.** It can't touch the rest of your GitHub, and you can end it there any time.
- **Your coach sees what's in the repo.** That includes what you tell it about your health, so pick an agent you trust.

## What's in this repo

If this is your own copy, this page came with it. Change it or delete it as you like.

| Path | What it is | Who writes it |
|---|---|---|
| `AGENTS.md` | How your coach works. Your agent reads this first | You and your coach |
| `people/me/` | Your plan, and every workout once you connect | Your coach writes the plan, Spotter the rest |
| `exercises/` | 118 exercises, with setup tips and demo links | Your coach |
| `scripts/check-update.mjs` | Checks the outgoing files for one person before delivery | Comes with the starter |
| `scripts/check-plan.mjs` | Checks a plan before your phone uses it | Comes with the starter |
| `scripts/full-plan-*.json` | A full week for someone who already lifts, for your coach to start from | Comes with the starter |
| `scripts/whats-new.md` | What changed in the coach's rules, newest first | Comes with the starter |

<details>
<summary>Good to know</summary>

- Weights are in pounds.
- If a plan has a mistake, your phone keeps the last good one and GitHub emails you.
- Family can share a repo, each with their own folder and phone. Anyone with a key can read all of it, so use separate repos if that matters.
- To check a plan yourself: `node scripts/check-plan.mjs .`

</details>

## Upgrading an early copy

Keep your private repo. From a clean checkout, have the owner fetch the public starter's main branch and record
its exact commit. Review `scripts/get-updates.mjs` at that commit. With approval, add only that script
if absent and commit it. Let the updater bring in the news file so it can recognize this as an early copy. Run `node scripts/get-updates.mjs` and inspect the offered diff.
Merge customizations by hand, including any exercises removed locally. After approval, apply that exact version,
review the staged files, run the checker and push the shared files. Follow the workflow preview step in `AGENTS.md`.
Never replace the whole repo or copy a starter plan over yours.
