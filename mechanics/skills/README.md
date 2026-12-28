# Skills

One data file per skill. `index.json` lists the ones in the game. The first gets the right mouse button.

| Field | Means |
|---|---|
| `id`, `name`, `key` | Its name in files, its name on screen, and its key (`KeyQ` is Q) |
| `clip` | From `character/export/clips.js`, which also says when it leaves the hand |
| `move` | `walk`: he slows to the aiming walk while he uses it |
| `cooldown`, `cost` | Seconds until it is ready again, and mana |
| `shot` | Which socket it leaves from, metres per second, seconds it lasts, how wide it is |
| `damage` | Type, amount on a direct hit, and how far and how much it splashes |
| `on` | The effect and sound for `start`, `release`, `flight` and `hit` |

**Make another one:** copy `skill_fire_bolt.json`, change the `id`, the key and the numbers, and add it to `index.json`. Effects and sounds that don't exist yet show a grey ball and play a tick.

**Check:** `python make.py check`, then `python make.py test skill`.
