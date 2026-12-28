# VFX and SFX

Everything you see and hear when something happens.

| Where | What |
|---|---|
| `reactions.js` | **Start here.** Which effect and sound each event gets, for the player, husk, spider and shots |
| `vfx/` | Fire, embers and candles, mist, dust, aim marker, shot streaks |
| `sfx/sound.js` | All sounds, generated in code. No recordings |

Nobody else plays a sound or raises dust. They announce an event (`contract/events.md`) and `reactions.js` answers.

**Test:** `python make.py test audio-rates`.
