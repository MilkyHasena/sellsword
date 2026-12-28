# Game

Puts everything together. No art, sounds or rules are made here.

| Where | What |
|---|---|
| `../index.html` | The page and its styles |
| `main.js` | Loads what the workshops export, connects it, runs the frame |
| `load.js`, `sizes.js` | Loading with progress. `sizes.js` is written by `make.py` |
| `camera.js`, `input.js`, `ui.js`, `post.js` | Camera, keys and mouse and touch, health and mana, end screens, bag, clothes, final picture |
| `menu.js` | The menu behind Esc: pause, levels, settings, the character viewer |
| `keys.js` | Which key does what. Anything that listens to the keyboard asks `keys.code(e)`, so changed keys work everywhere |
| `lib/` | three.js |

If something looks or feels wrong, fix it in the workshop that owns it, not here.
