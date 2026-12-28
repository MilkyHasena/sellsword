# Skills

One data file per skill. `index.json` lists the ones in the game. Which style a skill belongs to is in `weapons/data/styles.js`; the first of each style also gets the right mouse button.

| Field | Means |
|---|---|
| `id`, `name`, `key` | Its name in files, its name on screen, and its key (`KeyQ` is Q) |
| `clip` | From `character/export/clips.js`, which also says when it leaves the hand |
| `move` | `walk`: he slows to the aiming walk while he uses it |
| `cooldown`, `cost` | Seconds until it is ready again, and mana |
| `shot` | It flies: which socket it leaves from, metres per second, seconds it lasts, how wide it is |
| or `area` | It sweeps out from him: how far, over what angle (360 is all around), how fast, how hard it pushes |
| or `rain` | It falls around the cursor: how far away, how wide, how many drops over how long |
| `chill` | Slows whoever it hits, for this many seconds |
| `damage` | Type, amount on a direct hit, and how far and how much it splashes |
| `on` | The effect and sound for `start`, `release`, `flight`, `fall` (rain only) and `hit` |

**Make another one:** copy `skill_fire_bolt.json`, change the `id`, the key and the numbers, and add it to `index.json` and to a style. Effects and sounds that don't exist yet show a grey ball and play a tick.

**Check:** `python make.py check`, then `python make.py test skill`.
