# 200 drafts, and how they were compared

**Drafts, not levels.** A program chose them. They show that each place can be filled within the rules for its role, and give a level package a starting point. What to do with them: [level-plan.md](../../level-plan.md) section 5. What they showed: [research/level-variety.md](../../research/level-variety.md).

| File | What is in it |
| --- | --- |
| `data/levels200.json` | 196 drafts by the plan of this repository. Missing: 3, 51, 151, 161 |
| `data/families200.json` | 196 drafts by the plan as it was first approved, for comparison. Missing: 3, 51, 54, 151 |
| `data/alike.txt` | How alike the levels are, in both |
| `data/ideas.txt` | What each idea does to a small hill: positions, lost ones, most pushes, and per number of pushes `share of random play that wins / looking one ahead / two ahead` |
| `tools/places.mjs` | What each of the 200 places asks for |
| `tools/gen.mjs` | Makes drafts: `node gen.mjs 0 4 wide`, and the same with 1, 2, 3 |
| `tools/alike.mjs` | Chooses and compares: `node alike.mjs wide` |
| `tools/own.mjs` | Shakes hills that a child could make, and measures how far they are from solved: `node own.mjs 1000` |
| `tools/try.mjs` | Measures ideas: `node try.mjs bed` |

A draft is a level as in `src/contracts.js`, with `ideas`, `pushes`, `sees1` and `sees2` (wins looking one and two ahead, in percent) and `moment`. That last one uses short names: `wait` is `park` in the level plan, `open` is `reopen`, `turn` is `side`.

`gen.mjs` and `alike.mjs` write in the folder where you run them, so do that outside the repository. They were written to answer a question once. T1 makes the real tools, and takes from here what is useful.
