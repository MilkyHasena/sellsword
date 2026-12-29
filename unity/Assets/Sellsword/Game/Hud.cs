using System;
using System.Collections.Generic;
using Sellsword.Core;
using UnityEngine;
using UnityEngine.UIElements;

namespace Sellsword.Game
{
    /// Everything on the screen: life, mana, skills, names on the ground, the bag, and the menus. Looks are in UI/Game.uss.
    public sealed class Hud
    {
        readonly GameRoot game; readonly VisualElement root, life, mana, world, bag, menu, bagList, wornList, detail, skillList; readonly Label lifeText, manaText, note, waveText, flask, menuTitle, menuText, bagTitle; readonly Button resume; readonly Camera cam; readonly Dictionary<string, VisualElement> cooldown = new Dictionary<string, VisualElement>();
        readonly List<Label> numbers = new List<Label>(); readonly List<Vector3> numberAt = new List<Vector3>(); readonly List<float> numberT = new List<float>(); readonly Dictionary<Drop, Button> names = new Dictionary<Drop, Button>(); readonly Dictionary<EnemyView, VisualElement> bars = new Dictionary<EnemyView, VisualElement>();
        Item chosen; float noteT; bool ended;
        World W { get { return game.World; } }
        public bool Open { get { return Shown(bag) || Shown(menu); } }
        static bool Shown(VisualElement e) { return e.style.display == DisplayStyle.Flex; }
        static void See(VisualElement e, bool on) { e.style.display = on ? DisplayStyle.Flex : DisplayStyle.None; }
        public static Color Colour(string rarity) { return rarity == "unique" ? new Color(.94f, .48f, .16f) : rarity == "rare" ? new Color(.95f, .80f, .28f) : rarity == "magic" ? new Color(.45f, .62f, 1) : new Color(.82f, .80f, .75f); }

        static T Add<T>(VisualElement to, string cls, T e) where T : VisualElement { foreach (var c in cls.Split(' ')) e.AddToClassList(c); to.Add(e); return e; }
        static VisualElement Box(VisualElement to, string cls) { return Add(to, cls, new VisualElement { pickingMode = PickingMode.Ignore }); }
        static Label Say(VisualElement to, string cls, string text = "") { return Add(to, cls, new Label(text) { pickingMode = PickingMode.Ignore }); }
        static Button Press(VisualElement to, string cls, string text, Action go) { var b = Add(to, cls, new Button(go) { text = text }); b.focusable = false; return b; }

        public Hud(GameRoot game, VisualElement root, Camera cam)
        {
            this.game = game; this.root = root; this.cam = cam; root.AddToClassList("screen"); root.pickingMode = PickingMode.Ignore; world = Box(root, "layer");
            waveText = Say(root, "wave"); note = Say(root, "note"); var low = Box(root, "low"); var bars1 = Box(low, "bars"); var l = Box(bars1, "bar"); life = Box(l, "fill life"); lifeText = Say(l, "bar-text"); var m = Box(bars1, "bar thin"); mana = Box(m, "fill mana"); manaText = Say(m, "bar-text small");
            var row = Box(low, "row"); foreach (var s in new[] { "loose", "fire_bolt", "frost_ring" }) { var b = Box(row, "skill"); cooldown[s] = Box(b, "cooldown"); Say(b, "skill-key", s == "loose" ? "Click" : s == "fire_bolt" ? "Q" : "E"); Say(b, "skill-name", W.R.Skills[s].Name); } var f = Box(row, "skill"); Say(f, "skill-key", "1"); flask = Say(f, "skill-name");
            var right = Box(root, "corner"); Press(right, "button", "Bag  I", ToggleBag); Press(right, "button", "Menu  Esc", Escape);
            bag = Box(root, "panel wide"); bag.pickingMode = PickingMode.Position; bagTitle = Say(bag, "title"); var cols = Box(bag, "columns"); wornList = Add(cols, "column", new VisualElement()); bagList = Add(cols, "column", new ScrollView(ScrollViewMode.Vertical)); detail = Box(cols, "column detail"); skillList = Add(bag, "supports", new VisualElement());
            menu = Box(root, "panel"); menu.pickingMode = PickingMode.Position; menuTitle = Say(menu, "title"); menuText = Say(menu, "text"); resume = Press(menu, "button big", "Resume", Escape); Press(menu, "button big", "Start again", game.Restart); See(bag, false); See(menu, false);
        }
        public bool PointerOver { get { if (root.panel == null) return false; var p = Controls.Pointer; var at = RuntimePanelUtils.ScreenToPanel(root.panel, new Vector2(p.x, Screen.height - p.y)); return root.panel.Pick(at) != null; } }
        public void Close() { See(bag, false); See(menu, false); ended = false; foreach (var b in names.Values) b.RemoveFromHierarchy(); names.Clear(); foreach (var b in bars.Values) b.RemoveFromHierarchy(); bars.Clear(); }
        public void Escape() { if (Shown(bag)) { See(bag, false); return; } if (Shown(menu)) { See(menu, false); return; } menuTitle.text = "Paused"; menuText.text = "WASD move     Shift sprint     Space dodge\nClick shoot     Q or right-click Fire Bolt     E Frost Ring\n1 flask     F pick up     I bag     Wheel zoom"; resume.text = "Resume"; See(menu, true); }
        public void ToggleBag() { if (Shown(menu)) return; See(bag, !Shown(bag)); if (Shown(bag)) { chosen = null; Fill(); } else foreach (var i in W.P.Gear.Bag) i.New = false; }

