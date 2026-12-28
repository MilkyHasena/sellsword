# Sellsword

Isometric action game in the browser (three.js, no bundler). Plan: `PROJECT_PLAN.md`. Rules: `contract/README.md`.

- Work in **one workshop folder per task**. Read its `README.md` first. Don't change other workshops or `contract/` unless the task says so.
- Things talk through events (`contract/events.md`). Never import `fx/` from another workshop.
- `export/` folders, `game/sizes.js` and `environment/export/plan.js` are written by `make.py`. Change the source and rebuild.
- Before committing: `python make.py check` and the tests named in the workshop's README.
- `python make.py test golden` compares play with a recording, frame by frame. Moving code must keep it identical. After a change that is meant to alter play, record again: `node tools/tests/golden.cjs save`.
- The crossbow model stays as it is. New weapon models are supplied from outside, not designed here.
