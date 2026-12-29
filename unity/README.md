# Sellsword in Unity

The Unity version of the game. The web game in the rest of this repository stays playable and is the reference for how things should feel.

**Not yet opened in Unity.** The rules are tested, and the Unity code is type-checked against hand-written stand-ins for Unity's own classes. The first real run may still show errors in the Console.

## Open it

1. Install [Unity Hub](https://unity.com/download) and sign in.
2. Download this repository, or clone it.
3. In Unity Hub choose **Add > Add project from disk** and pick this `unity` folder.
4. Let Hub install the version it asks for (6000.3, Unity 6.3 LTS).
5. If Unity asks to enable the new input backends, choose **Yes**. It restarts once.
6. The first time, the project builds its materials and the arena by itself, then says "Sellsword is ready" in the Console. Press **Play**.

If the arena does not appear, use the menu **Sellsword > Open the arena**.

| Key | Does |
|---|---|
| WASD | Move |
| Shift | Sprint |
| Space | Dodge |
| Left click | Shoot |
| Q or right-click | Fire Bolt |
| E | Frost Ring |
| 1 | Flask |
| F, or click the name | Pick up an item |
| I | Bag and supports |
| Esc | Pause |
| Mouse wheel | Zoom |

## Where things are

| Folder | What |
|---|---|
| `Assets/Sellsword/Data` | All numbers: skills, supports, items, monsters, passives. Save a file while playing and the fight restarts with the new numbers |
| `Assets/Sellsword/Core` | The rules and the fight. Knows nothing about Unity, so it can be tested without it |
| `Assets/Sellsword/Game` | Reads the controls and draws what the rules say: animation, cloth, effects, screen |
| `Assets/Sellsword/UI` | How the screen looks |
| `Assets/Sellsword/Art` | Models and textures, exported from the workshops |
| `Assets/Sellsword/Editor` | Builds the arena, materials and import settings |
| `Assets/Sellsword/Made`, `Scenes` | Made by Unity on the first open. Commit them after that |

Rule: `Core` decides, `Game` shows. Nothing in `Game` may change a number.

## Check the rules without Unity

Needs the .NET 8 SDK.

```bash
dotnet run -c Release --project unity/Tools/Check all
```

It tests the rules, compares sample builds, drops a million kills' worth of loot, and lets scripted players fight.

## Export the art again

```bash
python tools/unity/export_fbx.py hero
```

```bash
python tools/unity/export_fbx.py husk
```

```bash
python tools/unity/textures.py
```

After adding files by hand outside Unity, run `python tools/unity/metas.py`.

## Order of work

1. **Rules** (built): stats, tags, supports, items, passives, tested as plain code.
2. **Feel** (built, waiting for its first run in Unity): one character, two spells and a shot, a dodge that breaks attacks off, one enemy with four special kinds, one arena.
3. **Finish the feel**: sound, the spider and the Mourner, tuning by hand.
4. **A complete slice**: a changing zone, clothes that change with items, passive tree screen, item filter, a boss, saving.
