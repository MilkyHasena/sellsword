// Runs the rules and the fight without Unity:  dotnet run -c Release --project unity/Tools/Check [test|builds|loot|play|all]
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using Sellsword.Core;

static class Program
{
    static int bad; static Rules R;
    static void Is(string what, bool ok, string more = "") { Console.WriteLine((ok ? "  ok    " : "  WRONG ") + what + (more == "" ? "" : "  (" + more + ")")); if (!ok) bad++; }
    static bool Near(float a, float b, float e = .001f) { return Math.Abs(a - b) <= e * Math.Max(1, Math.Abs(b)); }
    static Modifier Mod(string stat, ModType t, float v, params string[] tags) { return new Modifier { Stat = stat, Type = t, Value = v, Tags = tags }; }

    static int Main(string[] a)
    {
        string dir = AppContext.BaseDirectory; while (dir != null && !Directory.Exists(Path.Combine(dir, "Assets/Sellsword/Data"))) dir = Path.GetDirectoryName(dir.TrimEnd('/', '\\'));
        if (dir == null) { Console.WriteLine("Cannot find Assets/Sellsword/Data"); return 2; }
        R = Rules.Load(n => File.ReadAllText(Path.Combine(dir, "Assets/Sellsword/Data", n + ".json"))); string what = a.Length > 0 ? a[0] : "all";
        if (what == "test" || what == "all") Tests(); if (what == "builds" || what == "all") Builds(); if (what == "loot" || what == "all") Loot(); if (what == "play" || what == "all") Play();
        Console.WriteLine(bad == 0 ? "\nAll good." : "\n" + bad + " thing(s) wrong."); return bad == 0 ? 0 : 1;
    }

