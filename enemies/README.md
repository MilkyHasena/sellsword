# Enemies

One folder per enemy: its model, clips, behaviour and numbers.

| Where | What |
|---|---|
| `husk/husk.js` | Behaviour. `HUSK` at the top has every number: health, speed, reach, how far ahead it aims |
| `husk/source/` | Body (`model.py`) and clips (`clips.py`) |
| `spider/spider.js` | Behaviour and `SPIDER` numbers. Its legs are placed live, so it has no clips |
| `mourner/mourner.js` | Behaviour and `MOURNER` numbers: the distance it keeps, its orbs, slipping away. Its bones are moved live, so it has no clips |
| `king/king.js` | The Tallow King, the boss of the crypts, and his `KING` numbers. He sleeps until everything else in the level is dead |
| `shared/` | What they have in common: `orbs.js` (slow things they throw), `moves.js` (walking around things, reading the player), `flesh.js` (skin, flash, burning away) |
| `enemies.js` | All bodies, how close they may stand, and how often one of them may attack |
| `packs.js` | Brings the packs of `environment/encounters.js` to life and knows when the level is won |

An enemy never plays a sound or takes the player's health. It announces events with `this.say(...)`. Its sounds are in `fx/reactions.js`.

**Practice:** in the browser console, `game.practice()` brings back one husk and one spider that keep returning and can't kill him.

**Add one:** copy `husk/`, add it to `KINDS` and `POOL` in `enemies.js` and to a wave in `environment/encounters.js`, add its reactions in `fx/reactions.js`.
**Rebuild:** `python make.py husk`, `spider`, `mourner` or `king`. **Test:** `python make.py test fight spider-fight mourner king dodge reach run`. `reach` checks that every kind can get to him from anywhere.

**Cold:** `enemies.js` slows any enemy whose `chill` is above 0. A skill sets it with `"chill": seconds` in its file.
