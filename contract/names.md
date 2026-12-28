# Names and units

- **Metres and seconds.** Characters face +Z, and their origin is on the ground between the feet.
- **Lower case, joined by underscores:** `type_thing_variant`.

| Kind | Pattern | Example |
|---|---|---|
| Effect | `fx_what_variant` | `fx_hit_stone` |
| Sound | `sfx_what_variant` | `sfx_step_dirt` |
| Skill | `skill_name` | `skill_fire_bolt` |
| Item | `item_slot_name` | `item_chest_leather` |
| Clip, in data files | `clip_who_clip` | `clip_player_jog_f` |

Inside a model, clips keep their short name: `clip_player_jog_f` is the clip `Jog_F` in the player's model. Directions are `F FL L BL B BR R FR`.

Skill files name these in full, and `fx/library.js` lists the effects that exist. A missing one shows a grey ball and a tick, so a skill can be tried before its art is made.

The effects and sounds made before this contract still have short names (`moan`, `whoosh`). They keep those until a skill needs them.
