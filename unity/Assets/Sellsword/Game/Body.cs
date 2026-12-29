using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Animations;
using UnityEngine.Playables;

namespace Sellsword.Game
{
    /// Plays a model's clips. Every frame the caller says which clips count, how much, and at what moment; nothing runs by itself,
    /// so pictures can never drift away from the fight.
    public sealed class Body
    {
        public readonly Transform Root; public readonly Dictionary<string, Transform> Bone = new Dictionary<string, Transform>();
        readonly Dictionary<string, int> index = new Dictionary<string, int>(); readonly List<AnimationClipPlayable> play = new List<AnimationClipPlayable>(), over = new List<AnimationClipPlayable>(); readonly List<float> length = new List<float>(); readonly float[] weight;
        PlayableGraph graph; AnimationMixerPlayable low, high; AnimationLayerMixerPlayable layers; float overK;

        /// overlay: bones that a second clip may take over, such as the arms during a spell. Everything below them follows.
        public Body(GameObject model, Transform root, AnimationClip[] clips, string[] overlay, float headHeight)
        {
            Root = root; var anim = model.GetComponent<Animator>(); if (anim == null) anim = model.AddComponent<Animator>(); anim.applyRootMotion = false; anim.cullingMode = AnimatorCullingMode.AlwaysAnimate;
            foreach (var t in model.GetComponentsInChildren<Transform>()) Bone[t.name] = t;
            graph = PlayableGraph.Create(model.name); graph.SetTimeUpdateMode(DirectorUpdateMode.Manual);
            layers = AnimationLayerMixerPlayable.Create(graph, 2); low = AnimationMixerPlayable.Create(graph, clips.Length); high = AnimationMixerPlayable.Create(graph, clips.Length); weight = new float[clips.Length];
            for (int i = 0; i < clips.Length; i++)
            {
                index[clips[i].name] = i; length.Add(clips[i].length);
                foreach (var pair in new[] { new { list = play, mix = low }, new { list = over, mix = high } }) { var p = AnimationClipPlayable.Create(graph, clips[i]); p.SetApplyFootIK(false); p.SetSpeed(0); pair.list.Add(p); graph.Connect(p, 0, pair.mix, i); }
            }
            graph.Connect(low, 0, layers, 0); graph.Connect(high, 0, layers, 1); layers.SetInputWeight(0, 1); layers.SetInputWeight(1, 0);
            if (overlay != null) { var mask = new AvatarMask(); var paths = new List<string>(); foreach (var b in overlay) if (Bone.ContainsKey(b)) foreach (var t in Bone[b].GetComponentsInChildren<Transform>()) paths.Add(Path(t, model.transform)); mask.transformCount = paths.Count; for (int i = 0; i < paths.Count; i++) { mask.SetTransformPath(i, paths[i]); mask.SetTransformActive(i, true); } layers.SetLayerMaskFromAvatarMask(1, mask); }
            AnimationPlayableOutput.Create(graph, "pose", anim).SetSourcePlayable(layers); graph.Play();
            if (Has("Idle")) { Set("Idle", 0, 1); Apply(); Stand(model.transform, headHeight); }
        }
        static string Path(Transform t, Transform top) { var s = t.name; while ((t = t.parent) != null && t != top) s = t.name + "/" + s; return s; }
        public bool Has(string clip) { return index.ContainsKey(clip); }
        public float Length(string clip) { return Has(clip) ? length[index[clip]] : 1; }

        /// Models can arrive lying down, turned round or in centimetres, depending on how a file was saved. This looks at the skeleton and puts it right.
        void Stand(Transform model, float headHeight)
        {
            Transform head, foot, ball; if (!Bone.TryGetValue("head", out head) || !Bone.TryGetValue("foot_l", out foot) || !Bone.TryGetValue("ball_l", out ball)) return;
            Vector3 up = Axis(Root.InverseTransformVector(head.position - foot.position)), ahead = Root.InverseTransformVector(ball.position - foot.position); ahead = Axis(ahead - up * Vector3.Dot(ahead, up));
            var turn = Quaternion.Inverse(Quaternion.LookRotation(ahead, up)); float tall = Vector3.Dot(Root.InverseTransformVector(head.position - Root.position), up), k = 1;
            if (tall > 0) k = Mathf.Pow(10, -Mathf.Round(Mathf.Log10(tall / headHeight)));
            if (Quaternion.Angle(turn, Quaternion.identity) < 1 && Mathf.Approximately(k, 1)) return;
            var between = new GameObject("Upright").transform; between.SetParent(Root, false); model.SetParent(between, false); between.localRotation = turn; between.localScale = Vector3.one * k;
        }
        static Vector3 Axis(Vector3 v) { float x = Mathf.Abs(v.x), y = Mathf.Abs(v.y), z = Mathf.Abs(v.z); return x > y && x > z ? new Vector3(Mathf.Sign(v.x), 0, 0) : y > z ? new Vector3(0, Mathf.Sign(v.y), 0) : new Vector3(0, 0, Mathf.Sign(v.z)); }