        void Tell(string text) { note.text = text; noteT = 2.2f; }
        public void React(List<Happening> news, bool still)
        {
            foreach (var h in news) switch (h.What)
            {
                case Ev.EnemyHurt: Number(new Vector3(h.At.x, 1.9f, h.At.z), h.Amount.ToString("0"), h.Crit ? "crit" : null); break;
                case Ev.PlayerHurt: Number(new Vector3(h.At.x, 2, h.At.z), h.Amount.ToString("0"), "hurt"); break;
                case Ev.NoMana: Tell("Not enough mana"); break; case Ev.BagFull: Tell("Bag full"); break; case Ev.Picked: Tell("Picked up " + h.Item.Name); break;
                case Ev.Wave: Tell("Wave " + h.Amount.ToString("0") + " of " + W.R.Waves.Count); break;
            }
        }
        void Number(Vector3 at, string text, string cls)
        {
            int i = numberT.FindIndex(t => t >= .8f); if (i < 0) { if (numbers.Count >= 40) return; numbers.Add(Say(world, "number")); numberAt.Add(at); numberT.Add(0); i = numbers.Count - 1; }
            numbers[i].text = text; numbers[i].EnableInClassList("crit", cls == "crit"); numbers[i].EnableInClassList("hurt", cls == "hurt"); numberAt[i] = at + new Vector3(UnityEngine.Random.Range(-.25f, .25f), 0, 0); numberT[i] = 0; See(numbers[i], true);
        }
        void Place(VisualElement e, Vector3 at) { if (root.panel == null) return; var p = RuntimePanelUtils.CameraTransformWorldToPanel(root.panel, at, cam); e.style.left = p.x; e.style.top = p.y; }

