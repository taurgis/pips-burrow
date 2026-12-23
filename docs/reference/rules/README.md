# The rules, tested

Plain JavaScript without a screen. C1 starts from this. The words are in [design.md](../../design.md) section 3.

| File | What is in it |
| --- | --- |
| `rules.mjs` | Reading a level, every push that is possible, what it does, what is right, when it is solved |
| `search.mjs` | The shortest way, searched from both ends, with a limit |
| `graph.mjs` | All positions of a small hill, and the simulated player. For measuring, not for the game |
| `levels.mjs` | Levels 1 to 10, and 16 examples of ideas and goals, each with a shortest plan |
| `check.mjs` | Checks the rules one by one, all 26 levels, and all drafts of [`level-variety/`](../level-variety/README.md) |

```
node docs/reference/rules/check.mjs
```

It takes a few seconds and says `all good`. The rules also gave the same answer as the sketch that the owner played, in 62,964 positions.

The form of a level and of a push is the one of `src/contracts.js`. `search.mjs` runs in one go; the game has to cut it into pieces (architecture.md, "Thinking").
