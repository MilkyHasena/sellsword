using System;
using System.Collections.Generic;

namespace Sellsword.Core
{
    public sealed class Rolled { public AffixDef Affix; public float Value; }

    public sealed class Item
    {
        public int Id; public string Name, Rarity, Lore; public BaseDef Base; public UniqueDef Unique; public int Level; public bool New = true;
        public readonly List<Rolled> Affixes = new List<Rolled>();
        public string Slot { get { return Base.Slot; } }
        public IEnumerable<Modifier> Mods()
        {
            foreach (var m in Base.Implicit) yield return m.With(m.Value, Name);
            foreach (var a in Affixes) yield return a.Affix.Mod.With(a.Value, Name);
            if (Unique != null) foreach (var m in Unique.Mods) yield return m.With(m.Value, Name);
        }
    }

    /// Makes items. Everything it may do comes from items.json.
    public sealed class ItemMaker
    {
        readonly Rules R; readonly Rng rng; int next = 1;
        public ItemMaker(Rules r, Rng rng) { R = r; this.rng = rng; }

        public Item Plain(string id) { var b = R.Base(id); return new Item { Id = next++, Base = b, Name = b.Name, Rarity = "plain", Level = 1 }; }

        /// rarity: null rolls one. A monster's rarity bonus makes the better kinds likelier.
        public Item Make(int level, string rarity = null, float bonus = 0)
        {
            if (rarity == null) rarity = rng.Pick(R.Rarities, x => x.Weight * (x.Id == "plain" ? 1 : 1 + bonus)).Id;
            if (rarity == "unique")
            {
                var u = rng.Pick(R.Uniques, x => x.Level <= level ? x.Weight : 0);
                if (u != null) return new Item { Id = next++, Base = R.Base(u.Base), Unique = u, Name = u.Name, Lore = u.Lore, Rarity = "unique", Level = level };
                rarity = "rare";
            }
            var b = rng.Pick(R.Bases, x => x.Level <= level ? x.Weight : 0); var item = new Item { Id = next++, Base = b, Rarity = rarity, Level = level, Name = b.Name };
            var kind = R.Rarities.Find(x => x.Id == rarity); int n = rng.Int(kind.MinAffixes, kind.MaxAffixes);
            for (int i = 0; i < n && AddAffix(item); i++) { }
            if (rarity == "rare") item.Name = R.First[rng.Int(0, R.First.Length - 1)] + " " + R.Last[rng.Int(0, R.Last.Length - 1)];
            else if (rarity == "magic" && item.Affixes.Count > 0) item.Name = item.Affixes[0].Affix.Name + " " + b.Name;
            return item;
        }

        /// Adds one random affix that is still allowed: a free place on its side, no second one of a group, and a high enough item level.
        public bool AddAffix(Item item)
        {
            int side = R.Rarities.Find(x => x.Id == item.Rarity).PerSide, pre = 0, suf = 0; var groups = new HashSet<string>();
            foreach (var a in item.Affixes) { if (a.Affix.Prefix) pre++; else suf++; groups.Add(a.Affix.Group); }
            var pick = rng.Pick(R.Affixes, a => a.Level <= item.Level && !groups.Contains(a.Group) && (a.Prefix ? pre : suf) < side ? a.WeightOn(item.Base) : 0);
            if (pick == null) return false;
            item.Affixes.Add(new Rolled { Affix = pick, Value = (float)Math.Round(rng.Range(pick.Min, pick.Max)) }); return true;
        }
    }

    /// What he carries and wears. The newest item is first in the bag.
    public sealed class Gear
    {
        readonly Rules R; public readonly List<Item> Bag = new List<Item>(); public readonly Dictionary<string, Item> Worn = new Dictionary<string, Item>(); public event Action Changed;
        public Gear(Rules r) { R = r; }
        public bool Full { get { return Bag.Count >= R.BagSize; } }
        void Tell() { if (Changed != null) Changed(); }
        public bool Add(Item i) { if (Full) return false; Bag.Insert(0, i); Tell(); return true; }
        /// Puts an item from the bag on; what he wore there goes to its place in the bag.
        public bool Wear(Item i) { int at = Bag.IndexOf(i); if (at < 0) return false; Item old; Worn.TryGetValue(i.Slot, out old); if (old != null) Bag[at] = old; else Bag.RemoveAt(at); i.New = false; Worn[i.Slot] = i; Tell(); return true; }
        public bool TakeOff(string slot) { Item i; if (Full || !Worn.TryGetValue(slot, out i)) return false; Worn.Remove(slot); Bag.Insert(0, i); Tell(); return true; }
        public bool Remove(Item i) { if (!Bag.Remove(i)) return false; Tell(); return true; }
        public void Dress(Item i) { Worn[i.Slot] = i; i.New = false; Tell(); }
        public IEnumerable<Modifier> Mods() { foreach (var s in R.Slots) { Item i; if (Worn.TryGetValue(s, out i)) foreach (var m in i.Mods()) yield return m; } }
    }
}
