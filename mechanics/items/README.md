# Items

Everything about items is in `loot.json`. Change it and reload.

| Part | What |
|---|---|
| `drop` | How often each kind of enemy leaves something. The last of a pack always does, and the last of all leaves something unique |
| `rarity` | `weight` is the odds for an ordinary drop, `gift` for the last of a pack, `affixes` how many extra bonuses |
| `stats` | The bonuses there are, and how they read |
| `bases` | The kinds of item: which piece of which outfit it looks like, and what it always gives |
| `affixes` | Extra bonuses: how much, and in which slots |
| `uniques`, `powers` | Named items, one of each, most with a power that changes a rule |
| `dyes`, and `look` of a unique | The colours an item gives its piece of clothing. Without a `look`, an item takes a colour from the list of its rarity, always the same one |
| `boss` | What a boss leaves behind |
| `bag` | How many items he can carry |

**A new item kind:** add it to `bases`. **A new unique item:** add it to `uniques`.
**A new bonus or power** also needs a line in `mechanics/stats.js`, and code where it takes effect. The numbers of the powers are `GEAR` in `mechanics/numbers.js`.

`mechanics/systems/gear.js` keeps the bag. It is saved in the browser. Things on the ground stay there until he takes them: F when he is next to one, or a click on its name. The panel is `createBag` in `game/ui.js`, and the light over things on the ground is `fx/vfx/loot.js`.

**Test:** `python make.py check`, then `python make.py test loot`, and `node tools/tests/run.cjs loot` to play the whole level while picking things up.
