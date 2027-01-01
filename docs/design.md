# Game design

Players are about 7. They play on a phone or tablet, often without reading much. A level takes one to three minutes.

## 1. Decisions

| Topic | Decision |
| --- | --- |
| Type of game | Sorting, as in the well-known games with coloured liquids, turned round: you push somebody in at one side, and somebody else comes out at the other. **Every push can be taken back by pushing, so nobody ever gets stuck** |
| Theme and look | Animals in a hill that is cut open, in 3D, in the soft-toy style of Pip's Pocket Forts |
| Size | 200 levels in seven places, with ten ideas and four other goals that come one at a time. The first 10 come first, and a child tests them while building goes on |
| When it goes wrong | It cannot go wrong, only take longer. Step back, without limit. No lives, no clock, no stars, no limit on pushes, no count of them |
| Nobody passes through anybody | A demand of the owner. Nor does anybody sink into a floor. It is measured for every level (section 7) |
| Animals | Every animal moves like the real one, with legs of its own, and with a calm version. A demand of the owner |
| Reward | Something lasting only for a real achievement: a guest for Pip's hill after ten levels, and a treasure for a clever moment |
| Music | Eight tunes, approved by the owner on 2026-12-23, played by the game's own instruments |
| Languages | The 16 of the other Pip games: nl, fr, de, en, es, pt, it, pl, tr, id, ru, ar, hi, zh-Hans, ja, ko |
| Money and data | No ads, tracking, accounts or purchases. Crash reports are off until an adult turns them on |

The owner approved the game plan on 2026-12-23: the rule, the first ten levels, ten ideas, a fourth and a fifth tunnel, 200 levels, the places, the tunes and the rewards. The same evening the owner asked to make sure that there are enough ways to vary, so that it stays fun for so many levels. What that test showed and what came of it is in [research/level-variety.md](research/level-variety.md): **four other goals, a second shaft, more shapes of hills and three more families.** Details below that the plan did not spell out are ours and can still change.

## 2. The game in one picture

![A hill with four tunnels, arrows at both ends, two mushrooms, and Pip outside](pictures/hill.jpg)

1. One animal stands outside on the grass. In the beginning that is Pip.
2. The child taps the left or the right half of a tunnel. Whoever is outside goes in there.
3. Everybody in that tunnel moves up one place. At the other end one pops out.
4. That one stands on the grass now, and is next.
5. One family in each tunnel and Pip outside: solved.

A finger that stays on an arrow shows what would happen: everybody leans, the one who would come out looks round the corner, and a badge at each mouth shows who goes in and who comes out. Letting go pushes. Sliding away does nothing.

## 3. Rules

These are exact. [`reference/rules/`](reference/rules/README.md) implements them, and `node docs/reference/rules/check.mjs` runs them.

**The hill.** Tunnels lie above each other. Each has a number of places, and on every place there is somebody. One stands outside, or two (section 4).

**A push.** Somebody outside goes in at one end of a way. Everybody in it moves up one place, and the last one comes out at the other end. A push is not possible when nobody may go in at that end, or when the badger would have to come out. A push that is not possible changes nothing.

**A home** is a tunnel, unless the level says otherwise. It is right when only one family lives in it.

**Lamps.** A tunnel that is right shows it at once: its lamps go on, its wall turns warm, bunting hangs under its roof (Battery saver has no bunting) and a few leaves burst from it. It does so only as long as its animals can stay there: there is a finished hill in which this tunnel holds just these animals. A tunnel with one family in it stays dark when that family belongs somewhere else, because their sign hangs at another tunnel, because they do not fit here for good, or because a photo asks for them elsewhere. In a photo level the free tunnels light only when the whole hill is solved.

**Solved** when all homes are right and Pip is outside. Two tunnels may be for the same family.

**Pip's sign** stands on the grass, with his face: here he has to be. It lights up as soon as he is outside, as the lamps of the tunnels do, so everything lit means done. With two outside it has the faces of Pip and the squirrel. A level with Pip's bed has none: the bed shows itself where he belongs.

Nothing else counts: no points, no number of pushes.

