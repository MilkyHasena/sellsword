# Contract

The rules that make the workshops fit together. Changing anything here is a decision for the whole project: do it in its own commit, with nothing else in it.

| File | Sets |
|---|---|
| `skeleton.json` | The body bones everyone relies on |
| `sockets.json` | Where weapons and effects attach |
| `events.md` | What is announced, by whom, with what |
| `names.md` | Names and units |
| `budgets.json` | Size limits |
| `bus.js`, `math.js` | The few lines of code every workshop shares |

`python make.py check` tests all of this.

## Who may use whom

| Workshop | May import from |
|---|---|
| `character/` | contract (its viewer also reads `mechanics/numbers.js`) |
| `weapons/`, `clothes/` | contract |
| `environment/` | contract |
| `enemies/` | contract, environment |
| `fx/` | contract, environment |
| `mechanics/` | contract, environment, weapons, and `gaits.js` and `clips.js` from `character/export/` |
| `game/` | everything |

`fx/` is never imported by the others. They announce events and `fx/` reacts.
