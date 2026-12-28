# Events

One part of the game announces what happened. Others react. The code is `contract/bus.js`.

- Announce: `bus.emit('step', {by: 'player', pos, side, speed})`
- React: `bus.on('step', e => ...)`

`by` is who did it, `to` is who it happened to, `pos` is where, `dir` is the direction it came from or went. Don't keep `pos` or `dir`: copy them if you need them later.

| Event | Announced by | Carries | Means |
|---|---|---|---|
| `step` | player, enemies | `by pos` and `side speed` or `drag` | A foot came down |
| `style` | player | `by pos style hands fresh` | He fights another way now. `hands` are two functions that give his palms' places. `fresh` is false when it is only repeated after a restart |
| `stop` | player | `by pos` | He came to a halt from a run |
| `dodge.start` `dodge.tumble` `dodge.land` | player | `by pos` | Push-off, shoulder on the ground, feet down |
| `attack.start` | player, enemies | `by pos` and `dir` for the player | A shot leaves, or an enemy begins its warning |
| `attack.dash` | enemies | `by pos` | It commits and lunges or leaps |
| `attack.hit` | enemies | `by to pos dir amount type` | It reached him. **Not damage yet:** `mechanics/` decides that |
| `shot.hit` | shots | `by what pos dir` | A shot struck `flesh` or `stone` |
| `damage` | mechanics for the player, each enemy for itself | `by to pos dir`, `dead`, `height` | Someone was hurt |
| `death` | enemies, mechanics for the player | `by to pos`, `who` for an enemy | It is finished |
| `heal` `flask.fill` | mechanics | `to pos` | He drank, or enough kills filled one use of the flask |
| `loot.drop` | mechanics | `pos drop rarity again` | Something lies on the ground. `drop` is its number, `again` means it only has to be shown again |
| `loot.gone` | mechanics | `pos drop` | It no longer lies there |
| `loot.take` | mechanics | `by pos item rarity` | He picked it up |
| `brace` `gear.burst` | player, mechanics | `by pos`, `dir what` for the burst | A power of a unique item: he stands firm, or his dodge left fire |
| `orb.throw` `orb.hit` | enemies | `by pos dir`, `orb` or `what` | A thrown orb leaves, and breaks on `flesh`, `stone` or in the `air`. Follow `orb.p` while `orb.l` is above 0 |
| `orb.break` | enemies | `by who` | It stops gathering an orb: thrown, broken off or gone |
| `slip` `slip.end` | enemies | `by pos` | A Mourner vanishes, and is back somewhere else |
| `chill` | player | `by pos time` | Cold slows him for `time` seconds |
| `loot.leave` `bag.full` | mechanics | `by pos`, `item` | He threw it away, or there was no room to pick it up |
| `boss.sleeps` | enemies | `by pos` | He came close to a boss who will not wake yet |
| `roar` | enemies | `by pos` | A boss wakes, or calls others |
| `slam.mark` `slam.hit` `slam.wave` | enemies | `by pos`, `radius time`, `radius`, `speed reach from` | Where a blow will land, that it landed, and the ring of fire running out from it |
| `level.enter` | game | `name level` | He arrives in a level |
| `way.open` | game | `pos again` | The way to the other level is open |
| `menu.draw` | game | | The settings were drawn again |
| `wear` | clothes | `by pos item`, `slot` for a single piece | He put something on |
| `pack.clear` | enemies | `pack pos` | The last one of a pack is gone |
| `level.clear` | enemies | `time` | Every pack is gone |
| `spawn` `rising` `land` `call` `fall` `burning` `burn.start` | enemies (`fall` also the player) | `by pos`, `after` | Arriving, calling out, collapsing, turning to ash |

| `skill.start` | mechanics | `by skill cast pos at time` | A skill begins. `at(out)` gives the hand's place, `time` is how long until the release |
| `skill.release` | mechanics | `by skill cast pos dir shot` | It leaves the hand. `shot` is the flying thing: follow its `p` while its `l` is above 0. A skill with an `area` has none |
| `skill.split` | mechanics | `by skill cast pos dir shot` | One more shot of the same throw |
| `skill.fall` | mechanics | `by skill cast pos time` | Something will land there in `time` seconds |
| `skill.cancel` | mechanics | `by skill cast pos` | Broken off before the release, by a dodge or a blow |
| `skill.hit` | mechanics | `by skill pos dir what` | It struck `flesh`, `stone`, or ran out in the `air` |

`skill` is the whole data file, and `cast` is a number that tells one use from the next. `damage` also carries `amount` and `type`.

`preview: true` marks events from the character viewer. They are heard but raise no dust.

`type` is the kind of damage: `physical`, `fire` or `cold`. Each enemy's `takes` says which kinds hurt it more or less.

**New event?** Add it to this table in the same change. `python make.py check` looks for events that are missing here.
