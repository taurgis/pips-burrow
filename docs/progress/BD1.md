# BD1: light tunnels

Status: done. Asked for after the game was finished: the tunnels were nearly black, so that the hill read as a dark cupboard and the mole and the otter hardly showed.

## What changed
- The back of every tunnel is warm light clay with a little of the place's own earth in it (`render/places/wall.js`), and the corners are less dark (`relief.js`).
- The mole is one step darker.
- A tunnel that is right hangs out bunting under its roof, and its light is softer (`lamps.js`).
- The pillows of the sleepover are light, with a dot in each corner.
- Battery saver draws the ink line round the animals and Pip, as the other qualities do. Without it a rabbit, a mouse or a toad stood too little against the light wall.

## How it was checked
- **The darkest animal stands 3 to 1 against the back, in every place.** `tests/render/places/wall.test.js` works out how light the mole is seen from its shapes and the game's light (`shown.js`) and holds every tint of every place to 3 to 1 at the height of its head. In pictures of level 9 at 375x667 the middle colour of its coat stands 3.2 to 1 against the wall behind its head on Balanced, and 3.1 to 1 on Battery saver.
- **Lit and unlit.** A right home is lighter than the others, so the unlit wall is the hard case.
- **Budgets** hold as they were: the bunting is left out on Battery saver, where the hill had no triangles to spare.
- **Looked at** at 375x667 and 1024x768: every place, the ideas with something on the wall, the three qualities, the start screen and Pip's hill.

## What changed in the old tests
Five tests of the places asked for a dark back: a ledge 4 to 1, the earth and the grass 2 to 3 to 1 against "an empty place". No place in a hill is ever empty, and the back is light now. They ask instead that the dark frame round a tunnel stands 2.5 to 1 against its back, and a ledge 1.2 to 1 (the lightest colour of four ledges went up a step for that). What they ask of a ledge against the earth and the turf is as it was.

## Not checked
No child, no real device, no Safari. Draw calls on Battery saver were counted in tests, not frames per second on a weak device.

## For the other Pip games
A light back behind dark figures, with a test that draws the figure in the game's own light without a screen.