    static void Tests()
    {
        Console.WriteLine("DATA"); var p = R.Problems(); foreach (var x in p) Console.WriteLine("        " + x); Is("no problems in the data files", p.Count == 0);
        Console.WriteLine("NUMBERS"); var s = new StatSheet(R);
        s.Mods.Add(Mod("damage", ModType.Increased, 200)); s.Mods.Add(Mod("damage", ModType.More, 100)); Is("1000 with 200% increased and 100% more is 6000", Near(1000 * s.Scale("damage"), 6000));
        s.Mods.Clear(); s.Mods.Add(Mod("damage", ModType.Increased, 300)); Is("1000 with 300% increased is 4000", Near(1000 * s.Scale("damage"), 4000));
        s.Mods.Add(Mod("damage", ModType.Increased, 40)); Is("40% increased on top of 300% gives 4.4 times", Near(s.Scale("damage"), 4.4f)); s.Mods[1] = Mod("damage", ModType.More, 40); Is("40% more on top of 300% gives 5.6 times", Near(s.Scale("damage"), 5.6f));
        s.Mods.Clear(); s.Mods.Add(Mod("damage", ModType.Increased, 50, "fire")); var fire = Combat.Work(R, R.Skills["fire_bolt"], s, null); var loose = Combat.Work(R, R.Skills["loose"], s, null); Is("fire bonuses raise Fire Bolt and not the crossbow", Near(fire.Total, 30) && Near(loose.Total, 10), fire.Total + ", " + loose.Total);
        s.Mods.Clear(); s.Mods.Add(Mod("damage", ModType.Increased, 100, "fire")); var k = Combat.Work(R, R.Skills["loose"], s, new[] { R.Supports["kindling"] }); Is("extra fire comes from the base hit and grows with fire bonuses only", Near(k.Damage[0], 10) && Near(k.Damage[2], 7), k.Damage[0] + " + " + k.Damage[2]);
        s.Mods.Clear(); s.Mods.Add(new Modifier { Stat = "damage", Type = ModType.More, Value = 40, When = "standing" }); float calm = s.Scale("damage"); s.Now.Add("standing"); Is("a condition counts only while it is true", Near(calm, 1) && Near(s.Scale("damage"), 1.4f));
        s = new StatSheet(R); s.Mods.Add(Mod("fireResistance", ModType.Flat, 300)); Is("resistance stops at its cap", Near(Combat.After(R, new float[] { 0, 0, 100 }, s), 25)); s.Mods.Add(Mod("armour", ModType.Flat, 80)); Is("armour matters less against big hits", Near(Combat.After(R, new float[] { 10, 0, 0 }, s), 5) && Near(Combat.After(R, new float[] { 100, 0, 0 }, s), 90.909f));
        Is("Split fits shots and not Frost Ring", R.Supports["split"].Fits(R.Skills["fire_bolt"]) && !R.Supports["split"].Fits(R.Skills["frost_ring"])); Is("Kindling refuses spells", !R.Supports["kindling"].Fits(R.Skills["fire_bolt"]));
        var w = Combat.Work(R, R.Skills["frost_ring"], new StatSheet(R), new[] { R.Supports["wide"] }); Is("area grows the ground covered, so the reach grows by its square root", Near(w.AreaScale, (float)Math.Sqrt(1.6)));
        Console.WriteLine("TEXT"); Is("texts are made from the numbers", R.Supports["weight"].Mods[0].Text(R) == "45% more damage" && R.Uniques[0].Mods[1].Text(R) == "40% less damage taken while standing still", R.Uniques[0].Mods[1].Text(R));
        Console.WriteLine("PASSIVES"); var t = new Passives(R) { Points = 3 }; Is("a far node cannot be taken", !t.Take("pyre")); Is("the way to Pyre is 3 steps", t.PathTo("pyre").Count == 3, string.Join(" > ", t.PathTo("pyre"))); foreach (var n in t.PathTo("pyre")) t.Take(n); Is("following it takes it", t.Taken.Contains("pyre") && t.Points == 0); Is("a node others hang from cannot be given back", !t.CanGiveBack("fire1") && t.CanGiveBack("pyre"));
        Console.WriteLine("ITEMS"); var m = new ItemMaker(R, new Rng(5)); bool ok = true; for (int i = 0; i < 40000; i++) { var it = m.Make(1 + i % 12); int pre = it.Affixes.Count(x => x.Affix.Prefix), suf = it.Affixes.Count - pre, side = R.Rarities.Find(x => x.Id == it.Rarity).PerSide; ok &= pre <= side && suf <= side && it.Affixes.Select(x => x.Affix.Group).Distinct().Count() == it.Affixes.Count && it.Affixes.All(x => x.Affix.Level <= it.Level && x.Value >= x.Affix.Min && x.Value <= x.Affix.Max && x.Affix.WeightOn(it.Base) > 0) && (it.Rarity != "rare" || it.Affixes.Count >= 4); } Is("40,000 items all keep to the rules", ok);
        var W = new World(R, 1); W.P.Gear.Bag.Clear(); for (int i = 0; i < R.BagSize; i++) W.P.Gear.Add(m.Make(1)); W.Lay(m.Make(1), W.P.At); Is("a full bag refuses and says so", !W.PickUp(W.Drops[0]) && W.News.Any(x => x.What == Ev.BagFull)); var top = W.P.Gear.Bag[0]; W.Throw(top); Is("a thrown item lies on the ground and can be taken again", W.Drops.Any(x => x.Item == top) && W.PickUp(W.Drops.Find(x => x.Item == top)) && W.P.Gear.Bag[0] == top); int lying = W.Drops.Count; for (int i = 0; i < 60; i++) W.Tick(new Wish()); Is("nothing is picked up by itself", W.Drops.Count == lying);
        Console.WriteLine("THE FIGHT");
        W = new World(R, 1); W.P.RollT = .1f; float life = W.P.Life; var hit = new float[] { 20, 0, 0 }; W.HurtPlayer(hit, HitKind.Strike, new Vec(0, 1)); W.HurtPlayer(hit, HitKind.Projectile, new Vec(0, 1)); bool slips = W.P.Life == life; W.HurtPlayer(hit, HitKind.Area, new Vec(0, 1)); Is("a roll slips past strikes and projectiles, not areas", slips && W.P.Life < life);
        W = new World(R, 1) { Pause = 999 }; for (int i = 0; i < 8; i++) W.Tick(new Wish { Aim = new Vec(0, 5), Skill = i == 0 ? "fire_bolt" : null }); bool casting = W.P.Act != null; float mana = W.P.Mana; W.Tick(new Wish { Aim = new Vec(0, 5), Dodge = true }); Is("a dodge breaks a spell off and it costs nothing", casting && W.P.Act == null && W.P.Rolling && W.P.Mana >= mana && W.Shots.Count == 0);
        W = new World(R, 1) { Pause = 999 }; W.P.At = new Vec(-3, -10); var at0 = W.P.At; W.Tick(new Wish { Dodge = true, Move = new Vec(1, 0) }); while (W.P.Rolling) W.Tick(new Wish()); for (int i = 0; i < 30; i++) W.Tick(new Wish()); Is("a roll covers about 3.7 m", Math.Abs((W.P.At - at0).Length - 3.7f) < .15f, (W.P.At - at0).Length.ToString("0.00"));
        foreach (var g in new[] { (false, 3.5f, "jogs"), (true, 5.8f, "sprints") }) { W = new World(R, 1) { Pause = 999 }; W.P.Gear.Worn.Clear(); W.P.Rebuild(); W.P.At = new Vec(-10, -10); for (int i = 0; i < 90; i++) W.Tick(new Wish { Move = new Vec(1, 0), Aim = new Vec(13, -10), Sprint = g.Item1 }); Is("he " + g.Item3 + " at " + g.Item2 + " m/s", Near(W.P.Vel.Length, g.Item2, .02f), W.P.Vel.Length.ToString("0.00")); }
        ulong h1 = Run(new World(R, 77), 1, 1, 40).Hash, h2 = Run(new World(R, 77), 1, 1, 40).Hash, h3 = Run(new World(R, 78), 1, 1, 40).Hash; Is("the same seed gives the same fight, another seed another one", h1 == h2 && h1 != h3);
        int stuck = 0, tries = 0; foreach (var c in new World(R, 1).Pillars) for (int d = 0; d < 24; d++) { var q = new World(R, 3) { Pause = 999 }; q.P.At = q.Keep(c.At + Vec.At(d * M.Pi / 12) * 3, .4f); var e = q.Spawn(R.Monsters["husk"], "plain", 1, q.Keep(c.At - Vec.At(d * M.Pi / 12) * 4, .4f)); e.State = Doing.Chase; tries++; int i = 0; for (; i < 600 && e.State != Doing.Lunge; i++) { q.P.Safe = 1; q.Tick(new Wish()); } if (i == 600) stuck++; } Is("a husk finds its way round every pillar", stuck == 0, (tries - stuck) + " of " + tries);
        W = new World(R, 1) { Pause = 999 }; for (int i = 0; i < 200; i++) W.Spawn(R.Monsters["husk"], "plain", 1, W.Keep(new Vec(-13 + i % 20 * 1.3f, -13 + i / 20 * 2.6f), .4f)).State = Doing.Chase; var sw = Stopwatch.StartNew(); for (int i = 0; i < 600; i++) { W.P.Safe = 1; W.Tick(new Wish()); } Is("200 husks at once think in well under a frame", sw.Elapsed.TotalMilliseconds / 600 < 4, (sw.Elapsed.TotalMilliseconds / 600).ToString("0.00") + " ms of 16.7");
    }

