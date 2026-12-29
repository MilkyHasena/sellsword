using System.Collections.Generic;
using System.IO;
using Sellsword.Core;
using Sellsword.Game;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.UIElements;

namespace Sellsword.EditorTools
{
    /// Builds what Unity has to make for itself: import settings, materials, prefabs and the arena scene.
    /// Runs by itself the first time the project opens. Later it is in the menu: Sellsword.
    public static class Setup
    {
        const string Top = "Assets/Sellsword/", Made = Top + "Made/", Scene = Top + "Scenes/Arena.unity";
        static readonly string[] Loops = { "Idle", "Walk", "Jog", "Sprint", "Run" };

        // Uses the editor's update, not delayCall: when any delayCall fails, Unity drops all the others, and its own search indexing can fail on a first open.
        [InitializeOnLoadMethod]
        static void First() { if (!Application.isBatchMode && !File.Exists(Scene)) EditorApplication.update += Try; }
        static void Try()
        {
            if (EditorApplication.isCompiling || EditorApplication.isUpdating || EditorApplication.isPlayingOrWillChangePlaymode) return;
            EditorApplication.update -= Try; if (!File.Exists(Scene)) Build();
        }
        [MenuItem("Sellsword/Open the arena")] static void Open() { if (EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) { if (File.Exists(Scene)) EditorSceneManager.OpenScene(Scene); else Build(); } }
        [MenuItem("Sellsword/Rebuild the arena from scratch")] static void Again() { if (EditorUtility.DisplayDialog("Rebuild the arena", "This replaces the arena scene and everything in the Made folder. Changes you made there by hand are lost.", "Rebuild", "Cancel")) Build(); }
        [MenuItem("Sellsword/Check the data files")] static void Data() { try { var bad = Rules.Load(n => File.ReadAllText(Top + "Data/" + n + ".json")).Problems(); foreach (var p in bad) Debug.LogWarning(p); if (bad.Count == 0) Debug.Log("The data files are fine."); } catch (System.Exception e) { Debug.LogError(e.Message); } }

        /// Also callable without the window: -executeMethod Sellsword.EditorTools.Setup.Build
        public static void Build()
        {
            try
            {
                Directory.CreateDirectory(Made); Directory.CreateDirectory(Top + "Scenes"); AssetDatabase.Refresh();
                Step("Lighting and drawing", .1f); PlayerSettings.colorSpace = ColorSpace.Linear; Pipeline();
                Step("Textures", .25f); Textures(); Step("Characters", .4f); Model("hero"); Model("husk");
                Step("Materials", .7f); var hero = Prefab("hero"); var husk = Prefab("husk"); Step("Arena", .85f); Arena(hero, husk);
                AssetDatabase.SaveAssets(); Debug.Log("Sellsword is ready. Press Play.");
            }
            finally { EditorUtility.ClearProgressBar(); }
        }
        static void Step(string what, float at) { if (!Application.isBatchMode) EditorUtility.DisplayProgressBar("Setting up Sellsword", what, at); }
        static T Find<T>(string path) where T : Object
        {
            var a = AssetDatabase.LoadAssetAtPath<T>(path); if (a != null || !File.Exists(path)) return a;
            AssetDatabase.ImportAsset(path, ImportAssetOptions.ForceSynchronousImport | ImportAssetOptions.ForceUpdate); return AssetDatabase.LoadAssetAtPath<T>(path);
        }
        static T Load<T>(string path) where T : Object { var a = Find<T>(path); if (a == null) throw new FileNotFoundException("Could not load " + Why(path)); return a; }
        /// Everything needed to see from one line in the Console why a file did not load.
        static string Why(string path)
        {
            if (!File.Exists(path)) return path + ". The file is not in the project folder, so the download or unzip was incomplete."; var im = AssetImporter.GetAtPath(path); var t = AssetDatabase.GetMainAssetTypeAtPath(path);
            return path + ". The file is there (" + new FileInfo(path).Length + " bytes) but Unity did not import it: importer " + (im == null ? "none" : im.GetType().Name) + ", asset type " + (t == null ? "none" : t.Name) + ", Unity " + Application.unityVersion + ".";
        }
        /// A picture. If Unity will not import it, it is read straight from the file, and if there is no file the material stays plain: a missing picture never stops the game.
        static Texture2D Picture(string path)
        {
            var a = Find<Texture2D>(path); if (a != null) return a; string copy = Made + Path.GetFileNameWithoutExtension(path) + ".asset"; a = AssetDatabase.LoadAssetAtPath<Texture2D>(copy); if (a != null) return a;
            Debug.LogWarning("Going on without the normal import of " + Why(path)); if (!File.Exists(path)) return null; bool palette = !path.Contains("/tex/");
            var t = new Texture2D(2, 2, TextureFormat.RGBA32, !palette, !Path.GetFileNameWithoutExtension(path).EndsWith("_c")); if (!t.LoadImage(File.ReadAllBytes(path))) { Debug.LogWarning("The picture is damaged: " + path); Object.DestroyImmediate(t); return null; }
            t.name = Path.GetFileNameWithoutExtension(path); if (palette) t.filterMode = FilterMode.Point; else t.anisoLevel = 4; return Save(t, copy);
        }
        static T Save<T>(T made, string path) where T : Object { AssetDatabase.DeleteAsset(path); AssetDatabase.CreateAsset(made, path); return made; }

