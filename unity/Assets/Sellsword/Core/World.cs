using System;
using System.Collections.Generic;

namespace Sellsword.Core
{
    /// What the player asks for during one step. The same whether it comes from a keyboard, a pad or a test.
    public struct Wish { public Vec Move, Aim; public bool Attack, Sprint, Dodge, Drink; public string Skill; }

    public enum Ev { Shot, CastStart, CastBroken, Release, Ring, ShotHit, Burst, EnemyHurt, EnemyDied, EnemySpawn, WindUp, Lunge, PlayerHurt, PlayerDied, DodgeStart, DodgeLand, FuseLit, FuseBlast, Drop, Picked, BagFull, NoMana, Drink, Wave, Won, Lost }
    /// Something that happened. Pictures and sounds are made from these; the fight never calls them directly.
    public struct Happening { public Ev What; public Vec At, Dir; public float Amount; public bool Crit; public string Id; public Enemy Who; public Item Item; }

    public sealed class Shot { public Vec At, Was, Dir; public float Life; public SkillNumbers N; public readonly HashSet<Enemy> Hit = new HashSet<Enemy>(); public bool Done; }
    public sealed class Drop { public Item Item; public Vec At; public float Age; }
    public sealed class Fuse { public Vec At; public float Radius, Time, Damage; public string Kind; }
    public struct Pillar { public Vec At; public float Radius; public Pillar(float x, float z, float r) { At = new Vec(x, z); Radius = r; } }

    /// How he moves. The clip speeds must match the clips, or his feet slide (see character/export/gaits.js).
    public static class Feel
    {
        public const float Start = 14, Stop = 13, Turn = 20, Face = 13, Body = .36f, Buffer = .26f, ShotHold = .75f;
        public const float RollFar = 3.7f, RollTime = .72f, RollClip = .86f, RollSafe = .74f, RollCool = .05f, RollSteer = .07f, AfterDodge = 1.5f;
        public const float SafeAfterHit = .9f, Stagger = .26f, HitPush = 3.1f, Chilled = .62f, StandAfter = .8f, Sprint = 5.8f, WalkPace = 1.1f;
        public static float Walk(float phi) { float c = (float)Math.Cos(phi); return 1.55f + .35f * Math.Max(c, 0) - .10f * Math.Max(-c, 0); }
        public static float WalkCycle(float phi) { float c = (float)Math.Cos(phi); return .80f + .13f * Math.Max(c, 0) + .06f * Math.Max(-c, 0); }
        public static float Jog(float phi) { float c = (float)Math.Cos(phi); return 2.9f + .6f * Math.Max(c, 0) - .4f * Math.Max(-c, 0); }
        public static float JogCycle(float phi) { float c = (float)Math.Cos(phi); return .64f + .06f * Math.Max(c, 0) + .02f * Math.Max(-c, 0); }
        public const float SprintCycle = .56f;
        static readonly float[] pu = { 0, .13f, .24f, .44f, .58f, .70f, .82f, 1 }, pv = { .18f, .88f, 1, .90f, .62f, .24f, .05f, 0 }, travel = Travel();
        static float Shape(float u) { for (int i = 1; i < pu.Length; i++) if (u <= pu[i]) { float k = (u - pu[i - 1]) / (pu[i] - pu[i - 1]); return pv[i - 1] + (pv[i] - pv[i - 1]) * k * k * (3 - 2 * k); } return 0; }
        static float[] Travel() { var t = new float[201]; for (int i = 1; i <= 200; i++) t[i] = t[i - 1] + Shape((i - .5f) / 200); return t; }
        /// How much of the roll's distance is behind him, 0 to 1: push off, carry through, bleed off.
        public static float RollDone(float u) { u = M.Clamp(u, 0, 1) * 200; int i = Math.Min(199, (int)u); return (travel[i] + (travel[i + 1] - travel[i]) * (u - i)) / travel[200]; }
    }