### Why these rules
Measured by a program ([research/fun-and-difficulty.md](research/fun-and-difficulty.md), [research/level-variety.md](research/level-variety.md)):
- **There is no dead end.** That can be shown without a program: a push from the other side takes a push back, and in a tunnel with one way in, pushing on goes round to where it was. In a queue the other side does not take a push back, but there too pushing on in the same way goes round. So from a level that can be solved, every position can be solved. (A badger in a queue falls outside this argument; none of 600 random small hills with both lost a position, and the level check looks.)
- **One exception, and it is forbidden:** a badger at the exit of a one-way tunnel closes it for good. 98% of the positions of such a hill were lost. The level check refuses the pair, and any level with a lost position.
- Pushing at random almost never wins (under 10% from level 4 on), and looking one push ahead wins the easy levels.
- **More tunnels alone do not make a hill harder.** They give more to look at. Ideas make a child think.

## 4. Later ideas

![Twelve hills, one for each new thing of the approved plan](pictures/ideas.jpg)

Without ideas 200 levels are two thirds twins. So nearly every part brings something, one at a time, first alone and easy. In the picture, above: name sign, short and long, shaft, four tunnels. In the middle: one way, mouse, badger, squirrel. Below: little one, five tunnels, bend, two rooms.

### What changes the hill

| Idea | First level | Level data | Exact rule | How it looks |
| --- | --- | --- | --- | --- |
| Name sign | 11 | `signs` | The home is only right for the family of its sign. A tunnel may be without | A small wooden sign under the tunnel with the face of that family. Never a word |
| Short and long | 21 | the shape of `rows` | Nothing new: the tunnels and the families are not equally large | A hill like stairs, a diamond, or tunnels that jut out |
| Shaft | 31, two from 101 | `shafts` | A way straight down through all tunnels with a place in that column. In at the top, out at the foot, or the other way round. Homes stay the tunnels | A ladder at the back, a hole at the top of the hill, a small gate at the foot. With two, one has round signs and the other pointed ones |
| One way | 51 | `ends` | Nobody can go in at the closed end. Coming out there is fine | A round red sign with a white bar, and no arrow. While a finger holds the way from the other end, an arrow that points out takes its place |
| Mouse | 61 | `*` | Fits in every home | Small, pink ears, waves at everybody |
| Badger | 81 | `#` | Moves along, but does not fit through the hole: a push that would bring him out cannot be done. Fits in every home, and never leaves the hill | Broad and heavy, fills his place. Shakes his head when somebody tries |
| Squirrel, two outside | 91 | `s`, `out: 'ps'` | Two stand outside. The child chooses who goes in; who comes out takes that one's place. Solved when Pip and the squirrel are both outside | Each has a round trodden patch of their own; a ring under the one who is chosen |
| Little one | 111 | `nests`, a capital | In every tunnel the middle place is a nest, and there the little one of that family has to be, between its parents | A straw nest. The little one is half as big |
| Bend | 131 | `bends` | Two tunnels are joined at one side: one long way with both mouths at the other side. The homes stay the two tunnels | A round of earth at that side, so that nobody is seen in the turn |
| Two rooms | 151 | `rooms` | The homes are the left and the right half, over two tunnels together | A post in the middle, two colours of wall with a pattern each |

A fourth tunnel comes at 41 and a fifth at 121.

### What has to come true: other goals

The goal "every family together" would be the only one for 173 of 200 levels. So four others come in between. **A level has at most one of them,** and the goal hangs on a board above the hill as a picture, from the first moment.

| Goal | First level | Level data | Exact rule | How it looks |
| --- | --- | --- | --- | --- |
| Sleepover | 46 | `mixed` | Everybody in a tunnel is different: no two of the same family in one tunnel. Pip outside | Light pillows with a dot in each corner. The board shows a row of different faces. The lamps go on when all in a tunnel differ |
| Photo | 71 | `photos` | One tunnel, or two, has to look exactly like the photo: the same animals in the same order. The other tunnels are free. Pip outside | A photo in a frame hangs under that tunnel, with the faces in order. Who is at the right place gets a light |
| Pip goes to sleep | 141 | `bed` | Pip ends inside, in his own bed. The others in that tunnel are one family, all other homes are right as always, and somebody else stays outside | A small bed with a paw on the blanket. Beside it he yawns; in it he lies down with his eyes closed, and the blanket comes up over him. Whoever is outside then keeps watch. The board above the hill shows him asleep in it |
| The queue | 161 | `queue` | Two stand outside in line. The front one goes in, whoever comes out joins the end. All families together, Pip and the squirrel outside | A low rope with paw prints in front of the two, toes to the front, a yellow knob at that end (left out on a screen that ends at their feet). The front one stands ready |

The little one and the two rooms change what a home is, so they never go with one of these four either.

