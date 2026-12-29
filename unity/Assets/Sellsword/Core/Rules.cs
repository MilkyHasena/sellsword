using System;
using System.Collections.Generic;

namespace Sellsword.Core
{
    public sealed class SkillDef
    {
        public string Id, Name, Key, Clip, Shape; public HashSet<string> Tags = new HashSet<string>();
        public Dictionary<string, float> Damage = new Dictionary<string, float>();
        public float Length, Release;      // seconds, at normal speed. The hit is at Release/Length of the action whatever the speed
        public float Mana, Cooldown, Crit, Speed, Life, Radius, Area, Splash, SplashShare, Reach, Push, Chill, Spread;
        public int Projectiles = 1; public bool Walk = true;
    }
    public sealed class SupportDef { public string Id, Name; public string[] Any, Not; public List<Modifier> Mods = new List<Modifier>();
        /// Fits a skill that has at least one of Any and none of Not.
        public bool Fits(SkillDef s) { foreach (var t in Not) if (s.Tags.Contains(t)) return false; if (Any.Length == 0) return true; foreach (var t in Any) if (s.Tags.Contains(t)) return true; return false; } }
    public sealed class BaseDef { public string Id, Name, Slot; public string[] Tags; public int Level; public float Weight; public List<Modifier> Implicit = new List<Modifier>(); }
    public sealed class AffixDef { public string Id, Name, Group; public bool Prefix; public int Tier, Level; public float Min, Max; public Modifier Mod; public Dictionary<string, float> Weights = new Dictionary<string, float>();
        /// The first of the item's tags that this affix knows decides; otherwise "any".
        public float WeightOn(BaseDef b) { float w; foreach (var t in b.Tags) if (Weights.TryGetValue(t, out w)) return w; return Weights.TryGetValue("any", out w) ? w : 0; } }
    public sealed class UniqueDef { public string Id, Name, Base, Lore; public float Weight; public int Level; public List<Modifier> Mods = new List<Modifier>(); }
    public sealed class MonsterDef { public string Id, Name; public float Life, Damage, Speed, Turn, Reach, Dash, Radius, Rest, Lead, Xp, Drops; public string Kind; public float FireRes, ColdRes, Armour; }
    public sealed class TraitDef { public string Id, Name; public float Weight; public bool Volatile; public List<Modifier> Mods = new List<Modifier>(); }
    public sealed class NodeDef { public string Id, Name, Kind; public float X, Y; public List<string> Links = new List<string>(); public List<Modifier> Mods = new List<Modifier>(); }
    public sealed class WaveDef { public string Monster; public int Count, Magic, Rare, Level; public string Gift; }
    public sealed class RarityDef { public string Id; public float Weight; public int MinAffixes, MaxAffixes, PerSide; }

    /// All the game's data, read from the JSON files in Data/. Nothing else in the code holds a balance number.
    public sealed class Rules
    {
        public string[] DamageKinds; public float ResistCap, ArmourFactor, ArmourCap; public int BagSize;
        public Dictionary<string, StatDef> Stats = new Dictionary<string, StatDef>();
        public Dictionary<string, SkillDef> Skills = new Dictionary<string, SkillDef>();
        public Dictionary<string, SupportDef> Supports = new Dictionary<string, SupportDef>();
        public List<BaseDef> Bases = new List<BaseDef>(); public List<AffixDef> Affixes = new List<AffixDef>(); public List<UniqueDef> Uniques = new List<UniqueDef>(); public List<RarityDef> Rarities = new List<RarityDef>();
        public string[] First, Last, Slots, Start;
        public Dictionary<string, MonsterDef> Monsters = new Dictionary<string, MonsterDef>(); public List<TraitDef> Traits = new List<TraitDef>(); public List<WaveDef> Waves = new List<WaveDef>();
        public Dictionary<string, NodeDef> Nodes = new Dictionary<string, NodeDef>();
        public bool IsDamageKind(string t) { return Array.IndexOf(DamageKinds, t) >= 0; }
        public BaseDef Base(string id) { return Bases.Find(b => b.Id == id); }

        static List<Modifier> Mods(Json j) { var l = new List<Modifier>(); foreach (var x in j.Items) l.Add(Modifier.Read(x)); return l; }