    public sealed class Player
    {
        public Vec At, Was, Vel, RollDir; public float WasYaw, Yaw, AimYaw, Life, Mana, Safe, Stun, Chill, Aiming, RollT = -1, DeadT = -1, Still, Edge;
        public Vec Aim; public SkillNumbers Act; public float ActT; public bool Released, Sprinting; public string LastShotHand;
        public int Flask = 3, KillsToFlask; public float Healing, HealLeft; internal float Dodge, Cool, AttackAsk, SkillAsk; internal string Asked;
        public readonly Dictionary<string, float> Cooldowns = new Dictionary<string, float>();
        public readonly StatSheet Sheet; public readonly Gear Gear; public readonly Passives Passives; public readonly Dictionary<string, List<SupportDef>> Supports = new Dictionary<string, List<SupportDef>>();
        public bool Rolling { get { return RollT >= 0; } } public bool Dead { get { return DeadT >= 0; } }
        /// While this holds, strikes and projectiles miss him. Areas do not.
        public bool Slipping { get { return Rolling && RollT < Feel.RollTime * Feel.RollSafe; } }
        readonly Rules R;
        public Player(Rules r) { R = r; Sheet = new StatSheet(r); Gear = new Gear(r); Passives = new Passives(r); foreach (var s in r.Skills.Keys) Supports[s] = new List<SupportDef>(); Gear.Changed += Rebuild; }
        public float MaxLife { get { return Sheet.Get("life"); } } public float MaxMana { get { return Sheet.Get("mana"); } }
        public void Rebuild() { Sheet.Mods.Clear(); Sheet.Mods.AddRange(Gear.Mods()); Sheet.Mods.AddRange(Passives.Mods()); Life = Math.Min(Life, MaxLife); Mana = Math.Min(Mana, MaxMana); }
        public SkillNumbers Numbers(string skill) { return Combat.Work(R, R.Skills[skill], Sheet, Supports[skill]); }
        /// Puts a support in, or takes it out. A skill holds two.
        public bool Toggle(string skill, string support) { var l = Supports[skill]; var s = R.Supports[support]; if (l.Remove(s)) return true; if (l.Count >= 2 || !s.Fits(R.Skills[skill])) return false; l.Add(s); return true; }
    }

    public enum Doing { Rise, Chase, Lunge, Hit, Dead }
    public sealed class Enemy
    {
        public MonsterDef Def; public StatSheet Sheet; public string Rarity = "plain", Name; public readonly List<TraitDef> Traits = new List<TraitDef>(); public int Level;
        public Vec At, Was, Push; public float WasYaw, Yaw, Life, MaxLife, T, Speed, Rate = 1, ChillT, Quick = 1; public Doing State = Doing.Rise; public int Number;
        internal float Rest, Steady, DashFar; internal bool Struck; internal int Side;
        public bool Alive { get { return State != Doing.Dead && !(State == Doing.Rise && T < 1.9f); } }
        // the lunge, in seconds at normal speed: raise the arms, leap, claw
        public const float Leap0 = .46f, Leap1 = .70f, Claw0 = .54f, Claw1 = .78f, LungeLength = 1.42f, RiseLength = 2.55f, HitLength = .5f, DeadLength = 2.9f;
    }

    /// The whole fight. Give it a wish 60 times a second and read back where everything is and what happened.
    /// The same seed and the same wishes always give the same fight.
    public sealed class World
    {
        public const float Step = 1f / 60, Reach = 1.7f;
        public readonly Rules R; public readonly Rng Rng; public readonly ItemMaker Maker; public readonly Player P;
        public readonly List<Enemy> Enemies = new List<Enemy>(); public readonly List<Shot> Shots = new List<Shot>(); public readonly List<Drop> Drops = new List<Drop>(); public readonly List<Fuse> Fuses = new List<Fuse>(); public readonly List<Happening> News = new List<Happening>();
        public readonly float Half = 14; public readonly Pillar[] Pillars = { new Pillar(-6, -5, .9f), new Pillar(6, -5, .9f), new Pillar(-6, 5, .9f), new Pillar(6, 5, .9f), new Pillar(0, 0, 1.5f) };
        public int Wave = -1, Kills; public float Time, Pause = 2.5f; public bool Won, Over; float turn; int number;

