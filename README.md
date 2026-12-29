# Sellsword

An isometric action game in the browser, in the spirit of Path of Exile 2: a mercenary who jogs, sprints, dodges, shoots and throws fire, and a ruined level with 45 enemies to clear.

**Play it on your computer:** run `python make.py serve`, then open http://localhost:8000. It needs only Python.

## The workshops

Each folder is one workshop. It has its own README with where to change things, how to rebuild and what to test.

| Folder | Owns |
|---|---|
| [`contract/`](contract/README.md) | The rules everyone follows |
| [`character/`](character/README.md) | The mercenary, his skeleton and clips |
| [`clothes/`](clothes/README.md) | Outfits in six slots |
| [`weapons/`](weapons/README.md) | How weapons handle |
| [`fx/`](fx/README.md) | Effects and sounds |
| [`environment/`](environment/README.md) | Props, level, light |
| [`enemies/`](enemies/README.md) | The husk and the spider |
| [`mechanics/`](mechanics/README.md) | Movement, combat, numbers |
| [`game/`](game/README.md) | Puts it all together |
| `tools/` | Checks, tests, shared Blender code |

Where it's going: [PROJECT_PLAN.md](PROJECT_PLAN.md).

## Building models

You need Python 3.13 and Node.js. Once, in this folder:

    pip install -r requirements.txt
    npm install

`python make.py` lists every command. The scripts are the source: a rebuild overwrites the models in `export/` and the `.blend` files, so save hand edits under another name.

## Licences

- **Base human mesh, skeleton and body shapes** (`tools/blender/ext/`): MPFB / MakeHuman, CC0. See `tools/blender/ext/mpfb2/LICENSE.ASSETS.md`.
- **three.js** (`game/lib/`): MIT. See `game/lib/three-LICENSE.txt`.
- The clothes, hair, armour, animations, textures, sounds and level were made for this project. No licence to reuse them is given.

## Unity version

The Unity version is being built in [`unity/`](unity/README.md). It has its own rules, tests and guide.