        /// file(name) returns the text of Data/name.json, so this works in Unity and in the tests alike.
        public static Rules Load(Func<string, string> file)
        {
            var R = new Rules(); var j = Json.Parse(file("rules"));
            R.DamageKinds = j["damageKinds"].Texts(); R.ResistCap = j["resistCap"].Num(75); R.ArmourFactor = j["armourFactor"].Num(8); R.ArmourCap = j["armourCap"].Num(75); R.BagSize = j["bag"].Int(24);
            foreach (var s in j["stats"].Pairs) R.Stats[s.Key] = new StatDef { Id = s.Key, Name = s.Value["name"].Text(s.Key), Percent = s.Value["percent"].Flag(), Base = s.Value["base"].Num(), Min = s.Value["min"].Num(float.MinValue), Max = s.Value["max"].Num(float.MaxValue) };

            j = Json.Parse(file("skills"));
            foreach (var p in j["skills"].Pairs)
            {
                var s = p.Value; var d = new SkillDef { Id = p.Key, Name = s["name"].Text(p.Key), Key = s["key"].Text(""), Clip = s["clip"].Text(), Shape = s["shape"].Text("shot"), Tags = new HashSet<string>(s["tags"].Texts()),
                    Length = s["length"].Num(.5f), Release = s["release"].Num(.2f), Mana = s["mana"].Num(), Cooldown = s["cooldown"].Num(), Crit = s["crit"].Num(5), Speed = s["speed"].Num(15), Life = s["life"].Num(1), Radius = s["radius"].Num(.4f),
                    Splash = s["splash"].Num(), SplashShare = s["splashShare"].Num(), Reach = s["reach"].Num(), Push = s["push"].Num(), Chill = s["chill"].Num(), Projectiles = s["projectiles"].Int(1), Spread = s["spread"].Num(.17f), Walk = s["walk"].Flag(true) };
                foreach (var k in s["damage"].Pairs) d.Damage[k.Key] = k.Value.Num(); R.Skills[p.Key] = d;
            }
            foreach (var p in j["supports"].Pairs) R.Supports[p.Key] = new SupportDef { Id = p.Key, Name = p.Value["name"].Text(p.Key), Any = p.Value["any"].Texts(), Not = p.Value["not"].Texts(), Mods = Mods(p.Value["mods"]) };

            j = Json.Parse(file("items")); R.Slots = j["slots"].Texts(); R.Start = j["start"].Texts(); R.First = j["names"]["first"].Texts(); R.Last = j["names"]["last"].Texts();
            foreach (var p in j["rarities"].Pairs) R.Rarities.Add(new RarityDef { Id = p.Key, Weight = p.Value["weight"].Num(), MinAffixes = p.Value["min"].Int(), MaxAffixes = p.Value["max"].Int(), PerSide = p.Value["side"].Int() });
            foreach (var p in j["bases"].Pairs) R.Bases.Add(new BaseDef { Id = p.Key, Name = p.Value["name"].Text(p.Key), Slot = p.Value["slot"].Text(), Tags = p.Value["tags"].Texts(), Level = p.Value["level"].Int(1), Weight = p.Value["weight"].Num(1), Implicit = Mods(p.Value["mods"]) });
            // one entry per group, with its tiers inside: [level needed, lowest, highest, share of the weight]
            foreach (var p in j["affixes"].Pairs)
            {
                int tiers = 0, i = 0; foreach (var _ in p.Value["tiers"].Items) tiers++;
                foreach (var t in p.Value["tiers"].Items)
                {
                    var n = new List<Json>(t.Items); var a = new AffixDef { Id = p.Key + "_" + (tiers - i), Group = p.Key, Name = p.Value["name"].Text(p.Key), Prefix = p.Value["side"].Text() == "prefix", Tier = tiers - i, Level = n[0].Int(), Min = n[1].Num(), Max = n[2].Num(), Mod = Modifier.Read(p.Value["mod"]) };
                    foreach (var w in p.Value["weights"].Pairs) a.Weights[w.Key] = w.Value.Num() * n[3].Num(); R.Affixes.Add(a); i++;
                }
            }
            foreach (var p in j["uniques"].Pairs) R.Uniques.Add(new UniqueDef { Id = p.Key, Name = p.Value["name"].Text(p.Key), Base = p.Value["base"].Text(), Lore = p.Value["lore"].Text(""), Weight = p.Value["weight"].Num(1), Level = p.Value["level"].Int(1), Mods = Mods(p.Value["mods"]) });

            j = Json.Parse(file("monsters"));
            foreach (var p in j["monsters"].Pairs) { var m = p.Value; R.Monsters[p.Key] = new MonsterDef { Id = p.Key, Name = m["name"].Text(p.Key), Life = m["life"].Num(), Damage = m["damage"].Num(), Kind = m["kind"].Text("physical"), Speed = m["speed"].Num(), Turn = m["turn"].Num(5), Reach = m["reach"].Num(), Dash = m["dash"].Num(), Radius = m["radius"].Num(.4f), Rest = m["rest"].Num(.5f), Lead = m["lead"].Num(), Xp = m["xp"].Num(), Drops = m["drops"].Num(), FireRes = m["fireResistance"].Num(), ColdRes = m["coldResistance"].Num(), Armour = m["armour"].Num() }; }
            foreach (var p in j["traits"].Pairs) R.Traits.Add(new TraitDef { Id = p.Key, Name = p.Value["name"].Text(p.Key), Weight = p.Value["weight"].Num(1), Volatile = p.Value["volatile"].Flag(), Mods = Mods(p.Value["mods"]) });
            foreach (var w in j["waves"].Items) R.Waves.Add(new WaveDef { Monster = w["monster"].Text(), Count = w["count"].Int(1), Magic = w["magic"].Int(), Rare = w["rare"].Int(), Level = w["level"].Int(1), Gift = w["gift"].Text() });

            j = Json.Parse(file("passives"));
            foreach (var p in j["nodes"].Pairs) R.Nodes[p.Key] = new NodeDef { Id = p.Key, Name = p.Value["name"].Text(p.Key), Kind = p.Value["kind"].Text("small"), X = p.Value["x"].Num(), Y = p.Value["y"].Num(), Mods = Mods(p.Value["mods"]) };
            foreach (var l in j["links"].Items) { var t = l.Texts(); foreach (var x in t) if (!R.Nodes.ContainsKey(x)) throw new FormatException("passives.json links to a missing node: " + x); R.Nodes[t[0]].Links.Add(t[1]); R.Nodes[t[1]].Links.Add(t[0]); }
            return R;
        }

