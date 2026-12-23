# Apex: how the app works

Apex runs one athlete's training. The athlete's own plan holds the direction; the app holds the current state and the history.

## Principles

1. **Response, not dates.** Nothing starts, ends or unlocks on a date. Paths move when their conditions are met. The program week moves by hand.
2. **Pain decides first.** Each session is checked against the morning scores, clearances and rest rules before it starts. The app explains every change and lets the user keep the plan, except where a physio has not approved the activity.
3. **Logging takes seconds.** The plan is the default; only differences are entered.
4. **Built to last.** Everything is a small record that keeps its own copy of what was planned. Changing the plan, an exercise or a path never rewrites history. A backup file holds everything.
5. **Facts, not causes.** Body screens show what followed a session, never what caused it.

## Screens

| Tab | Answers |
|---|---|
| **Today** | How am I, what do I do today, and may I do it as planned? |
| **Week** | Is the week balanced, what is done, what is next? Edit the plan here. |
| **Progress** | *Paths:* which step, and what is missing for the next. *Trends:* what got better, what needs attention, and a page per training area. *History:* every session. |
| **Body** | How does each site respond? Clearances, tests and the physio report. |

Exercises, the notebook, rules, body sites, backup and account are in Settings.

## Rules

They are in `app/src/core`, as plain functions with tests. The numbers can be changed in Settings.

| Call | When |
|---|---|
| **Hold** | Not cleared, or a red site that the exercise loads |
| **Change** | A yellow site, a score above that site's own limit, too little rest since the last impact or hamstring work, or sore hamstrings, poor sleep and heavy legs where they matter |
| **Go** | Otherwise |

A plan can be saved with warnings (rest gaps, too many hard days, two increases close together), but not with an uncleared exercise.

## Trends

Trends answers two questions: is the training working, and is the body coping? The rules are in `core/progress.ts`.

- **Periods.** Each period is compared with an equal one before it. "All", and a period without enough earlier history, compare the start with the end.
- **Exercises.** The middle value of the last three sessions on each side, so one odd day does not decide. It needs four sessions, and changes of 2–5% or less count as steady. Work that was reduced for the body is left out of the comparison and counted beside it.
- **What is followed.** Main lifts, engine work and path exercises in the current plan. The star on an exercise page adds or removes one. Time and distance follow the plan, so they are shown as more or less, not better or worse.
- **Tests.** The weaker side, against the result in force when the period began, with each test's own margin of error.
- **Body.** Mornings above each site's own limit. It needs a week of check-ins on both sides.
- **Consistency.** Planned sessions done, not done on a sore morning, or missed. A session moved within its week counts as done.
- **What changed** shows five items at most, attention first, and keeps two places for improvements.

## Data

Every record has a kind, an id, its data and the time of its last edit. The browser keeps a full copy (IndexedDB `apex`) and works offline. Supabase has one table, `records`, with row-level security. The newest edit wins, on the server as well as on the device.

| Kind | What it is |
|---|---|
| `plan` | A version of the week, with the reason for the change; never edited |
| `session` | One session with its own copy of the planned and performed doses |
| `checkin` | Morning scores for one day |
| `exercise`, `site`, `test`, `path`, `clearance` | Definitions, all editable in the app |
| `move`, `tick`, `result` | Steps taken on paths, conditions confirmed by hand, test results |
| `note`, `setting` | The notebook, limits and program state |

New kinds and new fields need no database migration.

`app/src/seed` is the starting content for an empty account. After the first sync, the account's own records win.

## Not built

Coach proposals, a Sunday review, wearable data and an MCP server are left out on purpose. The physio report and the backup file cover sharing data for now.

## Look

- Cards and quiet buttons are filled, not outlined. An outline means one of three things: a field, a check that is still open, or (in the accent colour) the one thing to act on.
- The accent colour is for the main action, progress and things that are done.
- Each training area has its own icon and colour, the same on every screen (`components/AreaIcon.tsx`).
- Pain is grey while it is within the green limit, so colour appears only when something needs attention.
- Large figures use the rounded number font, with small units.
