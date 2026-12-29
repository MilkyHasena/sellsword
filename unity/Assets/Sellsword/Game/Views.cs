using System.Collections.Generic;
using Sellsword.Core;
using UnityEngine;

namespace Sellsword.Game
{
    /// Draws the mercenary from what the fight says about him.
    public sealed class HeroView
    {
        static readonly string[] Dirs = { "F", "FL", "L", "BL", "B", "BR", "R", "FR" };
        public readonly Body Body; readonly Cloth cloth; float phase, run, idle, torso, head, roll, rollAt, kick, phi, lean; Vector3 leanDir; Vec old;
        public HeroView(GameObject model, AnimationClip[] clips, Transform parent)
        {
            var root = new GameObject("Hero").transform; root.SetParent(parent, false); var m = Object.Instantiate(model, root); m.name = "Model"; Body = new Body(m, root, clips, new[] { "clavicle_l", "clavicle_r" }, 1.6f);
            cloth = new Cloth(Body, "coat_fl", "coat_sl", "coat_bl", "coat_kl", "coat_kr", "coat_br", "coat_sr", "coat_fr", "scarf");
        }
        public void Kick() { kick = .13f; }
        public void Fresh() { cloth.Reset(); roll = torso = head = run = 0; }

        public void Show(Player p, float between, float dt)
        {
            Vec at = p.Was + (p.At - p.Was) * between; float yaw = p.WasYaw + M.Wrap(p.Yaw - p.WasYaw) * between; Body.Root.localPosition = new Vector3(at.x, 0, at.z); Body.Root.localRotation = Quaternion.Euler(0, yaw * Mathf.Rad2Deg, 0); Body.Clear();
            if (p.Dead) { Body.Set("Idle", 0, Mathf.Clamp01(1 - p.DeadT / .1f)); Body.Set("Death", p.DeadT / Body.Length("Death"), Mathf.Clamp01(p.DeadT / .1f)); Body.Apply(); cloth.Move(dt); return; }
            float speed = p.Rolling ? 0 : p.Vel.Length; if (speed > .05f) phi = M.Wrap(yaw - p.Vel.Yaw);   // which way he goes as he sees it: + is to his left
            // the gait follows from how fast he is really going: 0 walk, 1 jog, 2 sprint
            float pace = Mathf.Max(.5f, p.Sheet.Get("moveSpeed") / 100), v0 = Feel.Walk(phi) * Feel.WalkPace, v1 = Mathf.Max(v0 + .3f, Feel.Jog(phi) * pace), v2 = Mathf.Max(v1 + .5f, Feel.Sprint * pace);
            float want = speed <= v0 ? 0 : speed <= v1 ? (speed - v0) / (v1 - v0) : 1 + Mathf.Clamp01((speed - v1) / (v2 - v1)) * M.Smooth(.25f, .8f, Mathf.Cos(phi)); run += (want - run) * M.Damp(16, dt);
            float a = Mathf.Clamp01(run), b = Mathf.Clamp01(run - 1), w = Mathf.Clamp01(speed / Feel.Walk(phi) * 1.7f), stride = Mathf.Lerp(Mathf.Lerp(Feel.Walk(phi) * Feel.WalkCycle(phi), Feel.Jog(phi) * Feel.JogCycle(phi), a), Feel.Sprint * Feel.SprintCycle, b);
            if (w > .001f) phase = Mathf.Repeat(phase + dt * speed / Mathf.Max(w, .05f) / stride, 1); else phase = .1f; idle = Mathf.Repeat(idle + dt / Body.Length("Idle"), 1);
            roll = Mathf.MoveTowards(roll, p.Rolling ? 1 : 0, dt * (p.Rolling ? 20 : 7)); rollAt = p.Rolling ? p.RollT * Feel.RollClip / Feel.RollTime : rollAt + dt * Feel.RollClip / Feel.RollTime; float k = 1 - roll, m = w * w * (3 - 2 * w) * k;
            Body.Set("Idle", idle, k - m + 1e-4f); float x = Mathf.Repeat(phi / (Mathf.PI / 4), 8); int i = (int)x % 8; float f = x - (int)x; string d0 = Dirs[i], d1 = Dirs[(i + 1) % 8];
            Body.Set("Walk_" + d0, phase, m * (1 - a) * (1 - f)); Body.Set("Walk_" + d1, phase, m * (1 - a) * f); Body.Set("Jog_" + d0, phase, m * a * (1 - b) * (1 - f)); Body.Set("Jog_" + d1, phase, m * a * (1 - b) * f); Body.Set("Sprint", phase, m * b); Body.Set("Dodge_Roll", rollAt / Body.Length("Dodge_Roll"), roll);
            float twist = 0; if (p.Act != null && p.Act.Skill.Clip != null) { float t = p.ActT, l = p.Act.Skill.Length, r = p.Act.Skill.Release; Body.Over(p.Act.Skill.Clip, t / l, Mathf.Min(t / .07f, (l - t) / .15f) * k); twist = p.Act.Skill.Id == "fire_bolt" ? (t < r ? -.3f * M.Smooth(0, r, t) : Mathf.Lerp(.3f, 0, M.Smooth(r, l, t))) : 0; }
            Body.Apply();
            // chest and head lead toward the cursor, and the body leans into a push
            float off = Mathf.Clamp(M.Wrap(p.AimYaw - yaw), -1.15f, 1.15f) * k * (p.Sprinting ? .4f : 1); torso += (off - torso) * M.Damp(15, dt); head += (off - head) * M.Damp(24, dt); kick *= 1 - M.Damp(11, dt);
            if (dt > 0) { var push = (p.Vel - old) * (1 / dt); old = p.Vel; var to = new Vector3(push.x, 0, push.z) * (.006f * k); leanDir = Vector3.Lerp(leanDir, Vector3.ClampMagnitude(to, .14f), M.Damp(12, dt)); lean = leanDir.magnitude; }
            if (lean > .002f) { var axis = Vector3.Cross(Vector3.up, leanDir / lean); Body.Turn("spine_01", axis, lean * .6f); Body.Turn("spine_02", axis, lean * .4f); Body.Turn("neck_01", axis, -lean * .45f); }
            float turn = torso + twist; Body.Turn("spine_01", Vector3.up, turn * .34f); Body.Turn("spine_02", Vector3.up, turn * .34f); Body.Turn("spine_03", Vector3.up, turn * .32f); Body.Turn("spine_02", new Vector3(Mathf.Cos(yaw + turn), 0, -Mathf.Sin(yaw + turn)), -kick);
            Body.Turn("neck_01", Vector3.up, (head - torso) * .45f); Body.Turn("head", Vector3.up, (head - torso) * .55f); cloth.Move(dt);
        }
        public Vector3 Hand { get { Transform t; return Body.Bone.TryGetValue("hand_l", out t) ? t.position : Body.Root.position + Vector3.up; } }
    }