        public void Show(World w, List<EnemyView> foes)
        {
            var p = w.P; float dt = Time.unscaledDeltaTime; life.style.width = Length.Percent(100 * p.Life / p.MaxLife); lifeText.text = Mathf.CeilToInt(p.Life) + " / " + Mathf.RoundToInt(p.MaxLife); mana.style.width = Length.Percent(100 * p.Mana / p.MaxMana); manaText.text = Mathf.FloorToInt(p.Mana).ToString(); flask.text = "Flask " + p.Flask;
            foreach (var c in cooldown) { float t, all = Mathf.Max(.01f, p.Numbers(c.Key).Cooldown); p.Cooldowns.TryGetValue(c.Key, out t); c.Value.style.height = Length.Percent(100 * Mathf.Clamp01(t / all)); }
            int alive = 0; foreach (var e in w.Enemies) if (e.State != Doing.Dead) alive++; waveText.text = w.Wave < 0 ? "Get ready" : "Wave " + (w.Wave + 1) + " of " + w.R.Waves.Count + (alive > 0 ? "     " + alive + " left" : ""); noteT -= dt; note.style.opacity = Mathf.Clamp01(noteT * 2);
            for (int i = 0; i < numbers.Count; i++) { if (numberT[i] >= .8f) continue; numberT[i] += dt; Place(numbers[i], numberAt[i] + Vector3.up * numberT[i]); numbers[i].style.opacity = Mathf.Clamp01((.8f - numberT[i]) * 4); if (numberT[i] >= .8f) See(numbers[i], false); }
            // names on the ground. The nearest one shows the key; a click works from a little farther away
            var near = w.Nearest(); foreach (var d in w.Drops) { Button b; if (!names.TryGetValue(d, out b)) { var it = d; b = Press(world, "drop", "", () => { if ((it.At - W.P.At).Length > 3.2f) Tell("Too far away"); else W.PickUp(it, 3.2f); }); b.style.color = Colour(d.Item.Rarity); names[d] = b; } b.text = (d == near ? "F   " : "") + d.Item.Name; b.EnableInClassList("near", d == near); Place(b, new Vector3(d.At.x, .35f, d.At.z)); }
            var gone = new List<Drop>(); foreach (var n in names) if (!w.Drops.Contains(n.Key)) { n.Value.RemoveFromHierarchy(); gone.Add(n.Key); } foreach (var d in gone) names.Remove(d);
            foreach (var f in foes) { VisualElement b; if (!bars.TryGetValue(f, out b)) { b = Box(world, "foe"); if (f.Who.Rarity != "plain") Say(b, "foe-name", f.Who.Name).style.color = Colour(f.Who.Rarity); Box(Box(b, "foe-bar"), "foe-fill"); bars[f] = b; } bool on = f.Who.State != Doing.Dead && (f.Who.Life < f.Who.MaxLife || f.Who.Rarity != "plain"); See(b, on); if (on) { Place(b, f.Top); b.Q(className: "foe-fill").style.width = Length.Percent(100 * f.Who.Life / f.Who.MaxLife); } }
            var lost = new List<EnemyView>(); foreach (var b in bars) if (!foes.Contains(b.Key)) { b.Value.RemoveFromHierarchy(); lost.Add(b.Key); } foreach (var f in lost) bars.Remove(f);
            if (w.Over && !ended && (w.Won || p.DeadT > 1.8f)) { ended = true; See(bag, false); menuTitle.text = w.Won ? "The yard is yours" : "You fell"; int n = w.Drops.Count; menuText.text = (w.Won ? "Cleared in " + w.Time.ToString("0") + " seconds." : "You reached wave " + (w.Wave + 1) + ".") + (n > 0 ? "\n" + n + (n == 1 ? " item is" : " items are") + " still on the ground." : ""); resume.text = w.Won ? "Keep exploring" : "Close"; See(menu, true); }
        }

