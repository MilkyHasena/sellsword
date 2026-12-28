# Mechanics

The rules and numbers of play.

| Where | What |
|---|---|
| `numbers.js` | Starting, stopping, dodging, being hit, health, flask and mana. Change and reload |
| `systems/player.js` | Movement, aiming, dodging, shooting, being hit |
| `systems/projectiles.js` | Shots in the air and what they strike |
| `systems/life.js` | Health, the healing flask, and the moment he falls |
| `systems/skills.js` | Runs the skills: cost, cooldown, release, splash |
| `skills/` | **One data file per skill.** See its README |
| `items/` | Empty until stage 6 of the plan |

It draws nothing and plays nothing. It moves the rig and announces events.

**Test:** `python make.py test feel gaits dodge skill`, and `run` for the whole fight.
