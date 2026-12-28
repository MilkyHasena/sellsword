# Character

His body, skeleton, clips, foot planting and coat physics.

| Where | What |
|---|---|
| `source/build.py` | Body, clothes, hair and gear as geometry. **Clothes are still made here** until stage 4 of the plan |
| `source/mats.py`, `bake.py`, `pack.py` | Colours and wear, baked to textures |
| `source/clips.py` | Idle, turns, dodge, casting, the fall. Walk, jog and sprint are in `tools/blender/motion.py`, because the husk shares them |
| `source/blender/mercenary_rigged.blend` | The finished character, to open in Blender 5.3 or newer. Rebuilding overwrites it |
| `export/` | What the game loads: model, textures, `rig.js` (blending, foot planting, coat), `gaits.js` (speeds), `clips.js` (clips skills can ask for), `hero.js` (materials) |
| `viewer/inspect.js` | The test view: **Inspect rig** in the game |

**Try it:** `python make.py serve`, then **Inspect rig**. **Rebuild:** `python make.py animation`, or `character` after changing shapes or colours. **Test:** `python make.py test metric cloth gaits`.

Speeds in `export/gaits.js` and `tools/blender/motion.py` must match, or his feet slide.
