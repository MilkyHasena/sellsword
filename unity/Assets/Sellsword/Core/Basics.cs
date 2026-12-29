using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Sellsword.Core
{
    /// A small random generator whose results are the same on every machine for the same seed.
    public sealed class Rng
    {
        ulong s;
        public Rng(ulong seed) { s = seed * 0x9E3779B97F4A7C15UL + 0x1234567UL; Next(); }
        public uint Next()
        {
            s += 0x9E3779B97F4A7C15UL; ulong z = s;
            z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9UL; z = (z ^ (z >> 27)) * 0x94D049BB133111EBUL;
            return (uint)((z ^ (z >> 31)) >> 32);
        }
        public float Value() { return Next() / 4294967296f; }
        public float Range(float a, float b) { return a + (b - a) * Value(); }
        /// A whole number from a to b, both included.
        public int Int(int a, int b) { return a + (int)(Next() % (uint)(b - a + 1)); }
        public bool Chance(float p) { return Value() < p; }
        /// Picks by weight. Returns default when nothing has any weight.
        public T Pick<T>(IList<T> from, Func<T, float> weight)
        {
            float sum = 0; foreach (var x in from) sum += Math.Max(0, weight(x));
            if (sum <= 0) return default;
            float r = Value() * sum;
            foreach (var x in from) { float w = Math.Max(0, weight(x)); if (w <= 0) continue; r -= w; if (r < 0) return x; }
            for (int i = from.Count - 1; i >= 0; i--) if (weight(from[i]) > 0) return from[i];
            return default;
        }
    }

    /// A point on the ground. x is right and z is up on the map, as in Unity.
    public struct Vec
    {
        public float x, z;
        public Vec(float x, float z) { this.x = x; this.z = z; }
        public float Length { get { return (float)Math.Sqrt(x * x + z * z); } }
        public float Yaw { get { return (float)Math.Atan2(x, z); } }
        public Vec Unit { get { float l = Length; return l > 1e-6f ? new Vec(x / l, z / l) : new Vec(0, 0); } }
        public static Vec At(float yaw) { return new Vec((float)Math.Sin(yaw), (float)Math.Cos(yaw)); }
        public static float Dot(Vec a, Vec b) { return a.x * b.x + a.z * b.z; }
        public static Vec operator +(Vec a, Vec b) { return new Vec(a.x + b.x, a.z + b.z); }
        public static Vec operator -(Vec a, Vec b) { return new Vec(a.x - b.x, a.z - b.z); }
        public static Vec operator *(Vec a, float k) { return new Vec(a.x * k, a.z * k); }
    }

    public static class M
    {
        public const float Pi = 3.14159265f;
        public static float Clamp(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
        public static float Wrap(float a) { while (a > Pi) a -= 2 * Pi; while (a < -Pi) a += 2 * Pi; return a; }
        /// How far to move toward a goal this step, so that the result does not depend on the frame rate.
        public static float Damp(float k, float dt) { return 1f - (float)Math.Exp(-k * dt); }
        public static float Smooth(float a, float b, float x) { x = Clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
    }

    /// Reads JSON into Json nodes. Written here because the core must not depend on Unity.
    public sealed class Json
    {
        public object Raw;
        Json(object raw) { Raw = raw; }
        public static Json Parse(string s) { var p = new Parser { s = s }; var v = p.Value(); p.Space(); if (p.i < s.Length) throw p.Bad("something after the end"); return new Json(v); }
        public bool Has(string k) { var d = Raw as Dictionary<string, object>; return d != null && d.ContainsKey(k); }
        public Json this[string k] { get { var d = Raw as Dictionary<string, object>; object v; return d != null && d.TryGetValue(k, out v) ? new Json(v) : new Json(null); } }
        public IEnumerable<Json> Items { get { var l = Raw as List<object>; if (l != null) foreach (var x in l) yield return new Json(x); } }
        public IEnumerable<KeyValuePair<string, Json>> Pairs { get { var d = Raw as Dictionary<string, object>; if (d != null) foreach (var x in d) yield return new KeyValuePair<string, Json>(x.Key, new Json(x.Value)); } }
        public string Text(string or = null) { return Raw as string ?? or; }
        public float Num(float or = 0) { return Raw is double ? (float)(double)Raw : or; }
        public int Int(int or = 0) { return Raw is double ? (int)Math.Round((double)Raw) : or; }
        public bool Flag(bool or = false) { return Raw is bool ? (bool)Raw : or; }
        public string[] Texts() { var r = new List<string>(); foreach (var x in Items) r.Add(x.Text("")); return r.ToArray(); }

        sealed class Parser
        {
            public string s; public int i;
            public Exception Bad(string why) { int line = 1; for (int k = 0; k < i && k < s.Length; k++) if (s[k] == '\n') line++; return new FormatException("JSON line " + line + ": " + why); }
            public void Space() { while (i < s.Length && char.IsWhiteSpace(s[i])) i++; }
            char Peek() { Space(); if (i >= s.Length) throw Bad("ends too early"); return s[i]; }
            void Eat(char c) { if (Peek() != c) throw Bad("expected " + c + " but found " + s[i]); i++; }
            public object Value()
            {
                char c = Peek();
                if (c == '{')
                {
                    var d = new Dictionary<string, object>(); i++;
                    if (Peek() == '}') { i++; return d; }
                    while (true) { if (Peek() != '"') throw Bad("a name must be in quotes"); var k = Str(); Eat(':'); if (d.ContainsKey(k)) throw Bad("\"" + k + "\" is there twice"); d[k] = Value(); if (Peek() == ',') { i++; continue; } Eat('}'); return d; }
                }
                if (c == '[')
                {
                    var l = new List<object>(); i++;
                    if (Peek() == ']') { i++; return l; }
                    while (true) { l.Add(Value()); if (Peek() == ',') { i++; continue; } Eat(']'); return l; }
                }
                if (c == '"') return Str();
                foreach (var w in new[] { "true", "false", "null" }) if (string.CompareOrdinal(s, i, w, 0, w.Length) == 0) { i += w.Length; return w == "null" ? null : (object)(w == "true"); }
                int a = i; while (i < s.Length && "+-.eE0123456789".IndexOf(s[i]) >= 0) i++;
                double n; if (a == i || !double.TryParse(s.Substring(a, i - a), NumberStyles.Float, CultureInfo.InvariantCulture, out n)) throw Bad("cannot read this value");
                return n;
            }
            string Str()
            {
                var b = new StringBuilder(); i++;
                while (true)
                {
                    if (i >= s.Length) throw Bad("a text is never closed");
                    char c = s[i++];
                    if (c == '"') return b.ToString();
                    if (c != '\\') { b.Append(c); continue; }
                    c = s[i++];
                    if (c == 'n') b.Append('\n'); else if (c == 't') b.Append('\t');
                    else if (c == 'u') { b.Append((char)int.Parse(s.Substring(i, 4), NumberStyles.HexNumber)); i += 4; }
                    else b.Append(c);
                }
            }
        }
    }
}