        public World(Rules r, ulong seed) { R = r; Rng = new Rng(seed); Maker = new ItemMaker(r, Rng); P = new Player(r); foreach (var s in r.Start) P.Gear.Dress(Maker.Plain(s)); Restart(); }
        /// A new run. He keeps what he carries and wears.
        public void Restart() { Enemies.Clear(); Shots.Clear(); Drops.Clear(); Fuses.Clear(); Wave = -1; Kills = 0; Time = 0; Pause = 2.5f; Won = Over = false; P.At = P.Was = new Vec(0, -4); P.Vel = new Vec(); P.DeadT = P.RollT = -1; P.Act = null; P.Rebuild(); P.Life = P.MaxLife; P.Mana = P.MaxMana; P.Flask = 3; P.KillsToFlask = 0; P.HealLeft = P.Safe = P.Stun = P.Chill = P.Aiming = P.Edge = P.Still = 0; P.Cooldowns.Clear(); P.Asked = null; P.AttackAsk = P.Dodge = 0; }
        void Tell(Ev e, Vec at, Vec dir = default(Vec), float amount = 0, string id = null, Enemy who = null, Item item = null, bool crit = false) { News.Add(new Happening { What = e, At = at, Dir = dir, Amount = amount, Id = id, Who = who, Item = item, Crit = crit }); }

        public void Tick(Wish w)
        {
            const float dt = Step; News.Clear(); turn -= dt; if (!Over) Time += dt;
            // where things were one step ago, so that pictures can be drawn in between
            P.Was = P.At; P.WasYaw = P.Yaw; foreach (var e in Enemies) { e.Was = e.At; e.WasYaw = e.Yaw; } foreach (var s in Shots) s.Was = s.At;
            PlayerStep(w, dt);
            for (int i = 0; i < Enemies.Count; i++) EnemyStep(Enemies[i], dt);
            Enemies.RemoveAll(e => e.State == Doing.Dead && e.T >= Enemy.DeadLength);
            ShotStep(dt); FuseStep(dt); foreach (var d in Drops) d.Age += dt; WaveStep(dt);
        }

