# Apex

A personal training app for people who train more than one thing.

I built Apex for myself. I train strength, mobility, locomotion, rope, coordination and conditioning in the same week, and no app I tried could hold all of it together. Most count sets or push a fixed calendar. I wanted something that asks better questions:

- What should I train today, and is my body ready for it?
- Which skill am I working on, and what is missing before the next step?
- Is the training actually working?

It is a phone app that runs in the browser, works without a connection, and syncs when there is one.

> All data in this repository, including the screenshots, is made up. The app is private because it holds my own training and health records.

## What it looks like

| Today | This week | A session |
|---|---|---|
| <img src="docs/screens/today.png" width="240" alt="Today screen: the week at a glance, the morning check-in, and the day's sessions with a Start button"> | <img src="docs/screens/week.png" width="240" alt="Week screen: sessions done, and a grid of which body stresses fall on which days"> | <img src="docs/screens/session.png" width="240" alt="Session screen: the exercises of a session with their planned sets"> |
| What to train now, and whether to go as planned. | Is the week balanced? Hard work on the same tissues is spaced out. | The plan is filled in already. You only enter what was different. |

| Paths | One path | Trends |
|---|---|---|
| <img src="docs/screens/progress.png" width="240" alt="Paths screen: skills such as pike, rope footwork and locomotion, each with a current step and conditions met"> | <img src="docs/screens/path.png" width="240" alt="Locomotion path: the current step and the three conditions for the next one"> | <img src="docs/screens/trends.png" width="240" alt="Trends screen: what improved over the last four weeks"> |
| Every skill is a path with steps. | A step opens when its conditions are met, never on a date. | What improved, what stayed the same, and what needs attention. |

## The ideas behind it

**Response, not dates.** Nothing unlocks because a week has passed. A step opens when the current one is solid, the body has settled by the next morning, and any test for it has been met.

**The body gets a say.** A short morning check-in scores each joint. The app then gives every exercise one of three answers: *go*, *change* or *hold*, and explains why. You can keep the original plan, except where a joint is clearly unhappy or a physio or coach has not approved the activity.

**Movement counts as much as strength.** Locomotion, juggling, wall ball and rope footwork have their own paths and progress, next to squats and rows. The locomotion path is inspired by Ido Portal's work; the conditions for moving between steps are my own.

**Facts, not causes.** The app shows what followed a session. It never claims to know what caused it.

**History is never rewritten.** Each session keeps its own copy of the plan it followed, so changing the plan later does not change the past.

## How it is built

| Part | Choice |
|---|---|
| App | React and TypeScript, installable on a phone |
| Rules | Plain functions with no interface code, so each one can be tested (`app/src/core`) |
| Storage | Everything is kept on the device first (IndexedDB) |
| Sync | Supabase (PostgreSQL). Each person can only read their own records, and the newest edit wins |
| Tests | 110 automated tests, mostly on the training rules and sync |

I use AI coding agents (Cursor and Claude) to build it. I decide what the app should do and write the rules down. The tests check that the code follows them.

More detail is in [docs/apex-design.md](docs/apex-design.md).

## Try it

You need Node.js and pnpm. The demo starts with ten weeks of invented training and needs no account.

```bash
cd app
pnpm install
pnpm demo
```

Then open http://localhost:5175.

## A note on use

Apex is a personal project, not medical or training advice.
