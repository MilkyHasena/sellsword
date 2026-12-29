using System.Collections.Generic;
using System.IO;
using Sellsword.Core;
using UnityEngine;
using UnityEngine.UIElements;

namespace Sellsword.Game
{
    /// Puts everything together: reads the controls, runs the fight 60 times a second, and hands the results to the pictures and the screen.
    public sealed class GameRoot : MonoBehaviour
    {
        public TextAsset[] data; public GameObject heroModel, huskModel; public AnimationClip[] heroClips, huskClips; public Material glow; public Camera view; public UIDocument screen; public StyleSheet style;
        [Tooltip("The same number always gives the same fight. 0 picks a new one each time.")] public int seed;
        public World World { get; private set; }
        HeroView hero; Effects effects; Hud hud; readonly List<EnemyView> foes = new List<EnemyView>(); float left, zoom = 1, freeze; Vector3 look; bool dodge, drink; Plane ground = new Plane(Vector3.up, 0);

        void Start() { Begin(null); effects = new Effects(transform, glow); hero = new HeroView(heroModel, heroClips, transform); if (style != null) screen.rootVisualElement.styleSheets.Add(style); hud = new Hud(this, screen.rootVisualElement, view); look = Spot(); }
        string Text(string name) { foreach (var t in data) if (t != null && t.name == name) return t.text; throw new FileNotFoundException("Missing data file " + name); }
        /// fresh: data files that were just edited, or null for the ones that came with the scene.
        void Begin(Dictionary<string, string> fresh)
        {
            var rules = Rules.Load(n => fresh != null ? fresh[n] : Text(n)); foreach (var p in rules.Problems()) Debug.LogWarning("Data: " + p);
            World = new World(rules, seed != 0 ? (ulong)seed : (ulong)System.DateTime.Now.Ticks);
        }
        public void Restart() { World.Restart(); foreach (var f in foes) f.Destroy(); foes.Clear(); hero.Fresh(); look = Spot(); hud.Close(); }
        Vector3 Spot() { return new Vector3(World.P.At.x, .9f, World.P.At.z); }

        void Update()
        {
            float dt = Mathf.Min(Time.deltaTime, .1f); if (Controls.Pause) hud.Escape(); if (Controls.Bag) hud.ToggleBag(); if (Controls.Take && !hud.Open) World.PickUp(World.Nearest());
            zoom = Mathf.Clamp(zoom - (hud.Open ? 0 : Controls.Wheel * .08f), .55f, 1.35f); bool still = hud.Open; hud.React(World.News, true); World.News.Clear();
            if (!still) { dodge |= Controls.Dodge; drink |= Controls.Drink; freeze -= dt; if (freeze <= 0) left += dt; }
            int guard = 0; while (left >= World.Step && guard++ < 8)
            {
                left -= World.Step; World.Tick(Ask()); dodge = drink = false;
                foreach (var h in World.News) { effects.React(h, hero); if (h.What == Ev.EnemyHurt) { foreach (var f in foes) if (f.Who == h.Who) f.Sting(); if (h.Crit) freeze = Mathf.Max(freeze, .035f); } else if (h.What == Ev.EnemyDied) freeze = Mathf.Max(freeze, h.Who.Rarity == "rare" ? .09f : .045f); else if (h.What == Ev.PlayerHurt) freeze = Mathf.Max(freeze, .06f); }
                hud.React(World.News, false); World.News.Clear();
            }
            if (guard > 8) left = 0; float between = Mathf.Clamp01(left / World.Step), shown = still ? 0 : freeze > 0 ? dt * .1f : dt;
            foreach (var e in World.Enemies) if (!foes.Exists(f => f.Who == e)) foes.Add(new EnemyView(e, huskModel, huskClips, transform));
            for (int i = foes.Count - 1; i >= 0; i--) if (!World.Enemies.Contains(foes[i].Who)) { foes[i].Destroy(); foes.RemoveAt(i); }
            if (shown > 0) { hero.Show(World.P, between, shown); foreach (var f in foes) f.Show(between, shown); effects.Show(World, between, shown); }
            // the camera sits high behind the lower left corner and leans a little toward the cursor
            var to = Spot(); if (!hud.Open) { var a = World.P.Aim - World.P.At; to += Vector3.ClampMagnitude(new Vector3(a.x, 0, a.z) * .12f, 1.3f); } look = Vector3.Lerp(look, to, M.Damp(7, dt)); var turn = Quaternion.Euler(50, 45, 0); view.transform.rotation = turn; view.transform.position = look - turn * Vector3.forward * (17 * zoom) + turn * (Vector3)(Random.insideUnitCircle * effects.Shake); hud.Show(World, foes);
#if UNITY_EDITOR
            Watch();
#endif
        }
        Wish Ask()
        {
            var w = new Wish { Dodge = dodge, Drink = drink, Aim = World.P.Aim }; var m = Controls.Move; w.Move = new Vec(m.x + m.y, m.y - m.x) * .70710678f; w.Sprint = Controls.Sprint;
            var ray = view.ScreenPointToRay(Controls.Pointer); float d; if (ground.Raycast(ray, out d)) { var p = ray.GetPoint(d); w.Aim = new Vec(p.x, p.z); }
            // the cursor counts as on an enemy when it is anywhere on its body, not only at its feet
            float best = .5f; foreach (var e in World.Enemies) { if (!e.Alive) continue; var c = new Vector3(e.At.x, 1, e.At.z); var on = ray.origin + ray.direction * Vector3.Dot(c - ray.origin, ray.direction); var off = on - c; off.y = Mathf.Max(0, Mathf.Abs(off.y) - .8f); if (off.magnitude < best) { best = off.magnitude; w.Aim = e.At; } }
            if (!hud.PointerOver) { w.Attack = Controls.Attack; w.Skill = Controls.Skill1 ? "fire_bolt" : null; } if (Controls.Skill2) w.Skill = "frost_ring"; return w;
        }
#if UNITY_EDITOR
        // Save a data file while playing and the fight starts again with the new numbers.
        float nextLook; System.DateTime seen;
        void Watch()
        {
            if (Time.unscaledTime < nextLook) return; nextLook = Time.unscaledTime + 1; var dir = Path.Combine(Application.dataPath, "Sellsword/Data"); var last = System.DateTime.MinValue; foreach (var f in Directory.GetFiles(dir, "*.json")) { var t = File.GetLastWriteTimeUtc(f); if (t > last) last = t; } if (seen == default(System.DateTime)) seen = last; if (last <= seen) return; seen = last;
            try { var all = new Dictionary<string, string>(); foreach (var f in Directory.GetFiles(dir, "*.json")) all[Path.GetFileNameWithoutExtension(f)] = File.ReadAllText(f); Begin(all); Restart(); Debug.Log("Read the data files again."); } catch (System.Exception e) { Debug.LogError("The data files have a mistake, so the old numbers stay: " + e.Message); }
        }
#endif
        void OnDestroy() { if (hero != null) hero.Body.Destroy(); foreach (var f in foes) f.Destroy(); }
    }
}