        /// What is wrong with the data, in words. Empty when all is well.
        public List<string> Problems()
        {
            var bad = new List<string>(); var whens = new HashSet<string> { "standing", "afterDodge", "lowLife" };
            Action<string, IEnumerable<Modifier>> mods = (who, list) => { foreach (var m in list) {
                if (!Stats.ContainsKey(m.Stat)) bad.Add(who + ": there is no stat called " + m.Stat);
                if (m.When != null && !whens.Contains(m.When)) bad.Add(who + ": unknown condition " + m.When);
                if (m.Type == ModType.Flat && m.Stat == "damage" && Array.FindIndex(m.Tags, IsDamageKind) < 0) bad.Add(who + ": flat damage must say which kind");
                if (m.Type == ModType.Gain) { int a = Array.IndexOf(DamageKinds, m.From), b = Array.IndexOf(DamageKinds, m.To); if (a < 0 || b < 0) bad.Add(who + ": gains from or to an unknown kind of damage"); else if (b <= a) bad.Add(who + ": damage may only turn into a later kind in damageKinds, or it could go round in circles"); }
                foreach (var t in m.Tags) { bool known = IsDamageKind(t); foreach (var s in Skills.Values) known |= s.Tags.Contains(t); if (!known) bad.Add(who + ": no skill has the tag " + t); } } };
            foreach (var s in Skills.Values) { if (s.Release <= 0 || s.Release >= s.Length) bad.Add(s.Id + ": release must be inside its length"); foreach (var k in s.Damage.Keys) { if (!IsDamageKind(k)) bad.Add(s.Id + ": unknown damage " + k); else if (!s.Tags.Contains(k)) bad.Add(s.Id + ": deals " + k + " but lacks that tag"); } }
            foreach (var s in Supports.Values) { mods(s.Id, s.Mods); int n = 0; foreach (var k in Skills.Values) if (s.Fits(k)) n++; if (n == 0) bad.Add(s.Id + ": fits no skill"); }
            foreach (var b in Bases) { mods(b.Id, b.Implicit); if (Array.IndexOf(Slots, b.Slot) < 0) bad.Add(b.Id + ": there is no slot " + b.Slot); int p = 0, q = 0; var g = new HashSet<string>(); foreach (var a in Affixes) if (a.Level <= 1 && a.WeightOn(b) > 0 && g.Add(a.Group)) { if (a.Prefix) p++; else q++; } if (p < 3 || q < 3) bad.Add(b.Id + ": only " + p + " prefixes and " + q + " suffixes can roll on it at level 1; it needs three of each"); }
            foreach (var a in Affixes) { mods(a.Id, new[] { a.Mod }); if (a.Min > a.Max) bad.Add(a.Id + ": its lowest value is above its highest"); bool any = false; foreach (var b in Bases) any |= a.WeightOn(b) > 0; if (!any) bad.Add(a.Id + ": can never appear"); }
            foreach (var u in Uniques) { mods(u.Id, u.Mods); if (Base(u.Base) == null) bad.Add(u.Id + ": there is no base " + u.Base); }
            foreach (var s in Start) if (Base(s) == null) bad.Add("start: there is no base " + s);
            foreach (var t in Traits) mods(t.Id, t.Mods);
            foreach (var w in Waves) { if (!Monsters.ContainsKey(w.Monster)) bad.Add("a wave asks for a missing monster: " + w.Monster); if (w.Magic + w.Rare > w.Count) bad.Add("a wave has more special monsters than monsters"); }
            foreach (var n in Nodes.Values) mods(n.Id, n.Mods);
            if (!Nodes.ContainsKey("start")) bad.Add("passives: there is no node called start"); else foreach (var n in new Passives(this).Unreachable()) bad.Add("passives: " + n + " cannot be reached from start");
            return bad;
        }
    }