        static void Pipeline()
        {
            GraphicsSettings.defaultRenderPipeline = null;   // let go of the old one before it is replaced, or Unity reports a missing renderer
            var draw = ScriptableObject.CreateInstance<UniversalRendererData>(); draw.postProcessData = Load<PostProcessData>("Packages/com.unity.render-pipelines.universal/Runtime/Data/PostProcessData.asset"); Save(draw, Made + "Renderer.asset");
            var urp = UniversalRenderPipelineAsset.Create(draw); urp.supportsHDR = true; urp.shadowDistance = 45; urp.maxAdditionalLightsCount = 8; Save(urp, Made + "Pipeline.asset"); GraphicsSettings.defaultRenderPipeline = urp;
        }
        static void Textures()
        {
            // goes by the files on disk, so a picture that Unity has not imported properly is not passed over
            foreach (var file in Directory.GetFiles(Top + "Art", "*.*", SearchOption.AllDirectories))
            {
                if (!file.EndsWith(".jpg") && !file.EndsWith(".png")) continue; var path = file.Replace('\\', '/'); var im = AssetImporter.GetAtPath(path) as TextureImporter; if (im == null) continue; var n = Path.GetFileNameWithoutExtension(path);
                im.textureShape = TextureImporterShape.Texture2D; if (n.EndsWith("_n")) im.textureType = TextureImporterType.NormalMap; else { im.textureType = TextureImporterType.Default; im.sRGBTexture = n.EndsWith("_c"); }
                if (n == "hero_hair_c" || n == "husk_c") { im.mipmapEnabled = false; im.filterMode = FilterMode.Point; im.textureCompression = TextureImporterCompression.Uncompressed; im.npotScale = TextureImporterNPOTScale.None; } im.anisoLevel = 4; im.SaveAndReimport();
            }
        }
        static void Model(string name)
        {
            var path = Top + "Art/" + name + ".fbx"; Load<GameObject>(path); var im = (ModelImporter)AssetImporter.GetAtPath(path); im.bakeAxisConversion = true; im.materialImportMode = ModelImporterMaterialImportMode.None; im.importCameras = false; im.importLights = false; im.importBlendShapes = false;
            im.animationType = ModelImporterAnimationType.Generic; im.avatarSetup = ModelImporterAvatarSetup.CreateFromThisModel; im.optimizeGameObjects = false; im.importAnimation = true; im.SaveAndReimport();
            var clips = im.defaultClipAnimations; foreach (var c in clips) { c.name = c.name.Substring(c.name.LastIndexOf('|') + 1); c.loopTime = System.Array.Exists(Loops, l => c.name == l || c.name.StartsWith(l + "_")); } im.clipAnimations = clips; im.SaveAndReimport();
        }
        static AnimationClip[] Clips(string name) { var l = new List<AnimationClip>(); foreach (var a in AssetDatabase.LoadAllAssetsAtPath(Top + "Art/" + name + ".fbx")) { var c = a as AnimationClip; if (c != null && !c.name.StartsWith("__preview__")) l.Add(c); } if (l.Count == 0) throw new System.InvalidOperationException("No animations in " + name + ".fbx"); return l.ToArray(); }