        // ---- the bag
        void Fill()
        {
            var g = W.P.Gear; bagTitle.text = "Bag   " + g.Bag.Count + " / " + W.R.BagSize + (g.Full ? "   Bag full" : ""); wornList.Clear(); bagList.Clear(); Say(wornList, "head", "Wearing"); Say(bagList, "head", "Carrying, newest first");
            foreach (var s in W.R.Slots) { Item i; g.Worn.TryGetValue(s, out i); if (i == null) Say(wornList, "row-item empty", s + ": nothing"); else Row(wornList, i); } foreach (var i in g.Bag) Row(bagList, i); if (g.Bag.Count == 0) Say(bagList, "row-item empty", "Nothing yet"); Detail(); FillSkills();
        }
        void Row(VisualElement to, Item i) { var b = Press(to, "row-item", (i.New ? "New   " : "") + i.Name, () => { chosen = i; Fill(); }); b.style.color = Colour(i.Rarity); b.EnableInClassList("chosen", i == chosen); }
        void Detail()
        {
            detail.Clear(); if (chosen == null) { Say(detail, "text", "Choose an item to see what it does."); return; } var g = W.P.Gear; Item now; g.Worn.TryGetValue(chosen.Slot, out now); bool worn = now == chosen;
            Describe(chosen); if (!worn) { Press(detail, "button big", "Wear it", () => { g.Wear(chosen); Fill(); }); Press(detail, "button big", "Throw it on the ground", () => { W.Throw(chosen); chosen = null; Fill(); }); Compare(chosen); if (now != null) { Say(detail, "head", "Wearing now"); Describe(now); } } else Press(detail, "button big", "Take it off", () => { if (!g.TakeOff(chosen.Slot)) Tell("Bag full"); Fill(); });
        }
        void Describe(Item i) { Say(detail, "item-name", i.Name).style.color = Colour(i.Rarity); Say(detail, "text dim", i.Base.Name + ", " + i.Slot + ", item level " + i.Level); foreach (var m in i.Base.Implicit) Say(detail, "text dim", m.Text(W.R)); foreach (var a in i.Affixes) Say(detail, "text", a.Affix.Mod.With(a.Value, "").Text(W.R) + "   (tier " + a.Affix.Tier + ")"); if (i.Unique != null) foreach (var m in i.Unique.Mods) Say(detail, "text", m.Text(W.R)); if (!string.IsNullOrEmpty(i.Lore)) Say(detail, "text lore", i.Lore); }
        /// What would change, worked out with the same sums the fight uses.
        void Compare(Item i)
        {
            var p = W.P; var with = new StatSheet(W.R); foreach (var s in W.R.Slots) { Item o; if (s == i.Slot) with.Mods.AddRange(i.Mods()); else if (p.Gear.Worn.TryGetValue(s, out o)) with.Mods.AddRange(o.Mods()); } with.Mods.AddRange(p.Passives.Mods()); Say(detail, "head", "If you wear it"); int n = 0;
            foreach (var id in new[] { "loose", "fire_bolt", "frost_ring" }) { var a = Combat.Work(W.R, W.R.Skills[id], p.Sheet, p.Supports[id]); var b = Combat.Work(W.R, W.R.Skills[id], with, p.Supports[id]); n += Change(W.R.Skills[id].Name + " damage a second", a.Average * a.Projectiles * a.UsesPerSecond, b.Average * b.Projectiles * b.UsesPerSecond); }
            foreach (var s in new[] { "life", "mana", "armour", "fireResistance", "coldResistance", "moveSpeed" }) n += Change(W.R.Stats[s].Name, p.Sheet.Get(s), with.Get(s)); if (n == 0) Say(detail, "text dim", "Nothing changes");
        }
        int Change(string name, float a, float b) { if (Mathf.Abs(a - b) < .05f) return 0; Say(detail, "text " + (b > a ? "up" : "down"), (b > a ? "+" : "-") + Mathf.Abs(b - a).ToString("0.#") + "  " + name); return 1; }
        void FillSkills()
        {
            skillList.Clear(); Say(skillList, "head", "Supports: each skill holds two");
            foreach (var id in new[] { "loose", "fire_bolt", "frost_ring" })
            {
                var row = Box(skillList, "support-row"); var n = W.P.Numbers(id); Say(row, "support-name", W.R.Skills[id].Name + "   " + (n.Total * n.Projectiles).ToString("0") + " damage, " + n.UsesPerSecond.ToString("0.0") + " a second" + (n.Mana > 0 ? ", " + n.Mana.ToString("0") + " mana" : "")); string sid = id;
                foreach (var s in W.R.Supports.Values) { if (!s.Fits(W.R.Skills[id])) continue; var sup = s; var b = Press(row, "support", s.Name, () => { if (!W.P.Toggle(sid, sup.Id)) Tell("It already holds two"); Fill(); }); b.EnableInClassList("chosen", W.P.Supports[id].Contains(s)); var lines = new List<string>(); foreach (var m in s.Mods) lines.Add(m.Text(W.R)); b.tooltip = string.Join("\n", lines.ToArray()); b.RegisterCallback<PointerEnterEvent>(e => { detail.Clear(); Say(detail, "item-name", sup.Name); foreach (var t in lines) Say(detail, "text", t); }); }
            }
        }
    }
}