        public void Clear() { System.Array.Clear(weight, 0, weight.Length); overK = 0; }
        /// time: from 0, the start of the clip, to 1, its end.
        public void Set(string clip, float time, float w) { int i; if (w <= 0 || !index.TryGetValue(clip, out i)) return; weight[i] += w; play[i].SetTime(Mathf.Clamp(time, 0, .9999f) * length[i]); }
        public void Over(string clip, float time, float k) { int i; if (clip == null || !index.TryGetValue(clip, out i)) return; overK = Mathf.Clamp01(k); for (int j = 0; j < over.Count; j++) high.SetInputWeight(j, j == i ? 1 : 0); over[i].SetTime(Mathf.Clamp(time, 0, .9999f) * length[i]); }
        public void Apply() { float s = 0; foreach (var w in weight) s += w; for (int i = 0; i < weight.Length; i++) low.SetInputWeight(i, s > 0 ? weight[i] / s : 0); layers.SetInputWeight(1, overK); graph.Evaluate(0); }
        /// Turns a bone about an axis of the world, keeping its joint in place.
        public void Turn(string bone, Vector3 axis, float radians) { Transform t; if (Mathf.Abs(radians) > 1e-4f && Bone.TryGetValue(bone, out t)) t.rotation = Quaternion.AngleAxis(radians * Mathf.Rad2Deg, axis) * t.rotation; }
        public void Destroy() { if (graph.IsValid()) graph.Destroy(); if (Root != null) Object.Destroy(Root.gameObject); }
    }

    /// Coat tails and scarf: chains of bones that trail behind the movement and stay off the legs.
    public sealed class Cloth
    {
        sealed class Joint { public Transform T; public Quaternion Rest; public Vector3 Along, P, Old; public float Length; }
        readonly List<Joint[]> chains = new List<Joint[]>(); readonly Body body; readonly Transform[] legs; bool fresh = true;
        public Cloth(Body body, params string[] names)
        {
            this.body = body; var b = body.Bone; if (b.ContainsKey("thigh_l") && b.ContainsKey("thigh_r")) legs = new[] { b["thigh_l"], b["calf_l"], b["thigh_r"], b["calf_r"], b["calf_l"], b["foot_l"], b["calf_r"], b["foot_r"] }; else legs = new Transform[0];
            foreach (var n in names)
            {
                var l = new List<Joint>(); for (int i = 1; b.ContainsKey(n + "_0" + i); i++) l.Add(new Joint { T = b[n + "_0" + i], Rest = b[n + "_0" + i].localRotation }); if (l.Count < 2) continue;
                for (int i = 0; i < l.Count; i++) { var a = i < l.Count - 1 ? l[i + 1].T.localPosition : l[i].T.localPosition; l[i].Along = a.normalized; l[i].Length = (i < l.Count - 1 ? l[i + 1].T.position - l[i].T.position : l[i].T.position - l[i - 1].T.position).magnitude; } chains.Add(l.ToArray());
            }
        }
        public void Reset() { fresh = true; }
        public void Move(float dt)
        {
            if (dt <= 0) dt = 1e-4f; int steps = Mathf.Clamp(Mathf.CeilToInt(dt * 90), 1, 4); float h = Mathf.Min(dt, .05f) / steps;
            foreach (var c in chains)
            {
                foreach (var j in c) j.T.localRotation = j.Rest;
                foreach (var j in c)
                {
                    Vector3 from = j.T.position, rest = j.T.rotation * j.Along, goal = from + rest * j.Length; if (fresh || (j.P - goal).sqrMagnitude > 1) j.P = j.Old = goal;
                    for (int s = 0; s < steps; s++)
                    {
                        var v = (j.P - j.Old) * Mathf.Exp(-5 * h); j.Old = j.P; j.P += v + Vector3.down * (6 * h * h); j.P = Vector3.Lerp(j.P, goal, 1 - Mathf.Exp(-9 * h));
                        for (int i = 0; i < legs.Length; i += 2) { Vector3 a = legs[i].position, ab = legs[i + 1].position - a, on = a + ab * Mathf.Clamp01(Vector3.Dot(j.P - a, ab) / Mathf.Max(1e-6f, ab.sqrMagnitude)), off = j.P - on; float r = i < 4 ? .125f : .095f, d = off.magnitude; if (d < r && d > 1e-5f) j.P = on + off * (r / d); }
                        if (j.P.y < .04f) j.P.y = .04f; j.P = from + (j.P - from).normalized * j.Length;
                    }
                    var dir = Vector3.RotateTowards(rest, (j.P - from).normalized, .75f, 0); j.P = from + dir * j.Length; j.T.rotation = Quaternion.FromToRotation(rest, dir) * j.T.rotation;
                }
            }
            fresh = false;
        }
    }
}
