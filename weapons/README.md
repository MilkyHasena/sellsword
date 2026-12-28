# Weapons

The ways he can fight, and how each one handles.

| Where | What |
|---|---|
| `data/styles.js` | **Start here.** The fighting styles: what a click does, which skills are on his keys, how he carries his arms |
| `data/crossbow.js` | The crossbow's timing, reach and speed |

**Styles now:** `crossbow` (aimed shots at a walk, Fire Bolt) and `fire_hands` (embers thrown at a jog, Flame Wave, crossbow on his back). **X** changes over.

**Make a new style**
1. Add a line to `data/styles.js`.
2. Give it skills: a file each in `mechanics/skills/`, listed in `index.json`. A skill has a `shot` that flies or an `area` in front of him. `clip` and `socket` may be lists, which are taken in turn.
3. If he holds his arms differently, add `Arms_` clips in `character/source/clips.py`. They are laid over the legs of any gait.

The crossbow's shape is part of the character model and stays as it is. New weapon models come from an asset pack or a 3D artist.

**Test:** `python make.py check`, then `python make.py test style skill fight spider-fight`. To see whether two styles are equally strong, compare `node tools/tests/run.cjs human` with `node tools/tests/run.cjs fire`.