        // ---- the player
        void PlayerStep(Wish w, float dt)
        {
            var p = P; if (p.Dead) { p.DeadT += dt; p.Vel = p.Vel * (1 - M.Damp(7, dt)); p.At = Keep(p.At + p.Vel * dt, Feel.Body); return; }
            p.Safe -= dt; p.Stun -= dt; p.Chill -= dt; p.Edge -= dt; p.Aiming -= dt; p.Dodge -= dt; p.Cool -= dt; p.AttackAsk -= dt; p.SkillAsk -= dt;
            foreach (var k in new List<string>(p.Cooldowns.Keys)) p.Cooldowns[k] = Math.Max(0, p.Cooldowns[k] - dt);
            Set("standing", p.Still > Feel.StandAfter); Set("afterDodge", p.Edge > 0); Set("lowLife", p.Life < p.MaxLife * .35f);
            p.Mana = Math.Min(p.MaxMana, p.Mana + p.Sheet.Get("manaRegen") * dt);
            if (w.Drink && p.Flask > 0 && p.HealLeft <= 0 && p.Life < p.MaxLife) { p.Flask--; p.HealLeft = .7f; p.Healing = p.Sheet.Get("flask") / .7f; Tell(Ev.Drink, p.At); }
            if (p.HealLeft > 0) { p.HealLeft -= dt; p.Life = Math.Min(p.MaxLife, p.Life + p.Healing * dt); }

            p.Aim = w.Aim; var to = w.Aim - p.At; if (to.Length > .35f) p.AimYaw = to.Yaw;
            var wish = w.Move; if (wish.Length > 1) wish = wish.Unit; if (p.Stun > 0) wish = new Vec(); float wl = wish.Length;
            if (w.Dodge) p.Dodge = Feel.Buffer; if (w.Attack) p.AttackAsk = .25f; if (w.Skill != null) { p.Asked = w.Skill; p.SkillAsk = .25f; }

            // the dodge breaks off anything he is doing. A spell not yet released costs nothing
            if (p.Dodge > 0 && !p.Rolling && p.Cool <= 0 && p.Stun < .1f)
            {
                p.Dodge = 0; Break(); p.RollDir = wl > .15f ? wish.Unit : Vec.At(p.Yaw); p.RollT = 0; p.Edge = Feel.RollTime + Feel.AfterDodge; Tell(Ev.DodgeStart, p.At, p.RollDir);
            }
            float pace = p.Sheet.Get("moveSpeed") / 100 * (p.Chill > 0 ? Feel.Chilled : 1);
            if (p.Act != null && p.Act.Skill.Walk) p.Aiming = Math.Max(p.Aiming, .12f);
            bool aiming = p.Aiming > 0; p.Sprinting = w.Sprint && !aiming && !p.Rolling && wl > .15f && p.Stun <= 0 && p.Act == null && p.AttackAsk <= 0;
            if (p.Rolling)
            {
                float before = Feel.RollDone(p.RollT / Feel.RollTime); p.RollT += dt; if (p.RollT < Feel.RollSteer && wl > .15f) p.RollDir = wish.Unit;
                float go = (Feel.RollDone(p.RollT / Feel.RollTime) - before) * Feel.RollFar; p.At += p.RollDir * go; float top = Feel.Jog(0) * pace; p.Vel = p.RollDir * Math.Min(go / dt, top);
                p.Yaw += M.Wrap(p.RollDir.Yaw - p.Yaw) * M.Damp(26, dt); if (p.RollT >= Feel.RollTime * .64f && p.RollT - dt < Feel.RollTime * .64f) Tell(Ev.DodgeLand, p.At);
                if ((p.RollT > Feel.RollTime * .68f && wl > .15f && go / dt <= top) || p.RollT >= Feel.RollTime * .93f) { p.RollT = -1; p.Cool = Feel.RollCool; }
            }
            else
            {
                float phi = wl > 0 ? M.Wrap(wish.Yaw - p.Yaw) : 0, speed = (aiming ? Feel.Walk(phi) * Feel.WalkPace * (p.Chill > 0 ? Feel.Chilled : 1) : p.Sprinting ? Feel.Sprint * pace : Feel.Jog(phi) * pace) * Math.Min(1, wl);
                float quick = 1 + .27f * Math.Max(0, Math.Max(speed, p.Vel.Length) - 2.1f), acc = quick * (wl < .02f ? Feel.Stop : Vec.Dot(p.Vel, wish) < -.1f ? Feel.Turn : Feel.Start);
                var d = wish.Unit * speed - p.Vel; float l = d.Length; if (l > acc * dt) d = d * (acc * dt / l); p.Vel += d; p.At += p.Vel * dt;
                float face = p.Sprinting ? wish.Yaw : p.AimYaw, off = M.Wrap(face - p.Yaw), lim = Feel.Face * dt; p.Yaw = M.Wrap(p.Yaw + M.Clamp(off * M.Damp(Feel.Face, dt), -lim, lim));
            }
            p.Still = p.Vel.Length < .2f && !p.Rolling ? p.Still + dt : 0; p.At = Keep(p.At, Feel.Body);

            // what his hands do
            if (p.Act != null) { float t0 = p.ActT; p.ActT += dt * p.Act.Rate; if (!p.Released && p.ActT >= p.Act.Skill.Release) Release(); if (p.Act != null && p.ActT >= p.Act.Skill.Length) p.Act = null; }
            if (p.Act == null && !p.Rolling && p.Stun <= 0)
            {
                string id = p.SkillAsk > 0 ? p.Asked : p.AttackAsk > 0 || w.Attack ? "loose" : null; if (id == null) return; float cd; p.Cooldowns.TryGetValue(id, out cd);
                if (cd > 0) { if (id != "loose" && (p.AttackAsk > 0)) { id = "loose"; p.Cooldowns.TryGetValue(id, out cd); if (cd > 0) return; } else return; }
                p.Aiming = Math.Max(p.Aiming, id == "loose" ? Feel.ShotHold : .3f);
                if (R.Skills[id].Shape != "ring" && Math.Abs(M.Wrap(p.AimYaw - p.Yaw)) > .6f) return;   // he turns to face it first
                var n = p.Numbers(id); if (n.Mana > p.Mana) { if (p.SkillAsk > 0) Tell(Ev.NoMana, p.At); p.SkillAsk = 0; return; }
                p.Act = n; p.ActT = 0; p.Released = false; if (id != "loose") { p.SkillAsk = 0; Tell(Ev.CastStart, p.At, Vec.At(p.AimYaw), 0, id); }
            }
        }
        void Set(string c, bool on) { if (on) P.Sheet.Now.Add(c); else P.Sheet.Now.Remove(c); }
        void Break() { if (P.Act == null) return; if (!P.Released) Tell(Ev.CastBroken, P.At, default(Vec), 0, P.Act.Skill.Id); P.Act = null; }
        void Release()
        {
            var p = P; p.Released = true; var s = p.Act.Skill; var n = p.Act = p.Numbers(s.Id); // bonuses count as they are at the moment of release
            p.Mana = Math.Max(0, p.Mana - n.Mana); p.Cooldowns[s.Id] = Math.Max(0, n.Cooldown); p.Edge = Math.Min(p.Edge, 0);
            if (s.Shape == "ring") { Tell(Ev.Ring, p.At, default(Vec), s.Reach * n.AreaScale, s.Id); foreach (var e in Enemies) { var d = e.At - p.At; if (e.Alive && d.Length < s.Reach * n.AreaScale + e.Def.Radius) { Hurt(e, n, d.Unit, 1); e.ChillT = Math.Max(e.ChillT, s.Chill); } } return; }
            var hand = p.At + Vec.At(p.AimYaw) * .55f; var aim = p.Aim; float best = .9f; foreach (var e in Enemies) { float d = (e.At - p.Aim).Length; if (e.Alive && d < best) { best = d; aim = e.At; } }
            var dir = (aim - hand).Length > .5f && Vec.Dot(aim - hand, Vec.At(p.AimYaw)) > 0 ? (aim - hand).Unit : Vec.At(p.AimYaw);
            for (int i = 0; i < n.Projectiles; i++) Shots.Add(new Shot { At = hand, Was = hand, Dir = Vec.At(dir.Yaw + (i - (n.Projectiles - 1) / 2f) * s.Spread), Life = s.Life, N = n });
            Tell(s.Id == "loose" ? Ev.Shot : Ev.Release, hand, dir, 0, s.Id);
        }
        public void HurtPlayer(float[] hit, HitKind kind, Vec dir)
        {
            var p = P; if (p.Dead || Over || p.Safe > 0 || (kind != HitKind.Area && p.Slipping)) return;
            float a = Combat.After(R, hit, p.Sheet); p.Life -= a; p.Safe = Feel.SafeAfterHit; p.Stun = Feel.Stagger; Break(); p.RollT = -1; p.Vel = dir * Feel.HitPush; Tell(Ev.PlayerHurt, p.At, dir, a);
            if (p.Life <= 0) { p.Life = 0; p.DeadT = 0; Over = true; Tell(Ev.PlayerDied, p.At, dir); Tell(Ev.Lost, p.At); }
        }

