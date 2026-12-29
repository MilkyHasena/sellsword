using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace Sellsword.Game
{
    /// The only file that reads the keyboard and mouse. Works whichever input setting the project has.
    public static class Controls
    {
#if ENABLE_INPUT_SYSTEM
        static bool Held(Key k) { return Keyboard.current != null && Keyboard.current[k].isPressed; }
        static bool Down(Key k) { return Keyboard.current != null && Keyboard.current[k].wasPressedThisFrame; }
        public static Vector2 Move { get { return new Vector2((Held(Key.D) || Held(Key.RightArrow) ? 1 : 0) - (Held(Key.A) || Held(Key.LeftArrow) ? 1 : 0), (Held(Key.W) || Held(Key.UpArrow) ? 1 : 0) - (Held(Key.S) || Held(Key.DownArrow) ? 1 : 0)); } }
        public static Vector2 Pointer { get { return Mouse.current != null ? Mouse.current.position.ReadValue() : Vector2.zero; } }
        public static float Wheel { get { return Mouse.current != null ? Mathf.Clamp(Mouse.current.scroll.ReadValue().y, -1, 1) : 0; } }
        public static bool Attack { get { return Mouse.current != null && Mouse.current.leftButton.isPressed; } }
        public static bool AttackDown { get { return Mouse.current != null && Mouse.current.leftButton.wasPressedThisFrame; } }
        public static bool Skill1 { get { return Held(Key.Q) || (Mouse.current != null && Mouse.current.rightButton.isPressed); } }
        public static bool Skill2 { get { return Held(Key.E); } }
        public static bool Sprint { get { return Held(Key.LeftShift) || Held(Key.RightShift); } }
        public static bool Dodge { get { return Down(Key.Space); } }
        public static bool Drink { get { return Down(Key.Digit1); } }
        public static bool Take { get { return Down(Key.F); } }
        public static bool Bag { get { return Down(Key.I); } }
        public static bool Pause { get { return Down(Key.Escape); } }
#else
        static bool Held(KeyCode k) { return Input.GetKey(k); }
        public static Vector2 Move { get { return new Vector2((Held(KeyCode.D) || Held(KeyCode.RightArrow) ? 1 : 0) - (Held(KeyCode.A) || Held(KeyCode.LeftArrow) ? 1 : 0), (Held(KeyCode.W) || Held(KeyCode.UpArrow) ? 1 : 0) - (Held(KeyCode.S) || Held(KeyCode.DownArrow) ? 1 : 0)); } }
        public static Vector2 Pointer { get { return Input.mousePosition; } }
        public static float Wheel { get { return Mathf.Clamp(Input.mouseScrollDelta.y, -1, 1); } }
        public static bool Attack { get { return Input.GetMouseButton(0); } }
        public static bool AttackDown { get { return Input.GetMouseButtonDown(0); } }
        public static bool Skill1 { get { return Held(KeyCode.Q) || Input.GetMouseButton(1); } }
        public static bool Skill2 { get { return Held(KeyCode.E); } }
        public static bool Sprint { get { return Held(KeyCode.LeftShift) || Held(KeyCode.RightShift); } }
        public static bool Dodge { get { return Input.GetKeyDown(KeyCode.Space); } }
        public static bool Drink { get { return Input.GetKeyDown(KeyCode.Alpha1); } }
        public static bool Take { get { return Input.GetKeyDown(KeyCode.F); } }
        public static bool Bag { get { return Input.GetKeyDown(KeyCode.I); } }
        public static bool Pause { get { return Input.GetKeyDown(KeyCode.Escape); } }
#endif
    }
}
