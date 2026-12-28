# Clothes

What he wears, in six slots: head, chest, hands, legs, feet, back. Any piece goes with any other, and all of them move with every clip.

| Where | What |
|---|---|
| `outfits.json` | **Start here.** The outfits, the name of each item, which body parts an item hides, and how heavily a cape hangs |
| `wardrobe.js` | Puts pieces on in the game |
| `source/warden.py` | The Warden: helm, breastplate and tabard, gauntlets, hose, greaves, cape |
| `source/linen.py` | Underclothes and bare hands and feet, worn when a slot is empty |
| `source/*.blend` | The finished outfits on his skeleton, to open in Blender |
| `export/` | What the game loads |

The first outfit, `sellsword`, is still tailored in `character/source/build.py`, because its cloth is draped piece over piece on the body. `character/source/pack.py` sorts it into slots.

**Look at one:** `python make.py serve`, press **C**, then **Inspect rig** to see it on any clip.

In the game he shows what he wears from his bag (`mechanics/items/loot.json`). Every item has its own colours, so two coats never look alike. The Clothes panel puts another look over it without changing his bonuses, until he puts on something new in that slot.

**Make a new outfit**
1. Copy `source/warden.py`. The tools are in `tools/blender/tailor.py`: it gives you his body and ways to lay cloth, bands and plates on it.
2. Look at it quickly: `python make.py run clothes/source/NAME.py v`, which writes `clothes/source/out/look.png`.
3. Bake and export it: `python make.py clothes NAME`. This takes a few minutes.
4. Add it to `outfits.json`.

**A skirt or coat** follows the `coat_` bones, and **a cape or scarf** the `scarf_` bones. Both get their swing from those.

**Test:** `python make.py check`, then `python make.py test clothes`. Pictures go to `tools/tests/out/`.
