# Enemies

One folder per enemy: its model, clips, behaviour and numbers.

| Where | What |
|---|---|
| `husk/husk.js` | Behaviour. `HUSK` at the top has every number: health, speed, reach, how far ahead it aims |
| `husk/source/` | Body (`model.py`) and clips (`clips.py`) |
| `spider/spider.js` | Behaviour and `SPIDER` numbers. Its legs are placed live, so it has no clips |
| `shared/` | What they have in common: `moves.js` (walking around things, reading the player), `flesh.js` (skin, flash, burning away) |
| `enemies.js` | The list of enemies in the level, and the rule that only one attacks at a time |

An enemy never plays a sound or takes the player's health. It announces events with `this.say(...)`. Its sounds are in `fx/reactions.js`.

**Add one:** copy `husk/`, create it in `enemies.js`, add its reactions in `fx/reactions.js`.
**Rebuild:** `python make.py husk` or `spider`. **Test:** `python make.py test fight spider-fight dodge`.
