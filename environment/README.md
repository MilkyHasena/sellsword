# Environment

The level: ruins, props, light, sky, and where you can walk.

| Where | What |
|---|---|
| `kit/world.py` | The 38 kit pieces and the plan that places them |
| `kit/courtyard.py` | The courtyard |
| `kit/crypts.py` | The second level: its own pieces and its plan. It stands far to the east in the same world |
| `kit/tex.py` | Floor, stone and wood textures |
| `export/` | What the game loads. `plan.js` is written by `kit/plan.py`, don't edit it |
| `encounters.js` | **The levels:** where he starts, where packs wait, what the first, second, third... pack holds, and the way to the next level. Change and reload |
| `level.js` | Walkable ground, solid things, pathfinding |
| `scene.js`, `ground.js` | Materials, placing the pieces, puddles and dirt |
| `lights.js`, `sky.js` | Moon, fires, candlelight, clouds |

**Rebuild:** `python make.py level`, `courtyard` or `crypts`. **Test:** `python make.py test level walkall reach menu`, and `node tools/tests/run.cjs crypts` to play it.

**A boss** is an area with `boss: 'king'`: he sleeps there and takes no wave.

**Easier or harder:** change the `waves` in `encounters.js`. `node tools/tests/run.cjs beginner` plays like someone slow and clumsy; add `1` for the crypts.
