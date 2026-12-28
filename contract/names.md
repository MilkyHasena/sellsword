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

The effects and sounds made before this contract still have short names (`moan`, `whoosh`). They get their full names when skills start using them from data files.