    /// Draws one enemy.
    public sealed class EnemyView
    {
        public readonly Enemy Who; readonly Body body; readonly Renderer[] skin; readonly MaterialPropertyBlock block = new MaterialPropertyBlock(); static readonly int Glow = Shader.PropertyToID("_EmissionColor");
        string clip = "Rise", old; float oldAt, at, blend = 1, phase, sting; readonly float offset;
        public EnemyView(Enemy e, GameObject model, AnimationClip[] clips, Transform parent)
        {
            Who = e; var root = new GameObject(e.Name).transform; root.SetParent(parent, false); var m = Object.Instantiate(model, root); m.name = "Model"; body = new Body(m, root, clips, null, 1.5f); offset = Random.value; phase = offset; body.Root.localScale = Vector3.one * (e.Rarity == "rare" ? 1.22f : e.Rarity == "magic" ? 1.08f : 1);
            var l = new List<Renderer>(); foreach (var r in m.GetComponentsInChildren<Renderer>()) if (!r.name.Contains("eyes")) l.Add(r); skin = l.ToArray();
        }
        public void Sting() { sting = 1; }
        public Vector3 Top { get { return body.Root.position + Vector3.up * (2.05f * body.Root.localScale.y); } }
        void Go(string c, float t) { if (c != clip) { old = clip; oldAt = at; clip = c; blend = 0; } at = t; }
        public void Show(float between, float dt)
        {
            var e = Who; Vec p = e.Was + (e.At - e.Was) * between; body.Root.localPosition = new Vector3(p.x, e.State == Doing.Dead ? -Mathf.Max(0, e.T - 1.7f) * .35f : 0, p.z); body.Root.localRotation = Quaternion.Euler(0, (e.WasYaw + M.Wrap(e.Yaw - e.WasYaw) * between) * Mathf.Rad2Deg, 0);
            if (e.State == Doing.Rise) Go("Rise", e.T / body.Length("Rise")); else if (e.State == Doing.Lunge) Go("Lunge", e.T / body.Length("Lunge")); else if (e.State == Doing.Hit) Go("Hit", e.T / body.Length("Hit")); else if (e.State == Doing.Dead) Go("Death", e.T / body.Length("Death"));
            else if (e.Speed > .2f) { bool runs = e.Speed > (clip == "Run" ? 1.5f : 1.9f); phase = Mathf.Repeat(phase + dt * e.Speed / (runs ? 2.75f : 1.30f) / body.Root.localScale.y / body.Length(runs ? "Run" : "Walk"), 1); Go(runs ? "Run" : "Walk", phase); }
            else Go("Idle", Mathf.Repeat(Time.time / body.Length("Idle") + offset, 1));
            blend = Mathf.Min(1, blend + dt / (clip == "Lunge" || clip == "Hit" || clip == "Death" ? .09f : .2f)); float k = blend * blend * (3 - 2 * blend); body.Clear(); if (old != null && k < 1) body.Set(old, oldAt, 1 - k); body.Set(clip, at, k); body.Apply();
            sting *= 1 - M.Damp(9, dt); float tell = e.State == Doing.Lunge && e.T < Enemy.Leap0 ? .35f * e.T / Enemy.Leap0 : 0; var c = new Color(.9f, .75f, .6f) * sting + new Color(1, .12f, .05f) * tell; if (e.ChillT > 0) c += new Color(.03f, .12f, .25f); if (e.Rarity == "rare") c += new Color(.10f, .07f, .01f); else if (e.Rarity == "magic") c += new Color(.01f, .03f, .09f);
            block.SetColor(Glow, c); foreach (var r in skin) r.SetPropertyBlock(block);
        }
        public void Destroy() { body.Destroy(); }
    }
}
