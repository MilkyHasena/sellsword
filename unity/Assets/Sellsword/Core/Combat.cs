using System;
using System.Collections.Generic;

namespace Sellsword.Core
{
    /// How a hit reaches you. A dodge roll slips past strikes and projectiles, but not through areas.
    public enum HitKind { Strike, Projectile, Area }

    /// One use of a skill after every bonus: what the fight uses, and what the tooltip and the calculator show.
    public sealed class SkillNumbers
    {
        public SkillDef Skill; public float[] Damage; public float Rate, Mana, Cooldown, Crit, CritDamage, AreaScale; public int Projectiles;
        public float Total { get { float s = 0; foreach (var d in Damage) s += d; return s; } }
        /// Average of one hit, counting critical ones.
        public float Average { get { return Total * (1 + Crit / 100 * (CritDamage / 100 - 1)); } }
        public float UsesPerSecond { get { return 1 / Math.Max(Skill.Length / Rate, Cooldown); } }
    }

    public static class Combat
    {
        /// The order: base, plus flat, times increased and more, then gained extra.
        public static SkillNumbers Work(Rules R, SkillDef s, StatSheet sheet, IEnumerable<SupportDef> supports)
        {
            var extra = new List<Modifier>(); if (supports != null) foreach (var p in supports) if (p.Fits(s)) extra.AddRange(p.Mods);
            var n = new SkillNumbers { Skill = s, Damage = new float[R.DamageKinds.Length] }; var before = new float[R.DamageKinds.Length];
            for (int i = 0; i < before.Length; i++)
            {
                var kind = R.DamageKinds[i]; float b; s.Damage.TryGetValue(kind, out b);
                before[i] = b + sheet.Sum(ModType.Flat, "damage", Kind(R, s, kind), extra);
            }
            // extra damage is taken from the amount before bonuses, then grows with the bonuses of its new kind
            for (int i = 0; i < before.Length; i++) foreach (var list in new[] { sheet.Mods, extra }) foreach (var m in list)
                if (m.Type == ModType.Gain && m.From == R.DamageKinds[i] && Has(m, s, sheet)) before[Array.IndexOf(R.DamageKinds, m.To)] += before[i] * m.Value / 100;
            for (int i = 0; i < before.Length; i++) n.Damage[i] = Math.Max(0, before[i]) * sheet.Scale("damage", Kind(R, s, R.DamageKinds[i]), extra);
            n.Rate = sheet.Get("speed", s.Tags, extra) / 100; n.Mana = Math.Max(0, s.Mana * sheet.Scale("cost", s.Tags, extra)); n.Cooldown = s.Cooldown / Math.Max(.1f, sheet.Scale("recovery", s.Tags, extra));
            n.Crit = M.Clamp((s.Crit + sheet.Sum(ModType.Flat, "crit", s.Tags, extra)) * sheet.Scale("crit", s.Tags, extra), 0, 100); n.CritDamage = sheet.Get("critDamage", s.Tags, extra);
            n.AreaScale = (float)Math.Sqrt(sheet.Scale("area", s.Tags, extra)); n.Projectiles = s.Tags.Contains("projectile") ? Math.Max(1, s.Projectiles + (int)sheet.Sum(ModType.Flat, "projectiles", s.Tags, extra)) : 1;
            return n;
        }
        static bool Has(Modifier m, SkillDef s, StatSheet sheet) { if (m.When != null && !sheet.Now.Contains(m.When)) return false; foreach (var t in m.Tags) if (!s.Tags.Contains(t)) return false; return true; }
        /// The skill's tags as seen by one kind of its damage: fire bonuses must not raise its cold part.
        static HashSet<string> Kind(Rules R, SkillDef s, string kind) { var t = new HashSet<string>(s.Tags); foreach (var k in R.DamageKinds) t.Remove(k); t.Add(kind); return t; }

        /// What is left of a hit after armour (physical) and resistances (everything else).
        public static float After(Rules R, float[] hit, StatSheet target)
        {
            float sum = 0;
            for (int i = 0; i < hit.Length; i++) { if (hit[i] <= 0) continue; if (R.DamageKinds[i] == "physical") { float a = target.Get("armour"); sum += hit[i] * (1 - Math.Min(R.ArmourCap / 100, a / (a + R.ArmourFactor * hit[i]))); } else sum += hit[i] * (1 - Math.Min(R.ResistCap, target.Get(R.DamageKinds[i] + "Resistance")) / 100); }
            return sum * target.Scale("taken");
        }

        /// How big a stream of such hits he could take before falling. Higher is tougher.
        public static float Toughness(Rules R, StatSheet s, string kind, float hit) { var h = new float[R.DamageKinds.Length]; h[Array.IndexOf(R.DamageKinds, kind)] = hit; return s.Get("life") * hit / Math.Max(.01f, After(R, h, s)); }
    }
}
