# Sellsword: how to split the project and keep it one game

## The short version

1. **Split by who owns what, not by file type.** Your seven areas are right. Add one more, **the Game**, which is the only place where everything is put together.
2. **Workshops never talk to each other directly.** They share one small set of rules (skeleton, names, events, sizes). If a workshop follows the rules, its work fits.
3. **Skills, items and enemies are small data files.** A skill file names an animation, an effect, a sound and some numbers. That is how one new skill can use four workshops without any of them editing the others' work.
4. **Don't open all eight at once.** First separate the code, then prove the setup with one complete skill.

## Where the project stands today

**Stages 0 to 6 are done.** The source is on GitHub, the code is split into the folders below, Fire Bolt runs from a single data file, and the level can be won or lost against seven packs of enemies. He has three outfits, and any piece can be swapped while playing. He can fight with the crossbow or with fire in both hands. Enemies drop items that change his numbers, his looks and, for the unique ones, the rules. Stage 7 has begun with a third enemy, the Mourner, cold damage, a second skill for each style, and a second level, the crypts, with a boss, the Tallow King. Packs build up from one husk to all three kinds. Esc opens a menu with levels, keys and settings.

| Area | Today | Next |
|---|---|---|
| Character | Own folder, 93 bones, 23 clips | Lighter hair, to save triangles |
| Clothes | Six slots, three outfits, swapped in the game | More outfits when wanted |
| Weapons | Two fighting styles in `weapons/data/`, crossbow shape still part of the body | More styles when wanted |
| Enemies | One folder each, under 15,000 triangles, 21 bodies for packs | More kinds in stage 7 |
| Environment | 38 pieces plus a placement plan | A second level in stage 7 |
| Effects and sound | React to events, and skills ask for them by name | A test page |
| Mechanics | Health, flask, mana, damage types, five skills and all items as data files | More skills, harder repeat runs |

## The eight workshops

A workshop is a folder, a test page where you see only that thing, and its own chat with me.