        static Material Mat(string name, string shader, Color colour)
        {
            var s = Shader.Find(shader); if (s == null) throw new System.InvalidOperationException("Shader not found: " + shader + ". Is the Universal RP package installed?"); var m = new Material(s) { name = name }; m.SetColor("_BaseColor", colour); return Save(m, Made + name + ".mat");
        }
        static Material Lit(string name, Color colour, float smooth, string tex = null, float tile = 1)
        {
            var m = Mat(name, "Universal Render Pipeline/Lit", colour); m.SetFloat("_Smoothness", smooth); if (tex == null) return m; string p = Top + "Art/tex/" + tex;
            Texture2D c = Picture(p + "_c.jpg"), n = Picture(p + "_n.jpg"), k = Picture(p + "_m.png"), o = File.Exists(p + "_o.jpg") ? Picture(p + "_o.jpg") : null; if (c != null) m.SetTexture("_BaseMap", c);
            if (n != null) { m.SetTexture("_BumpMap", n); m.EnableKeyword("_NORMALMAP"); } if (k != null) { m.SetTexture("_MetallicGlossMap", k); m.EnableKeyword("_METALLICSPECGLOSSMAP"); } else m.SetFloat("_Smoothness", .3f); if (o != null) { m.SetTexture("_OcclusionMap", o); m.EnableKeyword("_OCCLUSIONMAP"); }
            m.SetTextureScale("_BaseMap", Vector2.one * tile); EditorUtility.SetDirty(m); return m;
        }
        static Material Shine(Material m) { m.EnableKeyword("_EMISSION"); m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.RealtimeEmissive; EditorUtility.SetDirty(m); return m; }
        static Material Glow()
        {
            var m = Mat("Glow", "Universal Render Pipeline/Particles/Unlit", Color.white); m.SetFloat("_Surface", 1); m.SetFloat("_Blend", 2); m.SetFloat("_SrcBlend", (float)BlendMode.One); m.SetFloat("_DstBlend", (float)BlendMode.One); m.SetFloat("_SrcBlendAlpha", (float)BlendMode.One); m.SetFloat("_DstBlendAlpha", (float)BlendMode.One); m.SetFloat("_ZWrite", 0); m.SetFloat("_Cull", 0);
            m.EnableKeyword("_SURFACE_TYPE_TRANSPARENT"); m.SetOverrideTag("RenderType", "Transparent"); m.renderQueue = (int)RenderQueue.Transparent; EditorUtility.SetDirty(m); return m;
        }
        /// The model with its materials on. Each mesh is named after the piece and the material it uses.
        static GameObject Prefab(string name)
        {
            var by = new Dictionary<string, Material>();
            if (name == "hero") { by["atlasA"] = Lit("Hero cloth", Color.white, 1, "hero_A"); by["atlasB"] = Lit("Hero leather", Color.white, 1, "hero_B"); var h = Lit("Hero hair", Color.white, .35f); h.SetTexture("_BaseMap", Picture(Top + "Art/hero_hair_c.png")); h.SetFloat("_Cull", 0); h.doubleSidedGI = true; by["hair"] = h; foreach (var k in new[] { "atlasA", "atlasB" }) by[k].SetFloat("_Cull", 0); }
            else { var c = Shine(Lit("Husk", Color.white, .15f)); c.SetTexture("_BaseMap", Picture(Top + "Art/husk_c.png")); c.SetFloat("_Cull", 0); by["husk"] = c; var e = Shine(Lit("Husk eyes", new Color(.5f, .8f, 1), .5f)); e.SetColor("_EmissionColor", new Color(1.6f, 3.4f, 4.6f)); by["eyes"] = e; }
            var o = (GameObject)PrefabUtility.InstantiatePrefab(Load<GameObject>(Top + "Art/" + name + ".fbx"));
            foreach (var r in o.GetComponentsInChildren<Renderer>()) { Material m = null; foreach (var k in by) if (r.name.EndsWith(k.Key)) { m = k.Value; break; } if (m == null) { Debug.LogWarning("No material for " + r.name); continue; } var all = new Material[r.sharedMaterials.Length]; for (int i = 0; i < all.Length; i++) all[i] = m; r.sharedMaterials = all; var s = r as SkinnedMeshRenderer; if (s != null) s.updateWhenOffscreen = true; }
            var made = PrefabUtility.SaveAsPrefabAsset(o, Made + name + ".prefab"); Object.DestroyImmediate(o); return made;
        }

