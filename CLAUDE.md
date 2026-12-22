# Working on Mapper Keeper

Read [.github/copilot-instructions.md](.github/copilot-instructions.md) for the
owner's engineering priorities. They apply here too.

## Run the simulated users without being asked

The owner's standing rule, so nobody has to remember it:

- Before pushing any change to the app: `npm run playtest -- --seeds 1`.
- Before a release, or after a big feature: `npm run playtest -- --seeds 10` or more.
- After fixing a bug it found: run it again, then delete that bug's entry from
  `scripts/playtest/known-findings.json` so it is reported if it comes back.
- After changing the tool itself: `npm run playtest:selfcheck`.

Confirm each new finding by hand before reporting it, and report it in plain
words. Do not push a change that adds a new confirmed finding. This never runs
on GitHub and does not replace lint, build, unit or browser tests.
See [scripts/playtest/README.md](scripts/playtest/README.md).
