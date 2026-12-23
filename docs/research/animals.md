# How the animals move

Looked up on 2026-12-23. The owner asked for animals that move like the real ones, with nobody passing through anybody. The sketch in [`reference/prototype/`](../reference/prototype/README.md) shows a first try of most of them, in `gaits.js` and `animals.js`. **Whoever makes an animal checks its row here first, looks further where it says so, and adds what was found.**

| Animal | What was found | Source | In the game |
| --- | --- | --- | --- |
| Rabbit | Bounds: front feet one after the other, hind feet together and landing past them. A binky is a jump with a twist and a kick, out of joy | [tracks](https://toknowtheland.com/blog/acloserlookatrabbittracks), [binky](https://www.chewy.com/education/small-pet/rabbit/is-this-normal-why-do-rabbits-binky) | Bounds, ears back; a twist when it comes out |
| Mole | Diagonal legs together. Turns round in its tunnel with a somersault, and runs backwards as well | [gait](https://pmc.ncbi.nlm.nih.gov/articles/PMC6832175), [habits](https://betterplaneteducation.org.uk/factsheets/mole-mole-habits) | Rows with its hands; a somersault before it sits |
| Hedgehog | Walks one foot after the other. Curls up: spines over the face, nose down, a ring of muscle closes | [walk](https://sicb.org/?p=28291), [curl](https://www.wildlifeonline.me.uk/animals/article/european-hedgehog-size-appearance) | Walks, curls, falls as a ball, rolls, uncurls |
| Toad | Goes by short hops, front feet land first (summary only) | [hopping](https://ui.adsabs.harvard.edu/abs/2015FuEco..29.1308R) | Walks low, hops down; the throat moves at rest |
| Badger | Broad, flat feet, close to the ground | [tracks](https://pioneerbushcraft.org/?p=2026) | Rolls from side to side, and never comes out. The rolling is our own choice, without a source: look further |
| Red squirrel | A row of leaps, the tail as a counterweight | [movement](https://www.wildlifeonline.me.uk/animals/article/squirrel-behaviour-locomotion) | Leaps with the tail behind; freezes and looks |
| Wood mouse | Bounces, with small quick jumps | [species](https://www.wildlifeonline.me.uk/animals/species/wood-mouse) | Small quick bounds; washes its whiskers |
| Otter | Runs a few steps with a high back and then slides on its belly, on ice, snow and mud | [run and slide](https://a-z-animals.com/articles/why-river-otters-run-and-slide-across-ice-and-mud-all-year-long/) | Lopes with its tail low, slides down the hill on its belly |
| Shelduck | Nests in old rabbit burrows. White, green head, chestnut band, red bill | [species](https://en.wikipedia.org/wiki/Common_shelduck) | Waddles, the head going along with each step, and flutters down. Look further for the walk |
| Bat | On the ground it goes on its wrists and hind feet, wings folded; few kinds are good at it | [crawling](https://scienceinsights.org/do-bats-crawl-on-the-ground/) | Crawls on its wrists, hangs head down from the ceiling of its place, lets itself fall and flutters down |
| Pip, a fox | Trots with its hind feet beside its front feet | [side trot](https://toknowtheland.com/blog/a-side-trot-on-my-driveway) | The figure of the other Pip games walks on two legs, and ducks at the mouth of a tunnel. The trot is not used (more below) |

**Checked when the first three were drawn (package F1):**

- **Mole:** [the gait study](https://pmc.ncbi.nlm.nih.gov/articles/PMC6832175) measured a diagonal, symmetrical walk with each foot down about 0.56 of the time, the hand set down well ahead, only its thumb side on the ground, and little bending from side to side. The game keeps all of that.
- **Hedgehog:** [the abstract](https://sicb.org/?p=28291) says it walks mostly like a pendulum, the body carried over stiff legs, and can change to running. The game shows the walk. That it sets one foot down after the other is what most walkers on four legs do; nothing was found that measured it for hedgehogs.
- **Rabbit:** as in the row above. In real rabbits a thump with the hind feet is usually a warning, so the two thumps that it first cheered with were replaced (below).
- **Cheering, made bigger afterwards** so that a child sees it at once on a phone. The rabbit does a binky: [a jump in which the body twists and the feet kick out](https://bunnylady.com/bunny-binkies/). The ears lying flat at the top is the game's choice, to stay under the tunnel roof; in calm motion it sits up on its haunches. The hedgehog rears up on its hind legs and bounces, shaking its coat: nothing was found on a hedgehog showing joy, so this is our own choice.

**Checked when Pip was given his legs (package PW).** Walking on two legs is the game's choice; what he does with them is taken from how walking and foxes go:

- **Walking:** [a walk cycle](https://soma.sbcc.edu/users/ajarabo/Animation/walking.htm) goes contact, give, pass, high point; the arm swings against the leg of its side, and the head is lowest where a foot lands. The game keeps that, with a sway over the standing foot.
- **Leaping:** a fox that pounces [rears on its hind legs, bends its knees and jumps](https://www.wildlifeonline.me.uk/animals/article/red-fox-diet-hunting-strategies-behaviour), and most often lands on its front paws. Pip gathers, pushes off with his body thrown forward, and brings his feet ahead to land on those: he is on two legs.
- **Resting:** [foxes rest curled up](https://www.wildlifeonline.me.uk/animals/article/red-fox-dens-earths-resting-sites), to one side or the other. In bed he sits down small, head to one side, his tail round his feet. That the tail goes round the feet has no source.

A real fox eats most of these. Here Pip is their friend, as in every Pip game, and nobody is ever afraid of him.

## Kept apart

What worked in the sketch. The numbers in the game are in [architecture.md](../architecture.md) section 2.

- Everybody stays inside a radius that is smaller than half a place.
- In a tunnel the one at the far end goes first, the next one 0.11 s later. The row is never squeezed.
- A leap is thrown like a ball: first to the front, then down. Nobody goes through a ledge. A springy mushroom carries them up.
- With two outside, the one that runs takes a bow round the other.
- Measured on the drawn shapes, every 0.04 s, on the first pushes and shortest ways of 22 levels: smallest gap 0.010, usually above 0.08, at most 0.020 into a floor (a foot that rolls). A fault in the bend first showed as 0.029, and the way was repaired, not the limit.
- **Not measured there:** mushrooms, flowers, the solid front of the bend, and pushes that are not on the shortest way. The game has to.

## Cost

At 1024x768 and two pixels a point the sketch took 183 calls and 178,000 triangles in level 1, 408 and 428,000 in level 10, and 529 and 556,000 with five tunnels. The budget is 80 and 200,000. So an animal is one skinned mesh with one material, and the hill is a few.
