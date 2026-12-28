# Sellsword

An isometric action game in the browser, in the spirit of Path of Exile 2: a rigged mercenary who jogs, sprints, dodges and shoots, two enemies, and a ruined level to fight through.

- **Play it on your computer:** `python make.py serve`, then open http://localhost:8000
- **Where the project is going:** [PROJECT_PLAN.md](PROJECT_PLAN.md)

## Just want to look?
- **Open the character:** `blender/mercenary_rigged.blend` in Blender 5.3 or newer. Keep it inside this folder, because it reads its textures from `out/`. Pick clips in the Action Editor.
- **Play the game on your computer:** run `python make.py serve`, then open http://localhost:8000. This needs only Python.

## What's here
| Folder | Contents |
|---|---|
| `blender/` | Rigged character, 93 bones and 21 clips at 60 fps |
| `site/` | The finished web page, the same files as the live one |
| `src/` | Python scripts that build everything |
| `out/` | Baked textures (2048 px) and working files the scripts need |
| `ext/` | The parts of the base human model that are used |
| `tests/` | Browser checks for walking, rolling, coat, collisions and input. `sound.cjs` records a scripted scene to `out/a.wav` |

## Rebuilding
You need Python 3.13 and Node.js. Run this once, in this folder:

    pip install -r requirements.txt
    npm install

Then:

| Command | Rebuilds | Takes |
|---|---|---|
| `python make.py animation` | Rig and clips, keeps the textures | about a minute |
| `python make.py enemy` | The husk: body, shroud and clips | about a minute |
| `python make.py spider` | The spider: body and skeleton | under a minute |
| `python make.py courtyard` | Courtyard and its textures | about a minute |
| `python make.py level` | Colonnade, hall, terrace, bridge and graveyard | under a minute |
| `python make.py character` | Everything about the character, including textures | several minutes |
| `python make.py test` | Nothing, runs the checks (first run `npx playwright install chromium`) | a few minutes |

Each build command also updates `site/`.

**The scripts are the source.** A rebuild overwrites `blender/mercenary_rigged.blend`, `out/` and the models in `site/`. If you edit the Blender file by hand, save it under another name.

## Where to change things
| To change | Edit |
|---|---|
| Starts, stops, roll distance | `FEEL` near the top of `site/game.js` (no rebuild needed) |
| How the husk fights: health, speed, reach, warning time | `FIGHT` near the top of `site/foe.js` (no rebuild needed) |
| The husk's look, his clips | `src/husk.py`, `src/husk_anim.py`, then `enemy` |
| Jog and sprint speed for good | `v` in `jog()` and `SPRINT` near the top of `site/rig.js`, and the same numbers in `jparams()` and `SPRINT` in `src/anim.py`, then `animation` |
| The walk he shoots at | `pace` in `FEEL` in `site/game.js` |
| Level layout: where walls, columns, graves and fires stand | the plan in the second half of `src/world.py`, then `level` |
| Shapes of the level pieces | the `piece(...)` entries in `src/world.py`, then `level` |
| Walkable ground, pathfinding | `RECTS` in `src/world.py`, `site/level.js` |
| How the spider fights: health, speed, leap, warning time | `SPIDER` near the top of `site/spider.js` (no rebuild needed) |
| The spider's look | `src/spider.py`, then `spider` |
| How the spider walks (placed live, no clips) | `site/spider.js` |
| Lighting, mist, puddles, see-through effect | `site/game.js` |
| Foot planting, aiming, coat physics | `site/rig.js` |
| Sounds: footsteps, coat, roll, fires, wind, echo | `site/sound.js` (all generated in code, no recordings) |
| Animation clips | `src/anim.py`, then `animation` |
| Body, clothes, hair shapes | `src/build.py`, then `character` |
| Colours and wear on the character | `src/mats.py`, then `character` |
| Courtyard objects | `src/env.py`, then `courtyard` |
| Floor, stone and wood textures | `src/tex.py`, then `courtyard` |

How the coat skirt follows the legs is set in `src/export.py`. `SIZES` in `site/game.js` and all of `site/plan.js` are written by `make.py`, so don't edit them by hand.

**Enemy difficulty:** `speed` is how fast each one chases, and `lead` is how many seconds ahead of him it aims. A lower `lead` makes it easier to dodge by simply moving.

## Licences
- **Base human mesh, skeleton and body shapes** (`ext/`): from MPFB / MakeHuman, CC0. See `ext/mpfb2/LICENSE.ASSETS.md`.
- **three.js** (`site/lib/`): MIT. See `site/lib/three-LICENSE.txt`.
- The clothes, hair, armour, animations, textures and courtyard were made for this project.