        // ---- shots and fuses
        void ShotStep(float dt)
        {
            for (int i = 0; i < Shots.Count; i++)
            {
                var s = Shots[i]; s.Life -= dt; int parts = Math.Max(1, (int)Math.Ceiling(s.N.Skill.Speed * dt / .25f));
                for (int k = 0; k < parts && !s.Done; k++)
                {
                    s.At += s.Dir * (s.N.Skill.Speed * dt / parts);
                    foreach (var e in Enemies) if (e.Alive && !s.Hit.Contains(e) && (e.At - s.At).Length < e.Def.Radius + s.N.Skill.Radius) { s.Hit.Add(e); Tell(Ev.ShotHit, s.At, s.Dir, 0, s.N.Skill.Id, e); Hurt(e, s.N, s.Dir, 1); s.Done = true; break; }
                    if (!s.Done && Blocked(s.At)) { s.Done = true; Tell(Ev.ShotHit, s.At, s.Dir, 0, s.N.Skill.Id); }
                }
                if (s.Life <= 0) s.Done = true;
                if (s.Done && s.N.Skill.Splash > 0) { float r = s.N.Skill.Splash * s.N.AreaScale; Tell(Ev.Burst, s.At, s.Dir, r, s.N.Skill.Id); foreach (var e in Enemies) { var d = e.At - s.At; if (e.Alive && !s.Hit.Contains(e) && d.Length < r + e.Def.Radius) Hurt(e, s.N, d.Unit, s.N.Skill.SplashShare); } }
            }
            Shots.RemoveAll(s => s.Done);
        }
        bool Blocked(Vec v) { if (Math.Abs(v.x) > Half || Math.Abs(v.z) > Half) return true; foreach (var c in Pillars) if ((v - c.At).Length < c.Radius) return true; return false; }
        void FuseStep(float dt)
        {
            for (int i = 0; i < Fuses.Count; i++) { var f = Fuses[i]; f.Time -= dt; if (f.Time > 0) continue; Tell(Ev.FuseBlast, f.At, default(Vec), f.Radius); var d = P.At - f.At; if (d.Length < f.Radius + Feel.Body * .5f) { var h = new float[R.DamageKinds.Length]; h[Array.IndexOf(R.DamageKinds, f.Kind)] = f.Damage; HurtPlayer(h, HitKind.Area, d.Unit); } }
            Fuses.RemoveAll(f => f.Time <= 0);
        }