        static GameObject Block(PrimitiveType t, string name, Vector3 at, Vector3 size, Material m, Transform to) { var o = GameObject.CreatePrimitive(t); o.name = name; o.transform.SetParent(to, false); o.transform.localPosition = at; o.transform.localScale = size; o.GetComponent<MeshRenderer>().sharedMaterial = m; Object.DestroyImmediate(o.GetComponent<Collider>()); o.isStatic = true; return o; }
        static void Arena(GameObject hero, GameObject husk)
        {
            var glow = Glow(); var stone = Lit("Stone", new Color(.8f, .78f, .75f), 1, "stone", 2); var floor = Lit("Floor", new Color(.75f, .75f, .78f), 1, "floor", 6); var ember = Shine(Lit("Ember", new Color(.1f, .04f, .02f), .2f)); ember.SetColor("_EmissionColor", new Color(5, 1.6f, .4f)); var iron = Lit("Iron", new Color(.08f, .08f, .09f), .4f);
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single); var yard = new GameObject("Yard").transform; var w = new World(Rules.Load(n => File.ReadAllText(Top + "Data/" + n + ".json")), 1); float half = w.Half;
            Block(PrimitiveType.Plane, "Floor", Vector3.zero, new Vector3(4, 1, 4), floor, yard);
            // the pillars and walls stand exactly where the fight says they are
            foreach (var p in w.Pillars) { Block(PrimitiveType.Cylinder, "Pillar", new Vector3(p.At.x, .22f, p.At.z), new Vector3(p.Radius * 2, .22f, p.Radius * 2), stone, yard); if (p.Radius < 1.2f) Block(PrimitiveType.Cylinder, "Shaft", new Vector3(p.At.x, 1.5f, p.At.z), new Vector3(p.Radius * 1.6f, 1.5f, p.Radius * 1.6f), stone, yard); else { Block(PrimitiveType.Cylinder, "Bowl", new Vector3(p.At.x, .7f, p.At.z), new Vector3(1.4f, .28f, 1.4f), iron, yard); Block(PrimitiveType.Cylinder, "Embers", new Vector3(p.At.x, .95f, p.At.z), new Vector3(1.2f, .05f, 1.2f), ember, yard); Lamp(new Vector3(p.At.x, 2.2f, p.At.z), 22, 13, yard); } }
            // low walls on the two sides nearest the camera, so nothing hides the fight
            for (int s = 0; s < 4; s++) { bool x = s < 2; float side = s % 2 == 0 ? 1 : -1, high = side > 0 ? 3 : .5f, l = half * 2 + 2; Block(PrimitiveType.Cube, "Wall", x ? new Vector3(side * (half + .5f), high / 2, 0) : new Vector3(0, high / 2, side * (half + .5f)), x ? new Vector3(1, high, l) : new Vector3(l, high, 1), stone, yard); }
            foreach (var c in new[] { new Vector3(-half + .6f, 0, half - .6f), new Vector3(half - .6f, 0, half - .6f), new Vector3(half - .6f, 0, -half + .6f) }) { Block(PrimitiveType.Cylinder, "Brazier", c + Vector3.up * .55f, new Vector3(.5f, .55f, .5f), iron, yard); Block(PrimitiveType.Sphere, "Coals", c + Vector3.up * 1.12f, new Vector3(.42f, .2f, .42f), ember, yard); Lamp(c + Vector3.up * 1.9f, 18, 11, yard); }
            var moon = new GameObject("Moon").AddComponent<Light>(); moon.type = LightType.Directional; moon.color = new Color(.62f, .74f, 1); moon.intensity = 1.3f; moon.shadows = LightShadows.Soft; moon.transform.rotation = Quaternion.Euler(52, -35, 0);
            RenderSettings.ambientMode = AmbientMode.Flat; RenderSettings.ambientLight = new Color(.13f, .15f, .20f); RenderSettings.skybox = null; RenderSettings.fog = true; RenderSettings.fogMode = FogMode.Linear; RenderSettings.fogStartDistance = 20; RenderSettings.fogEndDistance = 46; RenderSettings.fogColor = new Color(.03f, .035f, .05f);
            var cam = new GameObject("Camera").AddComponent<Camera>(); cam.tag = "MainCamera"; cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = RenderSettings.fogColor; cam.fieldOfView = 34; cam.nearClipPlane = 1; cam.farClipPlane = 80; cam.gameObject.AddComponent<AudioListener>(); cam.gameObject.AddComponent<UniversalAdditionalCameraData>().renderPostProcessing = true; cam.transform.rotation = Quaternion.Euler(50, 45, 0); cam.transform.position = new Vector3(0, 1, -4) - cam.transform.forward * 17;
            var look = Save(ScriptableObject.CreateInstance<VolumeProfile>(), Made + "Look.asset"); Add<Tonemapping>(look).mode.Override(TonemappingMode.ACES); var bloom = Add<Bloom>(look); bloom.threshold.Override(.9f); bloom.intensity.Override(.7f); Add<Vignette>(look).intensity.Override(.25f); Add<ColorAdjustments>(look).postExposure.Override(.35f); EditorUtility.SetDirty(look); var vol = new GameObject("Look").AddComponent<Volume>(); vol.isGlobal = true; vol.sharedProfile = look;
            var panel = ScriptableObject.CreateInstance<PanelSettings>(); panel.themeStyleSheet = Load<ThemeStyleSheet>(Top + "UI/Game.tss"); panel.scaleMode = PanelScaleMode.ScaleWithScreenSize; panel.referenceResolution = new Vector2Int(1600, 900); panel.screenMatchMode = PanelScreenMatchMode.MatchWidthOrHeight; panel.match = .5f; Save(panel, Made + "Panel.asset"); var ui = new GameObject("Screen").AddComponent<UIDocument>(); ui.panelSettings = panel;
            var g = new GameObject("Game").AddComponent<GameRoot>(); var data = new List<TextAsset>(); foreach (var n in new[] { "rules", "skills", "items", "monsters", "passives" }) data.Add(Load<TextAsset>(Top + "Data/" + n + ".json")); g.data = data.ToArray(); g.heroModel = hero; g.huskModel = husk; g.heroClips = Clips("hero"); g.huskClips = Clips("husk"); g.glow = glow; g.view = cam; g.screen = ui; g.style = Load<StyleSheet>(Top + "UI/Game.uss");
            EditorSceneManager.MarkSceneDirty(scene); EditorSceneManager.SaveScene(scene, Scene); EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(Scene, true) };
        }
        static T Add<T>(VolumeProfile p) where T : VolumeComponent { var c = p.Add<T>(true); c.name = typeof(T).Name; AssetDatabase.AddObjectToAsset(c, p); return c; }
        static void Lamp(Vector3 at, float power, float range, Transform to) { var l = new GameObject("Firelight").AddComponent<Light>(); l.transform.SetParent(to, false); l.transform.localPosition = at; l.type = LightType.Point; l.color = new Color(1, .56f, .24f); l.intensity = power; l.range = range; l.shadows = LightShadows.None; }
    }
}
