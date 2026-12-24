# Pip's Burrow

One in at this side, one out at the other. Who pops out next?

A 3D puzzle game for children of about 7. A hill is full of tunnels, and the animals are all mixed up. Push whoever stands outside into a tunnel: everybody moves up one place, and at the other end somebody pops out. When every family has a tunnel of its own and Pip is outside again, the level is solved. Every push can be undone by a push, so nobody ever gets stuck. No luck, no ads, no tracking, no accounts.

![The start screen, a finger resting on an arrow while somebody looks out at the other end, a solved level at the party, Pip's hill with the guests, and the map](docs/pictures/screens.jpg)

**Status:** built and checked, not yet released. [All 200 levels can be played](https://taurgis.github.io/pips-burrow/), in seven places from the flower meadow to the party on the hill, with Pip's hill for the guests and hills of a child's own. The first ten are ready for a test with a child ([docs/playtest.md](docs/playtest.md)). No child has played them yet, and it has not been tried on a real iPad. It speaks sixteen languages, none of the fourteen besides Dutch and English read by a native speaker. What it keeps on your device is on the [privacy page](https://taurgis.github.io/pips-burrow/privacy.html), where the person responsible is still to be named. Still to come: that name and the move to `main`.

| Document | What it answers |
| --- | --- |
| [docs/plan.md](docs/plan.md) | The work packages, their order, who owns which file and what "done" means |
| [docs/design.md](docs/design.md) | What the game is: rules, ideas, goals, places, animals, Pip, screens |
| [docs/onboarding.md](docs/onboarding.md) | How the first levels teach pushing, homes and sides, and when Pip helps |
| [docs/architecture.md](docs/architecture.md) | How the code is split, the budgets, and the contracts between the parts |
| [docs/level-plan.md](docs/level-plan.md) | 200 levels: what each part brings and when a level is good enough |
| [docs/lessons.md](docs/lessons.md) | What the earlier Pip games taught us, as requirements |
| [docs/research/](docs/research/) | Sources, measurements and what is still unproven |
| [docs/reference/](docs/reference/) | Tested rules, level drafts and tunes |

```bash
npm install && npm run dev              # the game, on this machine
npm run verify                          # lint, types, tests, build and the level check
npm run e2e                             # the game in a real browser
npm run images                          # redraw the icons, launch pictures, name and screenshots
node docs/reference/rules/check.mjs     # the rules, the first ten levels and 392 drafts
```

## Credits

The 3D models, places, icons and sound effects are made by the game's own code and tools. The tunes of the music themes come from tracks generated with Google Flow Music (AI). They were arranged for this game with software and by AI. We claim no rights in the tunes themselves. The game plays them with its own code; there are no recordings. Parts of the code come from [Pip's Penguins](https://github.com/taurgis/pips-penguins), [Pip's Starfish](https://github.com/taurgis/pips-starfish), [Pip's Fireflies](https://github.com/taurgis/pips-fireflies), [Pip's Wind-Ups](https://github.com/taurgis/pips-wind-ups) and [Pip's Pocket Forts](https://github.com/taurgis/pips-pocket-forts), by the same author.

## Licence

The code is released under the [MIT License](LICENSE). The name "Pip's Burrow" is not covered by that licence; please give a fork its own name.