        // ---- enemies
        public Enemy Spawn(MonsterDef def, string rarity, int level, Vec at)
        {
            var e = new Enemy { Def = def, Rarity = rarity, Level = level, At = at, Was = at, Sheet = new StatSheet(R), Number = number++, Quick = Rng.Range(.94f, 1.12f), Side = Rng.Chance(.5f) ? 1 : -1, Name = def.Name };
            Func<string, float, Modifier> flat = (s, v) => new Modifier { Stat = s, Value = v, Source = def.Name };
            e.Sheet.Mods.Add(flat("life", def.Life * (1 + .05f * (level - 1)) - R.Stats["life"].Base)); e.Sheet.Mods.Add(flat("fireResistance", def.FireRes)); e.Sheet.Mods.Add(flat("coldResistance", def.ColdRes)); e.Sheet.Mods.Add(flat("armour", def.Armour));
            int n = rarity == "rare" ? 2 : rarity == "magic" ? 1 : 0; for (int i = 0; i < n; i++) { var t = Rng.Pick(R.Traits, x => e.Traits.Contains(x) ? 0 : x.Weight); e.Traits.Add(t); foreach (var m in t.Mods) e.Sheet.Mods.Add(m.With(m.Value, t.Name)); e.Name = t.Name + " " + e.Name; }
            if (rarity == "rare") e.Sheet.Mods.Add(new Modifier { Stat = "life", Type = ModType.More, Value = 120 }); else if (rarity == "magic") e.Sheet.Mods.Add(new Modifier { Stat = "life", Type = ModType.More, Value = 30 });
            e.Life = e.MaxLife = e.Sheet.Get("life"); e.Yaw = e.WasYaw = (P.At - at).Yaw; Enemies.Add(e); Tell(Ev.EnemySpawn, at, default(Vec), 0, def.Id, e); return e;
        }
        void Hurt(Enemy e, SkillNumbers n, Vec dir, float share)
        {
            bool crit = Rng.Chance(n.Crit / 100); var hit = new float[n.Damage.Length]; for (int i = 0; i < hit.Length; i++) hit[i] = n.Damage[i] * share * (crit ? n.CritDamage / 100 : 1);
            float a = Combat.After(R, hit, e.Sheet); e.Life -= a; e.Push = dir * (n.Skill.Push * 9); Tell(Ev.EnemyHurt, e.At, dir, a, n.Skill.Id, e, null, crit);
            if (e.Life > 0) { bool leaping = e.State == Doing.Lunge && e.T > Enemy.Leap0 && e.T < Enemy.Leap1; if (!leaping && e.State != Doing.Rise && e.Steady <= 0) { e.Steady = 1.7f; e.State = Doing.Hit; e.T = 0; e.Rest = Math.Max(e.Rest, .15f); } return; }
            e.State = Doing.Dead; e.T = 0; Kills++; Tell(Ev.EnemyDied, e.At, dir, 0, e.Def.Id, e); var p = P; p.Life = Math.Min(p.MaxLife, p.Life + p.Sheet.Get("lifeOnKill")); p.Mana = Math.Min(p.MaxMana, p.Mana + p.Sheet.Get("manaOnKill"));
            if (++p.KillsToFlask >= 8 && p.Flask < 3) { p.KillsToFlask = 0; p.Flask++; }
            foreach (var t in e.Traits) if (t.Volatile) { Fuses.Add(new Fuse { At = e.At, Radius = 2.2f, Time = .95f, Damage = e.Def.Damage * 1.2f, Kind = "fire" }); Tell(Ev.FuseLit, e.At, default(Vec), 2.2f); }
            float chance = e.Def.Drops * (e.Rarity == "rare" ? 9 : e.Rarity == "magic" ? 2 : 1); if (Rng.Chance(chance)) Lay(Maker.Make(e.Level, null, e.Rarity == "rare" ? 3 : e.Rarity == "magic" ? 1 : 0), e.At);
            var w = Wave >= 0 ? R.Waves[Wave] : null; if (w != null && w.Gift != null && !Enemies.Exists(x => x.State != Doing.Dead)) Lay(Maker.Make(w.Level, w.Gift), e.At);
        }
        void EnemyStep(Enemy e, float dt)
        {
            e.ChillT -= dt; float slow = e.ChillT > 0 ? .55f : 1; e.Rate = e.Sheet.Get("speed") / 100 * slow; e.Rest -= dt; e.Steady -= dt; e.Speed = 0; var d = P.At - e.At; float far = d.Length, off = M.Wrap(d.Yaw - e.Yaw);
            switch (e.State)
            {
                case Doing.Rise: e.T += dt; e.Yaw += M.Clamp(off * M.Damp(3, dt), -dt, dt); if (e.T >= Enemy.RiseLength) To(e, Doing.Chase); break;
                case Doing.Chase:
                    e.T += dt; if (P.Dead) break; float want = M.Wrap(Around(e, d.Unit).Yaw - e.Yaw); e.Yaw += M.Clamp(want * M.Damp(9, dt), -e.Def.Turn * dt, e.Def.Turn * dt);
                    if (far > .95f) e.Speed = e.Def.Speed * e.Quick * e.Sheet.Get("moveSpeed") / 100 * slow * M.Clamp(1.25f - Math.Abs(want), .15f, 1);
                    // they take turns, so he never has to dodge the whole pack at once
                    if (e.Rest <= 0 && turn <= 0 && far < e.Def.Reach && Math.Abs(off) < .6f && Clear(e.At, P.At)) { To(e, Doing.Lunge); turn = .75f; e.Struck = false; Tell(Ev.WindUp, e.At, d.Unit, 0, null, e); }
                    break;
                case Doing.Lunge:
                    float was = e.T; e.T += dt * e.Rate;
                    if (e.T < Enemy.Leap0 - .06f) { var l = d + P.Vel * e.Def.Lead; e.Yaw += M.Clamp(M.Wrap(l.Yaw - e.Yaw) * M.Damp(18, dt), -6.5f * dt, 6.5f * dt); e.DashFar = M.Clamp(l.Length - .78f, .1f, e.Def.Dash); }
                    if (e.T > Enemy.Leap0 && was < Enemy.Leap1) { if (was <= Enemy.Leap0) Tell(Ev.Lunge, e.At, Vec.At(e.Yaw), 0, null, e); e.At += Vec.At(e.Yaw) * ((Ease(e.T) - Ease(was)) * e.DashFar); }
                    if (!e.Struck && e.T > Enemy.Claw0 && e.T < Enemy.Claw1 && far < .98f && Math.Abs(off) < 1.05f && !P.Slipping) { e.Struck = true; HurtPlayer(HitOf(e), HitKind.Strike, d.Unit); }
                    if (e.T >= Enemy.LungeLength) { To(e, Doing.Chase); e.Rest = e.Def.Rest; } break;
                case Doing.Hit: e.T += dt; if (e.T >= Enemy.HitLength) To(e, Doing.Chase); break;
                case Doing.Dead: e.T += dt; break;
            }
            e.At += Vec.At(e.Yaw) * (e.Speed * dt) + e.Push * dt; e.Push = e.Push * (1 - M.Damp(9, dt)); if (e.State == Doing.Dead) return;
            foreach (var o in Enemies) if (o != e && o.State != Doing.Dead) { var a = e.At - o.At; float l = a.Length, m = e.Def.Radius + o.Def.Radius + .12f; if (l < m && l > 1e-4f) e.At += a * ((m - l) / l * .3f); }
            { var a = e.At - P.At; float l = a.Length, m = e.Def.Radius + Feel.Body; if (l < m && l > 1e-4f && !P.Rolling) e.At += a * ((m - l) / l); }
            e.At = Keep(e.At, e.Def.Radius);
        }
        static float Ease(float t) { t = M.Clamp((t - Enemy.Leap0) / (Enemy.Leap1 - Enemy.Leap0), 0, 1); return t * (2 - t); }
        static void To(Enemy e, Doing s) { e.State = s; e.T = 0; }
        float[] HitOf(Enemy e)
        {
            var h = new float[R.DamageKinds.Length]; int i = Array.IndexOf(R.DamageKinds, e.Def.Kind); float b = e.Def.Damage * (1 + .04f * (e.Level - 1)); h[i] = b;
            foreach (var m in e.Sheet.Mods) if (m.Type == ModType.Gain && m.From == e.Def.Kind) h[Array.IndexOf(R.DamageKinds, m.To)] += b * m.Value / 100; float k = e.Sheet.Scale("damage"); for (int j = 0; j < h.Length; j++) h[j] *= k; return h;
        }
        /// Toward him, bending around any pillar that stands in the way.
        Vec Around(Enemy e, Vec to)
        {
            foreach (var c in Pillars)
            {
                var d = c.At - e.At; float ahead = Vec.Dot(d, to), room = c.Radius + e.Def.Radius + .25f; if (ahead <= 0 || ahead > (P.At - e.At).Length || ahead > room + 3) continue; float side = d.x * to.z - d.z * to.x; if (Math.Abs(side) >= room) continue;
                if (Math.Abs(side) > .3f) e.Side = side > 0 ? -1 : 1; float l = Math.Max(d.Length, room + .01f), a = (float)Math.Asin(room / l); return Vec.At(d.Yaw + a * e.Side);
            }
            return to;
        }
        bool Clear(Vec a, Vec b) { var d = b - a; float l = d.Length; var u = d.Unit; foreach (var c in Pillars) { var q = c.At - a; float t = M.Clamp(Vec.Dot(q, u), 0, l); if ((a + u * t - c.At).Length < c.Radius + .1f) return false; } return true; }
        /// Inside the walls and outside the pillars.
        public Vec Keep(Vec v, float r)
        {
            foreach (var c in Pillars) { var d = v - c.At; float l = d.Length, m = c.Radius + r; if (l < m) v = l > 1e-4f ? c.At + d * (m / l) : c.At + new Vec(m, 0); }
            return new Vec(M.Clamp(v.x, -Half + r, Half - r), M.Clamp(v.z, -Half + r, Half - r));
        }

