# VFX and SFX

Everything you see and hear when something happens.

| Where | What |
|---|---|
| `reactions.js` | **Start here.** Which effect and sound each event gets, for the player, husk, spider and shots |
| `library.js` | The effects and sounds skills ask for by name, and the grey stand-in for missing ones |
| `vfx/fire_magic.js` | Fire Bolt: gathering, flight, burst, scorch marks |
| `vfx/` | Fire, embers and candles, mist, dust, aim marker, shot streaks |
| `sfx/sound.js` | All sounds, generated in code. No recordings |

Nobody else plays a sound or raises dust. They announce an event (`contract/events.md`) and `reactions.js` answers.

**Add an effect for skills:** give it a name in `effects` like those in `vfx/fire_magic.js`. **Add a sound:** `B.sfx_name=...` in `sfx/sound.js`, and its volume in `library.js`.

**Test:** `python make.py test skill audio-rates`. The skill test also saves pictures to `tools/tests/out/`.