    /// Sample characters, so that a change in the data shows at once what it did to each of them.
    static void Builds()
    {
        Console.WriteLine("\nSAMPLE CHARACTERS                    a hit  per second  mana/s  life  tough (claws)  tough (fire)");
        var list = new List<(string name, string skill, string[] sup, string[] worn, string[] nodes)> {
            ("Crossbow, plain","loose",new string[0],new string[0],new string[0]), ("Crossbow, Split and Haste","loose",new[]{"split","haste"},new string[0],new string[0]), ("Crossbow, Marksman","loose",new[]{"weight","kindling"},new[]{"threefold"},new[]{"bolt1","bolt2","bolt3","marksman"}),
            ("Crossbow, Long Watch, standing","loose",new[]{"weight"},new[]{"long_watch"},new[]{"life1","life2","armour1","veteran","unmoved"}), ("Fire Bolt, plain","fire_bolt",new string[0],new string[0],new string[0]), ("Fire Bolt, Pyre","fire_bolt",new[]{"wide","weight"},new string[0],new[]{"fire1","fire2","pyre"}),
            ("Fire Bolt, Split","fire_bolt",new[]{"split","haste"},new string[0],new[]{"fire1","fire2"}), ("Frost Ring, Rime","frost_ring",new[]{"wide","weight"},new string[0],new[]{"mana1","mana2","frost1","frost2","rime"}) };
        foreach (var b in list)
        {
            var w = new World(R, 1); foreach (var u in b.worn) { var d = R.Uniques.Find(x => x.Id == u); w.P.Gear.Dress(new Item { Base = R.Base(d.Base), Unique = d, Name = d.Name, Rarity = "unique", Level = 1 }); } foreach (var n in b.nodes) { w.P.Passives.Points = 1; if (!w.P.Passives.Take(n)) Is(b.name + " can take " + n, false); } w.P.Rebuild(); foreach (var s in b.sup) if (!w.P.Toggle(b.skill, s)) Is(b.name + " can use " + s, false); if (b.name.Contains("standing")) w.P.Sheet.Now.Add("standing");
            var x1 = w.P.Numbers(b.skill); Console.WriteLine("  " + b.name.PadRight(34) + (x1.Total * x1.Projectiles).ToString("0.0").PadLeft(6) + (x1.Average * x1.Projectiles * x1.UsesPerSecond).ToString("0.0").PadLeft(12) + (x1.Mana * x1.UsesPerSecond).ToString("0.0").PadLeft(8) + w.P.MaxLife.ToString("0").PadLeft(6) + Combat.Toughness(R, w.P.Sheet, "physical", 22).ToString("0").PadLeft(15) + Combat.Toughness(R, w.P.Sheet, "fire", 22).ToString("0").PadLeft(14));
        }
    }

