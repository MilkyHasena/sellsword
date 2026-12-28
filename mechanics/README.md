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
| `items/` | **What enemies drop and what it does.** See its README |
| `systems/gear.js` | Dropping, picking up, wearing and saving items |
| `stats.js` | What his gear adds up to. Everything else reads the bonuses from here |

It draws nothing and plays nothing. It moves the rig and announces events.

**Test:** `python make.py test feel gaits dodge skill style loot`, and `run` for the whole fight.
