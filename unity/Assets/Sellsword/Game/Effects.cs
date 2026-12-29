using System.Collections.Generic;
using Sellsword.Core;
using UnityEngine;

namespace Sellsword.Game
{
    /// Turns what happened into light, sparks and rings. Plain shapes for now, but every edge is drawn exactly where the hit reaches.
    public sealed class Effects
    {
        // Colours are a language: enemy danger is always this red and nothing else is
        static readonly Color Danger = new Color(3.2f, .25f, .12f), Fire = new Color(3.4f, 1.15f, .25f), Frost = new Color(.6f, 1.9f, 3.2f), Steel = new Color(2.2f, 1.9f, 1.4f);
        sealed class Ring { public LineRenderer Line; public float T = 9, Life, From, To; public bool Hold; public Color C; }
        sealed class Flash { public Light L; public float T = 9, Life, Power; }
        sealed class Bolt { public GameObject O; public TrailRenderer Trail; public Light L; public MeshRenderer Mesh; public Shot For; }
        readonly Transform root; readonly Material glow; readonly List<Ring> rings = new List<Ring>(); readonly List<Flash> flashes = new List<Flash>(); readonly List<Bolt> bolts = new List<Bolt>(); readonly ParticleSystem sparks; readonly Mesh ball; readonly MaterialPropertyBlock block = new MaterialPropertyBlock(); static readonly int Base = Shader.PropertyToID("_BaseColor");
        const float Bright = 3.5f;   // particle colours cannot go past white, so the material carries the brightness
        public float Shake;

        public Effects(Transform parent, Material glow)
        {
            this.glow = glow; root = new GameObject("Effects").transform; root.SetParent(parent, false); var s = GameObject.CreatePrimitive(PrimitiveType.Sphere); ball = s.GetComponent<MeshFilter>().sharedMesh; Object.Destroy(s);
            var o = new GameObject("Sparks"); o.transform.SetParent(root, false); sparks = o.AddComponent<ParticleSystem>(); sparks.Stop(); var main = sparks.main; main.simulationSpace = ParticleSystemSimulationSpace.World; main.maxParticles = 1500; main.gravityModifier = .8f; main.playOnAwake = false; main.loop = true;
            var em = sparks.emission; em.enabled = false; var sh = sparks.shape; sh.enabled = false; var sz = sparks.sizeOverLifetime; sz.enabled = true; sz.size = new ParticleSystem.MinMaxCurve(1, AnimationCurve.Linear(0, 1, 1, 0)); var r = o.GetComponent<ParticleSystemRenderer>(); r.renderMode = ParticleSystemRenderMode.Mesh; r.mesh = ball; r.sharedMaterial = glow; block.SetColor(Base, new Color(Bright, Bright, Bright, 1)); r.SetPropertyBlock(block); sparks.Play();
        }
        static Vector3 V(Vec v, float y) { return new Vector3(v.x, y, v.z); }
        void Burst(Vector3 at, Color c, int n, float speed, float size, float life, Vector3 along = default(Vector3))
        {
            for (int i = 0; i < n; i++) { var p = new ParticleSystem.EmitParams(); p.position = at; var d = Random.onUnitSphere; d.y = Mathf.Abs(d.y); p.velocity = d * speed * Random.Range(.3f, 1) + along * speed * .6f; p.startSize = size * Random.Range(.5f, 1.2f); p.startLifetime = life * Random.Range(.5f, 1); p.startColor = new Color(c.r / Bright, c.g / Bright, c.b / Bright, 1); sparks.Emit(p, 1); }
        }
        void Light(Vector3 at, Color c, float power, float range, float life) { var f = flashes.Find(x => x.T >= x.Life); if (f == null) { if (flashes.Count >= 6) return; f = new Flash { L = new GameObject("Flash").AddComponent<Light>() }; f.L.transform.SetParent(root, false); f.L.type = LightType.Point; f.L.shadows = LightShadows.None; flashes.Add(f); } f.L.transform.position = at; f.L.color = c / Mathf.Max(1, c.maxColorComponent); f.L.range = range; f.Power = power; f.Life = life; f.T = 0; f.L.enabled = true; }
        void Circle(Vec at, float from, float to, float life, Color c, float width, bool hold = false)
        {
            var r = rings.Find(x => x.T >= x.Life); if (r == null) { r = new Ring { Line = new GameObject("Ring").AddComponent<LineRenderer>() }; r.Line.transform.SetParent(root, false); r.Line.useWorldSpace = false; r.Line.loop = true; r.Line.positionCount = 56; r.Line.sharedMaterial = glow; r.Line.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; r.Line.alignment = LineAlignment.TransformZ; r.Line.transform.localRotation = Quaternion.Euler(90, 0, 0); rings.Add(r); }
            r.Line.transform.position = V(at, .05f); r.Line.widthMultiplier = width; r.From = from; r.To = to; r.Life = life; r.T = 0; r.C = c; r.Hold = hold; r.Line.enabled = true;
        }

