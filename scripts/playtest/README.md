# Playtest

Simulated people use the real app in a real browser and report what goes wrong. They click, drag, type, reload and run sessions at random, the way an unpredictable GM would. Nothing here ships with the app or runs on GitHub.

```bash
npm run playtest              # build the app, then 3 visits from each person
npm run playtest:run          # same, without building again
npm run playtest:selfcheck    # prove the tester still catches bugs
```

When it finishes it prints where the report is. Open `report.html` in a browser. Each problem has a plain title, the steps that led to it, a screenshot, and a command that repeats the visit on screen.

## Who visits

| Name | What they do |
| --- | --- |
| `first-timer` | Makes maps with the generator, samples and blank grids |
| `prepper` | Paints, adds notes, tokens and rooms, copies, resizes, changes levels, uses Undo |
| `runner` | Runs a session with a second window open for players |
| `phone-prepper`, `phone-runner` | The same two jobs on a phone-sized touch screen |
| `keyboard` | Uses every command without a mouse |
| `chaos` | Clicks anything, types nonsense, presses Back and reloads at bad moments |

## What counts as a problem

**Bugs** break a rule with no reasonable exception:

- the app crashes, goes blank or cannot save
- a private note, hidden token, secret door or fogged square reaches the player window
- Undo and Redo do not restore the map exactly
- reloading, or opening a backup, gives a different map
- running a session changes the prepared map
- two objects share an ID, or an action does something other than what was asked

**Worth a look** needs a person to judge: screens too wide for a phone, dialogs that trap or lose the keyboard, warning boxes, and steps the simulated person could not finish.

A clean report means these visits found nothing. It does not prove there are no bugs. It does not judge looks or whether the app is pleasant to use.

## Options

Put these after `npm run playtest:run --`.

| Option | Meaning |
| --- | --- |
| `--personas runner,chaos` | Only these people |
| `--seeds 10` | More visits each. More visits find rarer bugs |
| `--seed 50` | Start from a different seed. The same seed repeats the same choices |
| `--steps 100` | Longer visits |
| `--workers 2` | Visits at the same time (3 unless you say otherwise) |
| `--headed` | Show the browser |
| `--verbose` | Print every step as it happens |
| `--replay path/to/trace-1.json` | Repeat one visit |
| `--engine firefox` | Another browser, if Playwright has it installed |

## Known problems

`known-findings.json` lists problems already accepted or waiting for a fix, as `signature` (from `findings.json` in the report) and a `note`. They stay in the report under "Already known" and do not fail the run. Remove an entry once its problem is fixed.

## Changing it

- `actions-*.mjs`: what people do. Each action picks its details, runs through the screen, and may check its own result.
- `checks.mjs`: rules that apply after every step.
- `fixture.mjs`: the test map. Private text starts with `GMONLY_`, so any leak is a plain text match.
- `defects.mjs`: the planted bugs. Add one whenever you add a check. They are applied in memory while building a temporary copy, never to `src`.