    /// The passive tree: which nodes are taken, and whether one may be taken or given back.
    public sealed class Passives
    {
        readonly Rules R; public readonly HashSet<string> Taken = new HashSet<string> { "start" }; public int Points;
        public Passives(Rules r) { R = r; }
        public bool CanTake(string id) { if (Points <= 0 || Taken.Contains(id) || !R.Nodes.ContainsKey(id)) return false; foreach (var l in R.Nodes[id].Links) if (Taken.Contains(l)) return true; return false; }
        public bool Take(string id) { if (!CanTake(id)) return false; Taken.Add(id); Points--; return true; }
        /// Only if everything else that is taken still connects to the start.
        public bool CanGiveBack(string id) { if (id == "start" || !Taken.Contains(id)) return false; var left = new HashSet<string>(Taken); left.Remove(id); return Reach(left).Count == left.Count; }
        public bool GiveBack(string id) { if (!CanGiveBack(id)) return false; Taken.Remove(id); Points++; return true; }
        HashSet<string> Reach(HashSet<string> inside) { var seen = new HashSet<string> { "start" }; var q = new Queue<string>(seen); while (q.Count > 0) foreach (var l in R.Nodes[q.Dequeue()].Links) if ((inside == null || inside.Contains(l)) && seen.Add(l)) q.Enqueue(l); return seen; }
        public IEnumerable<string> Unreachable() { var r = Reach(null); foreach (var n in R.Nodes.Keys) if (!r.Contains(n)) yield return n; }
        /// The shortest way from what is taken to this node, ending with it. Empty if it is already taken.
        public List<string> PathTo(string id)
        {
            var path = new List<string>(); if (Taken.Contains(id)) return path; var from = new Dictionary<string, string>(); var q = new Queue<string>(Taken); foreach (var t in Taken) from[t] = null;
            while (q.Count > 0 && !from.ContainsKey(id)) { var n = q.Dequeue(); foreach (var l in R.Nodes[n].Links) if (!from.ContainsKey(l)) { from[l] = n; q.Enqueue(l); } }
            if (from.ContainsKey(id)) for (var n = id; from[n] != null; n = from[n]) path.Insert(0, n); return path;
        }
        public IEnumerable<Modifier> Mods() { foreach (var t in Taken) foreach (var m in R.Nodes[t].Mods) yield return m.With(m.Value, R.Nodes[t].Name); }
    }
}