        // ---- waves and things on the ground
        void WaveStep(float dt)
        {
            if (Over || Enemies.Exists(e => e.State != Doing.Dead)) return; if (Wave >= R.Waves.Count - 1) { Won = Over = true; Tell(Ev.Won, P.At); return; }
            Pause -= dt; if (Pause > 0) return; Pause = 3.5f; Wave++; var w = R.Waves[Wave]; Tell(Ev.Wave, P.At, default(Vec), Wave + 1);
            for (int i = 0; i < w.Count; i++) { Vec at = P.At; for (int k = 0; k < 40; k++) { at = Keep(P.At + Vec.At(Rng.Range(-M.Pi, M.Pi)) * Rng.Range(5, 8), .6f); bool ok = (at - P.At).Length > 4; foreach (var e in Enemies) ok &= (e.At - at).Length > 1.3f; if (ok) break; } Spawn(R.Monsters[w.Monster], i < w.Rare ? "rare" : i < w.Rare + w.Magic ? "magic" : "plain", w.Level, at); }
        }
        public void Lay(Item i, Vec at) { for (int k = 0; k < 12; k++) { bool free = true; foreach (var d in Drops) free &= (d.At - at).Length > .8f; if (free) break; at += Vec.At(k * 2.4f) * .5f; } at = Keep(at, .3f); Drops.Add(new Drop { Item = i, At = at }); Tell(Ev.Drop, at, default(Vec), 0, i.Rarity, null, i); }
        public Drop Nearest(float reach = Reach) { Drop n = null; foreach (var d in Drops) { float l = (d.At - P.At).Length; if (l < reach) { reach = l; n = d; } } return n; }
        /// Nothing is ever picked up by itself: the player asks for it.
        public bool PickUp(Drop d, float reach = Reach) { if (d == null || P.Dead || !Drops.Contains(d) || (d.At - P.At).Length > reach) return false; if (!P.Gear.Add(d.Item)) { Tell(Ev.BagFull, P.At); return false; } Drops.Remove(d); Tell(Ev.Picked, d.At, default(Vec), 0, d.Item.Rarity, null, d.Item); return true; }
        public void Throw(Item i) { if (P.Gear.Remove(i)) { i.New = false; Lay(i, P.At + Vec.At(P.Yaw) * .7f); } }
    }
}
