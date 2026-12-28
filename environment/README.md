# Environment

The level: ruins, props, light, sky, and where you can walk.

| Where | What |
|---|---|
| `kit/world.py` | The 38 kit pieces and the plan that places them |
| `kit/courtyard.py` | The courtyard |
| `kit/tex.py` | Floor, stone and wood textures |
| `export/` | What the game loads. `plan.js` is written by `kit/plan.py`, don't edit it |
| `encounters.js` | Which enemies wait where. Change and reload |
| `level.js` | Walkable ground, solid things, pathfinding |
| `scene.js`, `ground.js` | Materials, placing the pieces, puddles and dirt |
| `lights.js`, `sky.js` | Moon, fires, candlelight, clouds |

**Rebuild:** `python make.py level` or `courtyard`. **Test:** `python make.py test level walkall`.