| # | Workshop | Makes | Must not touch | Its test page shows |
|---|---|---|---|---|
| 1 | **Character** | Body, skeleton, all player clips, physics bones | Damage, speeds, effects | Any clip, speed control, skeleton (today's *Inspect rig*) |
| 2 | **Clothes** | Outfits split into slots: head, chest, hands, legs, feet, back | The skeleton | Any outfit on any clip, to catch clipping |
| 3 | **Weapons** | How each weapon type is held, which clips it uses, attack timing, stats | Effects, body | Each type in the hands through its clips |
| 4 | **VFX and SFX** | Effects and sounds, each with a name | When they play | A list: click a name to see and hear it, over dark and bright floors |
| 5 | **Environment** | Props, textures, lights, level layouts | Enemy behaviour | Each prop, plus a walk-through of a level |
| 6 | **Enemies** | Models, clips and behaviour for each enemy | Player code | One enemy, with buttons for each state |
| 7 | **Mechanics** | Movement, combat, health, skills, items, all numbers | Models, sounds | A grey room with plain capsules and live number sliders |
| 8 | **Game** | Loads everything, camera, menus, final build | Making new content | The real game |

### My opinion on your split
- **VFX with SFX: yes.** A hit is seen and heard at the same instant, so one place should tune both.
- **Enemies with their animations: yes.** An enemy's warning pose *is* its gameplay.
- **Clothes apart from character: yes, but second.** Every outfit depends on the skeleton. Freeze the skeleton first, or each change to it breaks every outfit.
- **Mechanics must work with no art at all.** If a fight isn't fun with grey capsules, better models won't save it.
- **Weapons are mostly timing and feel.** The model is the small part. See the note on weapon models below.

## The shared rules (the contract)

This is what makes the parts fit. It lives in `contract/`. Changing it is a decision for the whole project, never for one workshop.

**1. Skeleton.** The body bones keep today's names (`pelvis`, `spine_01`, `hand_r` and so on). You may add bones. Never rename or remove one.

**2. Sockets.** Fixed attachment points: `hand_r`, `hand_l`, `back`, `hip_l`, `hip_r`, `head`, `chest`, `ground`. Weapons and effects attach to sockets, never to a position typed in by hand.

**3. Units.** Metres and seconds. Characters face +Z. The origin is between the feet.

**4. Names.** `type_thing_variant`, for example `clip_player_jog_f`, `fx_hit_stone`, `sfx_step_dirt`, `prop_column_a`, `enemy_husk`.

**5. Events.** Code announces what happened. Others react. Nobody calls anybody else directly.

| Event | Sent by | Who reacts |
|---|---|---|
| `step` | Character clips | Sound picks stone or dirt, VFX adds dust |
| `attack.start`, `attack.hit`, `attack.end` | Clips, at set moments | Mechanics deals damage only at `attack.hit` |
| `damage` | Mechanics | VFX, sound, health bar, enemy flinch |
| `death` | Mechanics | Enemy clip, sound, loot |
| `skill.used` | Mechanics | Character, VFX, sound |

**6. Budgets.** Suggested limits, to be adjusted once measured on your computer.

| | Limit | Today |
|---|---|---|
| Player | 100k triangles | 255k, too heavy because of the hair |
| Ordinary enemy | 15k triangles, so 20 fit on screen | Husk 13k, spider 14k |
| Whole game download | 60 MB | 34 MB |

## How one skill joins them all

Example: **Fire Bolt**. This one file, `mechanics/skills/skill_fire_bolt.json`, is the whole skill:

```json
{
  "id": "skill_fire_bolt",
  "name": "Fire Bolt",
  "key": "KeyQ",
  "clip": "clip_player_cast_fire",
  "move": "walk",
  "cooldown": 0.9,
  "cost": { "mana": 10 },
  "shot": { "socket": "palm_l", "speed": 15, "life": 1.5, "radius": 0.45 },
  "damage": { "type": "fire", "amount": 20, "splash": 1.6, "splashAmount": 10 },
  "on": {
    "start":   { "fx": "fx_fire_gather", "sfx": "sfx_fire_gather" },
    "release": { "fx": "fx_fire_flash",  "sfx": "sfx_fire_launch" },
    "flight":  { "fx": "fx_fire_bolt" },
    "hit":     { "fx": "fx_fire_burst",  "sfx": "sfx_fire_burst" }
  }
}
```

- Mechanics owns the numbers, Character the clip, VFX and SFX the effects.
- Want an ice version? Copy the file and change the names and numbers. No code.
- If a name doesn't exist yet, the game shows a grey placeholder and lists it as missing. So no workshop has to wait for another.

This is the main thing worth borrowing from Path of Exile 2: many skills built from shared parts, and items that change the numbers. I'm describing the general approach here, not that studio's private tools.

## Folder layout

```
sellsword/
  contract/        skeleton.json  sockets.json  events.md  names.md  budgets.json
  character/       source/  export/  viewer/
  clothes/         source/  export/  viewer/
  weapons/         data/    export/  viewer/
  fx/              vfx/     sfx/     viewer/
  environment/     kit/     levels/  viewer/
  enemies/         husk/    spider/  viewer/     (each: model, clips, behaviour, data)
  mechanics/       systems/ skills/  items/  testroom/
  game/            the page that loads it all, camera, menus
  tools/           build, checks
```

`source/` is what you edit. `export/` is finished work and the only thing the game reads.

## The daily workflow

1. **Ask.** Write one sentence on what you want and which workshop owns it.
2. **Make** it in that workshop's chat.
3. **Look** at it on that workshop's test page. Fix it there.
4. **Check** automatically: names, bones, sockets, size limits, then the movement and fight tests that already exist.
5. **Export** to the workshop's `export/` folder and save a version.
6. **Combine** in the Game workshop and play it.
7. **Send back** problems to the workshop that owns them. Never patch them in the Game.

Rules that prevent most trouble:
- One chat works on one workshop at a time.
- Only the Game chat updates the live page.
- A contract change gets its own version, with nothing else in it.

### Who needs whom

```
contract -> character -> clothes
                      -> weapons
contract -> enemies
contract -> fx
contract -> environment
contract -> mechanics
all of them -> game
```

## The plan, in order

| Stage | What | Done when |
|---|---|---|
| **0. Safety** (done) | Put the source in a GitHub repository | Any earlier version can be restored |
| **1. Separate** (done) | Move the current code into the folders above, add events. No new features | The game plays exactly as today and all tests pass |
| **2. Prove it** (done) | One complete skill (Fire Bolt) through every workshop | It exists as a data file, with no special code |
| **3. Fight basics** (done) | Health, death and restart, damage types, 10 to 20 light enemies at once | A fight can be won and lost |
| **4. Clothes** (done) | Split the body from the outfit, then make a second outfit | Outfits swap while playing |
| **5. Weapon types** (done) | A second fighting style with its own clips | Swapping changes how he moves and attacks |
| **6. Loot** (done) | Drops, inventory, stats on items | An item changes how you play |
| **7. Content** (begun) | More skills, enemies and a second level | Now several workshops can run side by side |

Stages 1 and 2 matter most. After them, adding things is easy. Skip them, and every new feature gets slower to build.

## Things to decide or know

- **Browser or game engine?** Stay in the browser through stage 3. It's fast to test and already works. Decide after that. If you want hundreds of enemies, online play or a Steam release, move to Unity, Unreal or Godot then. Models, clips, sounds and data files can move across. The code would need rewriting.
- **Scale.** Path of Exile 2 is made by a large studio over many years. Aim for one excellent level with a few skills and enemies.
- **Weapon models.** I can't design weapon models. I can do everything around them: how they're held, clips, timing, stats, effects and sounds. For new models, use a licensed asset pack or a 3D artist. The current crossbow stays as it is.
- **Not on your list yet:** menus and inventory screens, saving, and music. Menus and saving start in the Game workshop, music in VFX and SFX.

## Message to start each workshop chat

> Read `contract/` and `<workshop>/README.md` first. You own only the `<workshop>/` folder. Don't change other folders or the contract. If you need something from another workshop, use a placeholder name and tell me. Show me the result on the workshop's test page before you export. Today I want: ...

## Move to Unity

New work goes into [`unity/`](unity/README.md), in the order listed there. The web game stays as the reference for feel. The workshops keep making the art and export it with `tools/unity/`.