    static void Loot()
    {
        var sw = Stopwatch.StartNew(); const int kills = 1000000; var rng = new Rng(9); var m = new ItemMaker(R, rng); var c = new Dictionary<string, int>(); int drops = 0, wear = 0, rares = 0; var d = R.Monsters["husk"];
        for (int i = 0; i < kills; i++) { if (!rng.Chance(d.Drops)) continue; drops++; var it = m.Make(6); c[it.Rarity] = c.TryGetValue(it.Rarity, out var n) ? n + 1 : 1; if (it.Rarity == "rare") { rares++; if (it.Affixes.Count(a => a.Affix.Tier <= 2) >= 3) wear++; } }
        Console.WriteLine("\nLOOT  a million plain husks at level 6, in " + sw.Elapsed.TotalSeconds.ToString("0.0") + " s: " + drops + " items"); foreach (var r in R.Rarities) Console.WriteLine("  " + r.Id.PadRight(8) + (100f * c[r.Id] / drops).ToString("0.0").PadLeft(6) + "% of items, one in " + (kills / c[r.Id]) + " kills"); Console.WriteLine("  " + (100f * wear / rares).ToString("0") + "% of rare items have three or more good affixes");
    }

    struct Result { public bool Won; public float Time, Life; public int Hits, Items, Wave; public ulong Hash; }
    /// A scripted player. skill 0: stands and shoots. 1: average, slow to react. 2: quick.
    static Result Run(World w, int skill, ulong seed, float limit = 240, bool gear = true)
    {
        var rng = new Rng(seed * 31 + 7); var r = new Result(); float ask = 0, react = skill == 2 ? .16f : .3f, seen = 0; Vec jitter = new Vec(); int orbit = 1; bool sees = true; ulong h = 17; int n = 0;
        while (!w.Over && w.Time < limit)
        {
            Enemy near = null, threat = null; foreach (var e in w.Enemies) { if (e.State == Doing.Dead) continue; float l = (e.At - w.P.At).Length; if (near == null || l < (near.At - w.P.At).Length) near = e; if (e.State == Doing.Lunge && e.T > .02f && e.T < .6f && l < 3.6f) threat = e; }
            if (n++ % 30 == 0) { jitter = new Vec(rng.Range(-1, 1), rng.Range(-1, 1)) * (skill == 2 ? .15f : .6f); if (rng.Chance(.12f)) orbit = -orbit; }
            var q = new Wish { Aim = near != null ? near.At + jitter : w.P.At + new Vec(0, 3) }; if (threat != null && seen == 0) { sees = rng.Chance(skill == 2 ? .95f : .55f); react = skill == 2 ? rng.Range(.15f, .24f) : rng.Range(.28f, .55f); } seen = threat != null ? seen + World.Step : 0; ask -= World.Step;
            if (skill > 0)
            {
                if (near != null) { var d = near.At - w.P.At; var side = new Vec(d.z, -d.x).Unit * orbit; q.Move = (side + d.Unit * (d.Length < 5 ? -.7f : d.Length > 8 ? .6f : 0)).Unit; q.Attack = near.Alive && d.Length < 14 && (skill == 2 || rng.Value() < .97f); if (near.Alive && ask <= 0) { ask = skill == 2 ? .5f : 1.6f; q.Skill = d.Length < 3 && w.P.Mana > 14 ? "frost_ring" : "fire_bolt"; } var mid = w.P.At * -1; if (w.P.At.Length > 10) q.Move = (q.Move + mid.Unit * 1.2f).Unit; }
                else if (w.Drops.Count > 0) { var d = w.Drops.OrderBy(x => (x.At - w.P.At).Length).First(); q.Move = (d.At - w.P.At).Unit; q.Aim = d.At; var c = w.Pillars.FirstOrDefault(x => (x.At - w.P.At).Length < x.Radius + 1); if (c.Radius > 0) q.Move = (q.Move + new Vec(q.Move.z, -q.Move.x)).Unit; }
                if (sees && seen > react && !w.P.Rolling) { var d = (w.P.At - threat.At).Unit; q.Move = (new Vec(d.z, -d.x) * orbit + d * .3f).Unit; q.Dodge = true; }
                foreach (var f in w.Fuses) if ((f.At - w.P.At).Length < f.Radius + .6f) q.Move = (w.P.At - f.At).Unit;
                q.Drink = w.P.Life < w.P.MaxLife * .45f;
                var near2 = w.Nearest(); if (gear && near2 != null && w.PickUp(near2)) { r.Items++; var it = w.P.Gear.Bag[0]; Item old; w.P.Gear.Worn.TryGetValue(it.Slot, out old); if (old == null || Rank(it) > Rank(old)) w.P.Gear.Wear(it); }
            }
            else q.Attack = near != null;
            w.Tick(q); foreach (var x in w.News) if (x.What == Ev.PlayerHurt) r.Hits++;
            h = h * 1099511628211UL + (ulong)BitConverter.SingleToInt32Bits(w.P.At.x) + (ulong)BitConverter.SingleToInt32Bits(w.P.Life) * 7 + (ulong)w.Kills;
            if (float.IsNaN(w.P.At.x) || Math.Abs(w.P.At.x) > w.Half) throw new Exception("he left the arena");
        }
        r.Won = w.Won; r.Time = w.Time; r.Life = w.P.Life; r.Wave = w.Wave + 1; r.Hash = h; return r;
    }
    static int Rank(Item i) { return i.Rarity == "unique" ? 5 : i.Rarity == "rare" ? 4 : i.Rarity == "magic" ? 2 : 1; }
    static void Play()
    {
        Console.WriteLine("\nSCRIPTED PLAYERS  40 runs each"); var names = new[] { "stands still and shoots", "slow, shaky aim", "quick" };
        for (int s = 0; s < 3; s++) { var l = Enumerable.Range(1, 40).AsParallel().Select(i => Run(new World(R, (ulong)i), s, (ulong)i)).ToList(); Console.WriteLine("  " + names[s].PadRight(26) + "won " + l.Count(x => x.Won).ToString().PadLeft(2) + " of 40, " + l.Average(x => x.Time).ToString("0") + " s, hit " + l.Average(x => x.Hits).ToString("0.0") + " times, reached wave " + l.Average(x => x.Wave).ToString("0.0") + ", took " + l.Average(x => x.Items).ToString("0.0") + " items"); }
    }
}