### More families

A family is only a costume: to the rules all are alike. So a late animal never holds up a level; another family stands in for it.

| Family | From level | Lives |
| --- | --- | --- |
| Rabbit, mole | 1, 2 | In the hill |
| Hedgehog | 4 | Under the leaves |
| Toad | 41 | In the vegetable garden |
| Otter | 86 | At the stream |
| Shelduck | 106 | It really [nests in old rabbit burrows](https://en.wikipedia.org/wiki/Common_shelduck) |
| Bat | 146 | It hangs head down from the ceiling of its place |

At most four families in one level.

**Two ideas in one level at most,** the goal counted. Which go together: [level-plan.md](level-plan.md) section 3. Every idea in a level has to count: without it the level would go another way.

The rules know everything from the first version. The board, the sounds, the words and the help get them one package at a time ([architecture.md](architecture.md) section 3).

## 5. Playing, help and mistakes

**Fingers.**
- **Hold:** a finger on one half of a tunnel makes everybody in it lean, in the same frame, and the one who would come out looks round the corner. At the way in a round yellow badge shows the face of who goes in, at the other mouth an orange one the face of who comes out. Each has a point, in at the one and out at the other, so that colour is never the only difference; they stand where the arrows were. A push that cannot be done shows nobody coming out. A quick tap shows both for 0.9 s while everybody sets off. The arrow keys, the named buttons with the focus and Pip's resting hand show the same. The lamps of a home that would become right glow softly.
- **Let go** over a way in: the push. A quick tap is the same thing, done quickly.
- **Rest, then slide** to another half and that one leans. Slide away from the hill, and nothing happens when you let go. "Let go, and nothing happens."
- **Dragging the one outside** takes their face along under the finger, and they are the one who goes in; the tunnel under it answers. Letting go outside a tunnel does nothing. A tap stays the first way, and no text asks for dragging.
- **A swipe is a push of where it began.** The game says "push" and draws arrows, so a child swipes them. A finger that moves off within 0.35 s of coming down means what it came down on, also when it ends on another tunnel or past the middle. A finger that rolls 20 px or less always does.
- A tunnel's part of the screen runs from the underside of the floor it stands on up to the floor of the tunnel above: a finger that comes down low on an arrow still has that tunnel.
- The left half of a tunnel is the left way in, the right half the right one. On a 320 x 568 screen every half is at least 50 px high, and wider than that. With the browser's bars on the smallest phones (320 x 454, or 568 x 232 on its side) five tunnels cannot be that high: down to 38 and 30 px. The buttons are lower on a short upright screen for that. The arrow of a shaft is small beside them, so its target is 44 px high and reaches into the sky or the grass, never into a tunnel. It is as wide, unless somebody stands right beside it or a second shaft does. The child never has to aim. Where one end is closed, the whole tunnel counts for the open one.
- With two outside a tap on one of them chooses who goes in. With one outside a tap on Pip is the help button, and a tap on somebody else makes them wave.
- **Every touch is answered, and no push is cut short.** A finger that comes while something still moves gets a ring under it. What moves goes by quicker and is there within half a second, and then what the finger asked for starts. Step back, Again and the buttons over the hill wait in the same way. In a level that shows something new the first push keeps its own pace. While it hurries only what the push brought is heard. With calm motion nothing hurries: everybody is where they belong in that same frame, and the tap counts.
- A touch on nothing of the game leaves a ring and a very soft tick, unless something on the hill answers it. A push is heard as a soft shove the moment the finger lets go.
- One finger plays: a second one changes nothing. A palm or a finger that rests on the grass gives way to one that comes down on a tunnel or on somebody outside. When the system takes the finger away, nothing is pushed.
- Two fingers on two buttons do not zoom the page: the buttons would be out of the picture and the board would not give them back. The child's screens and dialogs take no pinch; the grown-ups corner and the privacy page do. A page that is zoomed all the same can be pinched back anywhere.
- A dialog that goes on below its foot shows an arrow there: a phone draws no scroll bar. In the settings the title, Back and the close button stay at the top while a page scrolls. In the grown-ups corner a tab also brings what it opens into view.
- A second tap that comes right after the first, at the same place, does nothing when another button has come there meanwhile. A child that taps Home three times stays on the start screen and is not in the list of languages.
- A finger that slides while it taps a button still means it, up to 30 px and as long as it is still on the button. A browser alone gives such a tap up after about 15 px.
- The card after a level comes by itself, maybe under a finger that is still tapping. Its buttons count after 0.6 seconds and half a second without taps, or after two seconds. A button that comes with a level waits 0.6 seconds too, so that a second tap does not land on it. Home and a key count at once.

**Without a finger on the hill.** A keyboard walks the arrows with a ring; Enter or space pushes, Escape is a step back. For a switch, a screen reader and the Tab key there is also a real, named button over every place that can be tapped: the open ends of the ways, and whoever is outside. Nobody sees these buttons and a finger goes through them, so a child who plays with a finger notices nothing.

- A name says where, then who is there, then what it can do: "Tunnel 2, left: mole, mole, otter. Lamp on". It says only what the picture shows: a sign, a lamp, an end that is closed, who goes in next. Never what would solve the hill. The pictures of a goal are not in it.
- The button with the focus shows the ring, and everybody leans as under the arrows. A press goes the way a finger's tap goes. While something moves a press waits, one at most.
- After a press the game says in one hidden sentence who came out and where, and at the end that everybody is home.
- A screen reader may send a click and a touch for one double tap: together they push once.

| Something that cannot be done | What happens |
| --- | --- |
| The badger would have to come out | He is pushed against the edge, looks out and shakes his head. "I don't fit through there!" |
| A closed end | No finger and no key asks for it: that half of the tunnel counts for the open end, and the keyboard skips the stop |
| The second in the queue | The front one puts up a paw. "One at a time!" |

Never a buzzer, a cross or "wrong".

**Step back** takes back one push, without limit, also in the middle of a movement: whoever came out goes back in at that end. It goes quicker than a push. **Again** puts the level back to its start, and Step back undoes that too. Leaving a level through Home keeps the position. So does closing or reloading the page, which an iPad also does by itself with a page in the background: the game comes up with its start screen, and the level that was half played goes on where it was, Step back and all, from Play or the map. The save keeps the last one only, as Pip's Wind-Ups does. One that no longer fits the level starts fresh. The push that solves a level is not kept: the level is stored as solved once the picture is at rest, and a page that is dropped before that brings it back one push before its end. A hill of one's own is not kept half way: it is played again from its shake.

**Help comes in three steps,** one for each tap on the help button:
1. This tunnel is where something can be done: it lights up. With two outside also: with that one.
2. From this side: the arrow lights up.
3. Pip does it.

After any push of the child the steps start over. Is the child so far from home that no short way is found in time, then the help is a step back. When help comes by itself: [onboarding.md](onboarding.md) section 4.

**Being on the way can be seen.** Lamps in every tunnel that is right and can stay as it is, a sound that goes a step up the scale for each of them, and Pip who sees it. A child that opens a finished tunnel again does nothing wrong: sometimes that is the clever way. The lamps go out softly, without a sad sound.

## 6. Seven places

Pip travels from the flower meadow to the party on the hill.

| Place | `place` | Parts | Colour and light | Around the hill | Answers a tap | Tune |
| --- | --- | --- | --- | --- | --- | --- |
| Flower meadow | `meadow` | 1-2 | Bright green, blue sky | Butterflies and waving grass | A butterfly sits down on the hill; a flower opens | `meadow` |
| Vegetable garden | `patch` | 3-5 | Yellow-green, warm sun | Carrots, cabbages, a watering can | The can drips; a snail comes out of a cabbage | `patch` |
| Tree roots | `roots` | 6-8 | Dark green, light between the leaves | Thick roots, ferns, mushrooms | A fern unrolls; a woodlouse rolls up | `roots` |
| Stream | `stream` | 9-11 | Blue-green, glittering water | A brook, reeds, dragonflies | A fish jumps; a dragonfly lands on a reed | `stream` |
| Autumn wood | `autumn` | 12-14 | Orange and gold | Falling leaves behind the hill | A chestnut pops open; a heap of leaves rustles | `autumn` |
| Evening | `evening` | 15-17 | Purple, small lights from the holes | Moon, stars, fireflies | An owl turns its head; a firefly blinks back | `evening` |
| Party on the hill | `feast` | 18-20 | Evening sky with garlands | Small birds and friends from Pip's hill look on | A lantern swings; a bird waves | `feast` |

- **Leaves, light and scenery never come in front of a tunnel.** The animals read equally well everywhere.
- **Every place has depth painted in**, each with land of its own shape behind (fields, a wood of tall trunks, a lake and mountains, a village at night), paler the further, and light and shade on the hill and the grass. It is all colour, so it costs little. Far off, clouds sail by and the mills turn, slowly enough that no eye is drawn from the hill; in calm motion they rest (`docs/progress/GU.md`).
- **The hill is dressed anew for each level.** From a small set of its own, a place puts other flowers, stones, vegetables or mushrooms on and around the hill, and the light moves on a little from its first level to its last. The same level always looks the same.
- What answers a tap does it once, small and quiet, without a word, a counter or a reward. It is there to be found.
- What moves takes turns, one at a time, and rests in calm motion.
- **At the party friends look on:** two or three guests of Pip's hill, another choice each level, each living its own quiet day, below the grass on an upright screen and beside the hill on a wide one. Only where there is room to see them whole and they cover nothing; a phone on its side often has none. The small birds are always there.
- **Extra clear,** a switch of a grown-up (settings, accessibility), off unless it is put on; on by itself where the device asks for more contrast. What is behind and round the hill steps further back and loses most of its colour, the lines get thicker, and no leaves burst from the homes. Nothing else changes.

## 7. How the animals move

**The rule.** Every animal moves the way the real one does, with its own legs, head and tail, and a foot that stands stays where it stands. Never a stiff figure that slides. Look up how it moves, with a source, before making it, and write that in the report. What was found so far: [research/animals.md](research/animals.md).

![Three rows of pictures: a rabbit bounding, a mole that walks and turns head over heels, a hedgehog that curls up and rolls](pictures/animals.jpg)

| Animal | In the tunnel and on the grass | Coming out and down | By itself |
| --- | --- | --- | --- |
| Rabbit | Bounds, both hind feet together, ears back | A leap of joy with a twist | Sniffs, turns one ear |
| Mole | Diagonal legs together, rows with its big hands | Turns round with a somersault | Sniffs with its nose up |
| Hedgehog | One foot after the other, like a pendulum | Pulls its spines over its nose and rolls down as a ball | Sniffs at the ground |
| Toad | Walks low over the ground | A small hop down | Its throat goes in and out |
| Badger | Broad and slow, rolling from side to side | Never comes out | Yawns |
| Squirrel | Runs in leaps, tail behind as a counterweight | Leaps, tail streaming behind | Sits up with its paws together |
| Mouse | Small quick bounds | A small bound | Washes its whiskers |
| Otter | Lopes with a round back, tail low | [Slides down on its belly](https://a-z-animals.com/articles/why-river-otters-run-and-slide-across-ice-and-mud-all-year-long/) and stands up | Stands up to look round |
| Shelduck | Waddles, head going along with each step | Flutters down with open wings | Shakes its tail |
| Bat | [Walks on its wrists and hind feet](https://cob.silverchair.com/jeb/article/209/9/1725/16963/Terrestrial-locomotion-of-the-New-Zealand-short), wings folded; [turns over](https://cob.silverchair.com/jeb/article/212/7/945/19086/Bats-go-head-under-heels-the-biomechanics-of) to hang head down in its place | Lets itself fall, opens its wings and flutters down | Folds and unfolds a wing |
| Pip | Trots on four paws, tail hanging low behind; lower under a roof, ears close | Gathers, leaps and lands front paws first | Sits when he stops, in a tunnel too, his tail round his side, and talks and holds a front paw out before him; under a roof he tramples for joy, ears spread and tail sweeping; his moods as below (section 8) |

- **A jump is that animal's jump.** It crouches, shoves off with its hind feet, which trail behind, takes the ground with its front feet and gives. Badger, hedgehog and mole, who hardly jump, make a short heavy hop. The duck and the bat beat their wings.
- **Up and down goes by a mushroom that springs.** On either side of the hill there is one: whoever goes in bounces up to the ledge, whoever comes out lands on it. So nobody goes through a ledge or past somebody else.
- **In the tunnel the one at the far end goes first,** the next a moment later. A row is never squeezed.
- **Calm and slow enough to follow.** One push takes about four seconds, from going in until the next one stands outside; the way there and back over the grass is walked a good deal quicker than the row moves inside the hill. The owner found the movements of an earlier game too fast, so start on the slow side. A second touch hurries the rest of it, so a quick child hardly waits.
- In calm motion nobody turns head over heels, twists, rolls or flutters: they walk, and step down.
- **A family that is together celebrates in its own way,** for a moment, in its place: rabbits thump, moles wave their hands, hedgehogs bristle, toads puff up, otters hold hands, shelducks wag, bats sway.

### Nobody passes through anybody
- Every animal stays within 0.46 of its middle, wherever it goes, Pip within 0.43 (but where he is on his own in the open a mood has his whole body: he leaps for joy, bows and lies down, his tail far behind him). Places are wider than that.
- Leaps are thrown like a ball: first to the front, then down.
- With two outside, whoever comes or goes walks round the other one, in front of it. At the gate of a shaft it can also go behind, under the lowest floor.
- A hole that a shaft goes through has a lid, which slides open only while somebody climbs through it.
- **It is measured, not believed.** The smallest gap between two that can be seen stays above 0, and no foot goes more than 0.02 into a floor, in every level, also away from the shortest way, with a finger that does not wait, and in a step back ([architecture.md](architecture.md) section 2).

## 8. Pip and rewards

Pip is one of the animals in the hill and the guide at the same time, in his scarf. He is never sorted: he is the one who has to be outside again. While he is in a tunnel he goes on talking from there. He never blames the child. His lines have at most six words in Dutch and English where possible, and at most twelve when he explains something. Everything he says is also shown.

**He moves as a fox does** ([research/fox-motion.md](research/fox-motion.md)), with his feelings in his ears, tail, back and mouth and no waving arm:

| When | What he does |
| --- | --- |
| Waiting | Sits and breathes, looks round, blinks; now and then he sniffs, washes a paw, shakes or stretches |
| Waving | A paw held out before him with a bent wrist |
| Pointing | Looks first, then points, then looks at the child |
| Cheering | In the open two pounces, each with a play bow, his flank turned to the child and his face with it, so that it can be seen; under a roof he tramples |
| Something is not right | Ears down, head low, a paw before his nose; then his eyes open and he looks up at the child |
| Tired | A yawn, then down on his belly, chin on his paws, tail round |
| Shaking | Stands up, and it runs from his head to his tail |

A paw on the floor never slides: it steps, and two paws never do the same at the same moment. A finger on him is answered, and while the child holds somebody back or along he starts nothing by himself. In calm motion a mood is one pose; only his breath, his blinks and a face that answers a finger go on.

- **Ordinary level.** Everybody cheers in their own way, leaves burst from the homes, the last one made right first, and the camera leans in a little. After a second a low card comes, with one large Next and a small Again; the camera goes over to make room for it. A tap brings the card at once. With calm motion there are no leaves and no lean, and the card comes after a third of a second. No prize, no counter.
- **Pip's hill.** When all ten levels of a part are solved, a guest digs a burrow of its own in Pip's hill. Every guest is a real animal that lives in the ground or in a bank. A tap makes it do something of its own, and where it is small on the screen the picture comes closer while it does. With calm motion the picture stays and the guest is only heard.

| After part | Guest | After part | Guest |
| --- | --- | --- | --- |
| 1 | Bumblebee, in an old mouse hole | 11 | Prairie dog |
| 2 | Kingfisher | 12 | Gopher tortoise |
| 3 | Field cricket | 13 | Armadillo |
| 4 | Water vole | 14 | Wombat |
| 5 | Sand martin | 15 | Fennec fox |
| 6 | Hamster | 16 | Kiwi |
| 7 | Marmot | 17 | Aardvark |
| 8 | Puffin | 18 | Bee-eater |
| 9 | Platypus | 19 | Meerkats, two of them |
| 10 | Burrowing owl | 20 | A vixen with two cubs |

Each guest differs in more than its colours: it does something that this species really does. A marmot whistles standing up, a prairie dog jumps up and calls, a sand martin feeds its young, a puffin flies out and comes back with little fish across its bill. **The list started from general knowledge.** The guest packages look every species up first and correct it where it is wrong. The order may change until part 1 is live with its guest.

- **Treasures.** Eight clever moments bring something for the hill, the first time only, the rarest first. On the card stands what the child did.

| Treasure | For | Exactly (a thinking level has 2 or 3 dots) |
| --- | --- | --- |
| Swing | `shortest` | A level with 3 dots in the fewest pushes there are, without help |
| Kite | `own` | A thinking level solved without help, with another first push than in Pip's plan |
| Small bridge | `reopen` | A thinking level without help in which a home that was right was opened, and all was well in the end. Again and Step back do not count |
| Wind chime | `double` | One push that made two homes right at once, in a thinking level, without help |
| Telescope | `look` | A thinking level in which a finger looked at two ways in or more before the first push, solved without help |
| Bunting | `crowd` | A thinking level with 14 animals or more, without Pip making a push |
| Weathercock | `straight` | A thinking level without a step back and without help |
| Warm lantern | `onward` | A thinking level solved after at least three times the fewest pushes, without Pip making one |

At most one of all these after a level. A level that was solved before never counts as the first time. **Nothing shows what is still missing:** no empty places, no outlines, no counts. Praise says what the child did, never what the child is, and never that it was nearly right.

## 9. Screens

| Screen | Contents |
| --- | --- |
| Start | As in the other Pip games: globe, speaker and gear in the top row, Pip, the name, one large yellow Play with the level on its second line, and smaller buttons for the map and Pip's hill. With every level solved the second line says "My hills" and Play leads there. Two columns on a device on its side. Pip sits before a small hill in the light of the place of the next level, with up to three guests; the button for the hill comes with the first guest or treasure. Now and then an animal goes into the hill and comes out again, one at a time. In calm motion nobody passes. In a browser tab that can show the whole screen, a button for it stands before the speaker (pips-engine `ui/base/fullscreen.js`); the settings have the same as a switch. An iPad has neither, because a drag there would leave the full screen: its settings name the home screen instead. |
| Map | One winding path through seven places and twenty parts, the first at the bottom: a walk up through the places themselves, each a picture of the land of its levels that lies as a hill before the next, over the whole width. Pip sits beside the part where the child is. Only parts that can be played have a sign, and tapping it shows their levels, before the same place. A finished part has a light in its hole. Nothing on the map moves but the sign of a part just won |
| Game | Top: Home and the level, and after a long search a small "Another level". Bottom, from left to right: a small Again, Step back beside it, and the help button with Pip's face. A button that is not of use yet keeps its place. Left-handed turns this round; a phone or tablet on its side has them in a column, and Pip's words in the other column. On an upright screen Pip's words take the top row beside Home, over the level number (and over "Another level", for as long as he speaks), and the camera keeps that room free, so that they never lie on the hill (`tests/e2e/words.e2e.mjs`) |
| Solved | Low card at the edge. The hill stays in view |
| End of a part | Calm. The guest moves into Pip's hill, Pip waves, and two buttons of the same size and colour offer "Done for now" and "On we go" |
| End of the journey | The card of the last part to be finished: the whole hill, Pip cheers, and "Done for now" beside "Map", with "My hills" and "Pip's hill" under them. A level played again after that ends with the same two ways. Nothing says that there is more |
| Pip's hill | The guests and treasures that were earned, each guest in a burrow of its own. Tapping one makes it do something and says what it was for |
| My hills | Six hills of the child's own, below. A button on the map leads there once level 10 is solved. Nothing announces it until the journey is done |
| Settings, grown-ups corner | The same names, order and texts as in the other Pip games |
| How it is going | The first part of the grown-ups corner, behind the sum, as pips-engine draws it (its `docs/parents.md`). Tiles: the minutes of the last seven days, the levels solved with a block for each place, the clever moments once there is one, and one question to ask the child. The details are behind a tap. No score, no time per level, nothing that compares. Four weeks of days, on this device only; starting again empties them |

**Which level is open.** Nobody has to solve a level to go on.
- A part opens when eight of the ten levels of the part before it are solved.
- Within a part the first level comes first. After it, a level is open when at most two before it in that part are unsolved.
- Levels 1 to 4 open one at a time, so that nobody passes over pushing, homes or the third tunnel.
- A solved level stays open.
- **Next** goes to the first open unsolved level after the highest one that was solved, else to the first open unsolved one. The card also offers another open level, small. Pip offers it too after a long search.
- **No hard cut into a level.** Play, Next and the other level go through a tunnel: a wall of earth with a rim of grass closes round a hole and opens again on the new hill; with calm motion it is a short fade. No finger gets through while it covers. Again and Step back have no tunnel.

A play-time limit never stops a level. A break is only a nudge.

### A hill of one's own
Chosen by the owner on 2026-12-23, as the last thing that is built. After level 200 it is what stays new.

**A child makes the solved hill, and shakes it.** So every hill it can make is a puzzle that can be solved, and Pip never has to say that something is wrong with it.

1. **Move in.** The real board, with empty tunnels. In a tray stand the families the child has met. Choose one and tap a tunnel: the whole family walks in and fills it. Another family tapped there takes its place: the ones who were there hop out to the grass and hurry off, while the new ones come. The same for a single animal that makes room for the mouse or the badger. Who stays does not move; who is shut in between two that stay jumps from a mushroom straight into its place. A tap on the end of a tunnel makes it a place longer while there is room on that side, and else a place shorter: two to four. A button adds a tunnel or takes one away: two or three of them, four once level 41 is solved.
2. **One extra, if wanted,** once its first level is solved: the shaft (31), the mouse (61) or the badger (81). Never two, and no other goals: together at home and Pip outside is what everybody knows by heart.
3. **Shake.** Small round doors close before all tunnels, the hill rumbles and giggles for a moment, the doors open, and everybody is somewhere else. Shaking again mixes it further, up to three times: 3 or 4, then 4 or 5, then 5 to 7 pushes at least. After that a shake gives another mix of the same size. Shaking needs two different families; until then the button is quiet, and a hand points at the tray.
4. **Play.** The ordinary play screen with Step back, Again and Pip's help, titled "My hill". On the card: Again, Shake and Change. A hill that was shaken keeps that mix until it is changed, and the maker then has a Play button too.

The child can choose the place, out of those it has been to. Everything is kept at once. An emptied hill can be taken back until the child leaves the screen. **Nothing counts:** no level number, dots, treasure or guest. Nothing is typed, named or shared, so it needs no question for a grown-up.

Measured on 3,000 hills made at random ([`tools/own.mjs`](reference/level-variety/README.md)): with two families a mix was found every time, 17 times one of only two pushes (all hills of two short tunnels with a shaft). With one family in all tunnels there is nothing to solve.

**A phone on its side** is not played on. A picture over everything asks to hold it upright, with one line that is also read aloud where reading aloud is on. The game stands still meanwhile and goes on where it was when the phone is turned back (`src/ui/base/turn.js`). A phone is a touch screen with a short side under 600 px; a tablet and a computer keep both ways up. Where this document or architecture.md still says "a phone on its side" about a layout, that layout is now only for a low, wide window.

## 10. Look and sound

- Soft-toy look: toon light, thin teal ink line, rounded shapes, everything made by code. No downloaded models, pictures or recordings.
- The back of every tunnel is warm light clay, a little of each place's own earth in it, so that the darkest animal (the mole) stands at least 3 to 1 against it everywhere. It was nearly black at first. Light animals are told from it by their ink line, which every quality draws.
- **Families differ in shape and colour:** long ears, big digging hands, spines, a broad mouth, a long low body with a tail, a red bill with a chestnut band, folded wings. In grey and as small as on a 320 px wide phone they can still be told apart, sitting, going and looking round the corner.
- **The hill stands out.** Round it the land steps back into a thin mist of the colour of the sky at the horizon: paler by day, deeper towards evening. Every figure wears a line in its own hue, thicker than before, on every quality, and shade keeps its own colour.
- The camera looks at the hill almost straight, five degrees from above. Whatever the shape of the hill, it fills the space that the buttons leave free.
- Arrows are round, yellow and near the mouth of each way in. Signs, photos and the board of the goal never cover an animal.
- **Every home that is right sounds one step higher** than the one before. That follows from the child's own pushes. No fireworks that did not.
- Every sound tells something: a soft scrape when somebody goes in, a shuffle when the row moves up, a pop at the other end with the weight of who it is, a spring for the mushroom, a chime for the lamps.
- Who goes over the grass as a ball has a sound of their own: a hedgehog rattles through it, an otter slides with a wet swish.
- Sound is off the first time, with one friendly invitation. Off means off, also for reading aloud. With sound off the speaker in Pip's bubble is struck through; a tap on the bubble then shows a "Sound on" button in it, and the next tap puts the sound on and reads the line. So no tap there is dead, and no sound comes unasked.
- Calm motion (the system's setting or the game's own switch) stops swaying, somersaults, bursts, the camera's lean and glide, falling leaves and passers-by, and the tunnel between two levels and the hurry. Everybody still walks in and comes out, because that shows what happens.

## 11. The child test

It runs beside the build, as soon as levels 1 to 10 are online. One or two children of about 7, ten minutes, on a real phone or tablet. The adult says nothing about the rules. No photos, recordings or names. The questions: [onboarding.md](onboarding.md) section 7.

Not proven until then: that a child of 7 understands that pushing here brings somebody out there, that it looks before it pushes, and that it finds this fun.