        public void React(Happening h, HeroView hero)
        {
            switch (h.What)
            {
                case Ev.Shot: hero.Kick(); Burst(V(h.At, 1.25f), Steel, 4, 3, .04f, .14f, V(h.Dir, 0)); break;
                case Ev.CastStart: Light(hero.Hand, h.Id == "frost_ring" ? Frost : Fire, 3, 4, .35f); Burst(hero.Hand, h.Id == "frost_ring" ? Frost : Fire, 10, .9f, .05f, .35f); break;
                case Ev.Release: Light(V(h.At, 1.2f), Fire, 7, 6, .18f); Burst(V(h.At, 1.2f), Fire, 12, 4, .06f, .25f, V(h.Dir, 0)); Shake = Mathf.Max(Shake, .03f); break;
                case Ev.Ring: Circle(h.At, .3f, h.Amount, .30f, Frost, .22f); Circle(h.At, .2f, h.Amount, .55f, Frost * .4f, .1f); Light(V(h.At, .8f), Frost, 9, h.Amount * 2, .4f); for (int i = 0; i < 40; i++) { var d = Vec.At(i * M.Pi / 20); Burst(V(h.At + d * (h.Amount * .8f), .1f), Frost, 1, 1.6f, .09f, .5f, V(d, .3f)); } Shake = Mathf.Max(Shake, .06f); break;
                case Ev.ShotHit: Burst(V(h.At, 1.15f), h.Id == "loose" ? Steel : Fire, h.Id == "loose" ? 7 : 5, 3.5f, .05f, .25f, V(h.Dir, 0) * -.4f); break;
                case Ev.Burst: Circle(h.At, h.Amount * .35f, h.Amount, .22f, Fire, .20f); Burst(V(h.At, .9f), Fire, 34, 6, .11f, .5f); Light(V(h.At, 1), Fire, 16, h.Amount * 4, .3f); Shake = Mathf.Max(Shake, .09f); break;
                case Ev.EnemyDied: Burst(V(h.At, 1.1f), new Color(.5f, .8f, 1), 16, 3.2f, .06f, .8f, V(h.Dir, .2f)); Shake = Mathf.Max(Shake, .04f); break;
                case Ev.EnemySpawn: Circle(h.At, .1f, .9f, .9f, new Color(.25f, .4f, .55f), .08f); break;
                case Ev.PlayerHurt: Shake = Mathf.Max(Shake, .16f); Burst(V(h.At, 1.2f), new Color(1.6f, .1f, .08f), 12, 3, .06f, .4f, V(h.Dir, 0)); break;
                case Ev.FuseLit: Circle(h.At, h.Amount, h.Amount, .95f, Danger, .12f, true); Circle(h.At, .05f, h.Amount, .95f, Danger * .6f, .07f, true); break;
                case Ev.FuseBlast: Circle(h.At, h.Amount * .4f, h.Amount, .25f, Danger, .3f); Burst(V(h.At, .5f), Danger, 40, 7, .12f, .55f); Light(V(h.At, 1), Danger, 16, h.Amount * 3.5f, .35f); Shake = Mathf.Max(Shake, .12f); break;
                case Ev.DodgeStart: Burst(V(h.At, .05f), new Color(.30f, .27f, .23f), 7, 1.4f, .10f, .4f); break;
                case Ev.DodgeLand: Burst(V(h.At, .05f), new Color(.30f, .27f, .23f), 10, 1.7f, .11f, .45f); Shake = Mathf.Max(Shake, .03f); break;
                case Ev.Drop: { var c = Hud.Colour(h.Id) * 2; Circle(h.At, .1f, .5f, .5f, c, .07f); if (h.Id == "rare" || h.Id == "unique") Light(V(h.At, .6f), c, 8, 5, .8f); break; }
            }
        }
        public void Show(World w, float between, float dt)
        {
            foreach (var b in bolts) if (b.For != null && !w.Shots.Contains(b.For)) { b.For = null; b.O.SetActive(false); }
            foreach (var s in w.Shots)
            {
                var b = bolts.Find(x => x.For == s); bool fire = s.N.Skill.Id != "loose", made = b == null;
                if (made)
                {
                    b = bolts.Find(x => x.For == null); if (b == null) { b = new Bolt { O = new GameObject("Bolt") }; b.O.transform.SetParent(root, false); var ch = new GameObject("Ball"); ch.transform.SetParent(b.O.transform, false); ch.AddComponent<MeshFilter>().sharedMesh = ball; b.Mesh = ch.AddComponent<MeshRenderer>(); b.Mesh.sharedMaterial = glow; b.Mesh.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; b.Trail = b.O.AddComponent<TrailRenderer>(); b.Trail.sharedMaterial = glow; b.Trail.minVertexDistance = .05f; b.Trail.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; b.L = b.O.AddComponent<Light>(); b.L.type = LightType.Point; bolts.Add(b); }
                    b.For = s; var c = fire ? Fire : Steel; block.SetColor(Base, c); b.Mesh.SetPropertyBlock(block); b.Trail.SetPropertyBlock(block); b.Mesh.transform.localScale = fire ? Vector3.one * .30f : new Vector3(.05f, .05f, .34f); b.Trail.time = fire ? .16f : .06f; b.Trail.widthCurve = AnimationCurve.Linear(0, fire ? .24f : .05f, 1, 0); b.L.enabled = fire; b.L.color = new Color(1, .5f, .18f); b.L.range = 5; b.L.intensity = 5;
                }
                var at = s.Was + (s.At - s.Was) * between; b.O.transform.position = V(at, 1.2f); b.O.transform.rotation = Quaternion.LookRotation(V(s.Dir, 0)); if (made) { b.O.SetActive(true); b.Trail.Clear(); } if (fire && Random.value < dt * 50) Burst(b.O.transform.position, Fire, 1, .6f, .07f, .3f);
            }
            foreach (var r in rings) { if (r.T >= r.Life) continue; r.T += dt; if (r.T >= r.Life) { r.Line.enabled = false; continue; } float u = r.T / r.Life, k = r.Hold ? u : 1 - (1 - u) * (1 - u); float size = Mathf.Max(.01f, Mathf.Lerp(r.From, r.To, k) - r.Line.widthMultiplier / 2); for (int i = 0; i < 56; i++) { float a = i * Mathf.PI * 2 / 56; r.Line.SetPosition(i, new Vector3(Mathf.Cos(a) * size, Mathf.Sin(a) * size, 0)); } block.SetColor(Base, r.C * (r.Hold ? 1 : 1 - u * u)); r.Line.SetPropertyBlock(block); }
            foreach (var f in flashes) { if (f.T >= f.Life) continue; f.T += dt; float u = f.T / f.Life; f.L.intensity = f.Power * Mathf.Clamp01(1 - u); if (u >= 1) f.L.enabled = false; } Shake *= 1 - M.Damp(9, dt);
        }
    }
}
