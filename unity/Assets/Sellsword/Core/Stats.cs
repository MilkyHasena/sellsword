using System;
using System.Collections.Generic;
using System.Globalization;

namespace Sellsword.Core
{
    /// Flat is added first. All Increased are summed and applied once. Each More multiplies on its own.
    /// Gain adds a share of one kind of damage as another kind.
    public enum ModType { Flat, Increased, More, Gain }

    /// One bonus, wherever it comes from: an item, a support, a passive or a monster's trait.
    public sealed class Modifier
    {
        public string Stat; public ModType Type; public float Value;
        /// Every one of these must be true of what is asked about: "fire", "projectile", "attack"...
        public string[] Tags = new string[0];
        /// Only counts while this is so: "standing", "afterDodge", "lowLife".
        public string When;
        public string From, To;       // for Gain
        public string Source = "";    // where it came from, for the player to read
        public Modifier With(float value, string source) { return new Modifier { Stat = Stat, Type = Type, Value = value, Tags = Tags, When = When, From = From, To = To, Source = source }; }

        public static Modifier Read(Json j)
        {
            var m = new Modifier { Stat = j["stat"].Text(""), Value = j["value"].Num(), Tags = j["tags"].Texts(), When = j["when"].Text(), From = j["from"].Text(), To = j["to"].Text() };
            ModType t; if (!Enum.TryParse(j["type"].Text("flat"), true, out t)) throw new FormatException("unknown kind of modifier: " + j["type"].Text()); m.Type = t; return m;
        }

        static readonly Dictionary<string, string> Words = new Dictionary<string, string> {
            {"standing","while standing still"},{"afterDodge","just after a dodge"},{"lowLife","below a third of your life"} };
        /// The line a player reads. Always made from the numbers, so the two can never disagree.
        public string Text(Rules rules)
        {
            StatDef d; string name = rules.Stats.TryGetValue(Stat, out d) ? d.Name : Stat, v = Math.Abs(Value).ToString("0.#", CultureInfo.InvariantCulture), t;
            var kinds = new List<string>(); string with = "";
            foreach (var g in Tags) { if (rules.IsDamageKind(g)) kinds.Add(Cap(g)); else with += (with == "" ? " with " : " ") + g + " skills"; }
            string kind = kinds.Count > 0 ? string.Join(" ", kinds.ToArray()) + " " : "";
            bool pct = d != null && d.Percent;
            if (Type == ModType.Flat) t = Stat == "damage" ? (Value < 0 ? "Removes " : "Adds ") + v + " " + kind + "damage" : (Value < 0 ? "-" : "+") + v + (pct ? "%" : "") + " " + kind + name;
            else if (Type == ModType.Gain) t = "Gain " + v + "% of " + Cap(From) + " damage as extra " + Cap(To);
            else t = v + "% " + (Type == ModType.Increased ? Value < 0 ? "reduced " : "increased " : Value < 0 ? "less " : "more ") + kind + name;
            if (When != null) with += " " + (Words.ContainsKey(When) ? Words[When] : When);
            return t + with;
        }
        static string Cap(string s) { return string.IsNullOrEmpty(s) ? "" : char.ToUpperInvariant(s[0]) + s.Substring(1); }
    }

    public sealed class StatDef { public string Id, Name; public bool Percent; public float Base; public float Min = float.MinValue, Max = float.MaxValue; }

    /// All modifiers that currently count for someone. Ask it for a stat; it does the adding and multiplying.
    public sealed class StatSheet
    {
        public readonly List<Modifier> Mods = new List<Modifier>();
        public readonly HashSet<string> Now = new HashSet<string>();   // conditions that are true at the moment
        readonly Rules rules;
        public StatSheet(Rules rules) { this.rules = rules; }

        bool Counts(Modifier m, string stat, ICollection<string> tags)
        {
            if (m.Stat != stat || (m.When != null && !Now.Contains(m.When))) return false;
            foreach (var t in m.Tags) if (tags == null || !tags.Contains(t)) return false;
            return true;
        }
        public float Sum(ModType type, string stat, ICollection<string> tags = null, List<Modifier> extra = null)
        {
            float s = 0; foreach (var m in Mods) if (m.Type == type && Counts(m, stat, tags)) s += m.Value;
            if (extra != null) foreach (var m in extra) if (m.Type == type && Counts(m, stat, tags)) s += m.Value;
            return s;
        }
        /// Everything that multiplies: (1 + all increased) x each more.
        public float Scale(string stat, ICollection<string> tags = null, List<Modifier> extra = null)
        {
            float inc = Sum(ModType.Increased, stat, tags, extra), more = 1;
            foreach (var m in Mods) if (m.Type == ModType.More && Counts(m, stat, tags)) more *= 1 + m.Value / 100;
            if (extra != null) foreach (var m in extra) if (m.Type == ModType.More && Counts(m, stat, tags)) more *= 1 + m.Value / 100;
            return Math.Max(0, 1 + inc / 100) * Math.Max(0, more);
        }
        /// The final number for a stat that belongs to the character, starting from its base in rules.json and kept inside its limits.
        public float Get(string stat, ICollection<string> tags = null, List<Modifier> extra = null)
        {
            var d = rules.Stats[stat]; return M.Clamp((d.Base + Sum(ModType.Flat, stat, tags, extra)) * Scale(stat, tags, extra), d.Min, d.Max);
        }
        /// The bonuses behind a number, for the character screen.
        public IEnumerable<Modifier> Behind(string stat, ICollection<string> tags = null) { foreach (var m in Mods) if (Counts(m, stat, tags)) yield return m; }
    }
}
