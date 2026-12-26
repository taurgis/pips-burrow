# GF5: the animals walk faster

Status: done.

A push took 5 seconds, nearly every one of them the longest a push may take. The way to the hill and the way back over the grass are now played 1.4 times as fast, as the owner chose. A push of the plans takes 3.9 to 4.5 seconds, 4.15 on average. What happens in between (in, one place on, out again) keeps its pace. A step back and moving in or out of an own hill are as before.

## How it was made
- `render/travel/index.js`: only the clock of a push changes (`wayClock`), from its start until the goer is at its way in, and after the one who came out has landed. No position changes.
- The badger's grumble follows the moment the row sets off (`Story.shoveAt`), not a share of the length of the push.
- The bat takes longer steps (stride 0.3 to 0.36). At the old stride each swing of a leg fell within one or two pictures of the screen, and the test on its feet could no longer see it lift.

## How it was checked
- Over all 900 pushes of the plans, the part between the way in and the landing is the same as before, in time and in place.
- A new test holds the length of a push (`tests/render/travel/travel.test.js`).
- `npm run verify`, `npm run clip` over every level and `npm run e2e`. No limit of any test changed.

## Not checked
No child, no real device, no Safari, and the sound was not heard. Whether the legs look hurried at this pace is for eyes on the iPad.

## For the other games
Nothing: only Burrow has a way over the grass.
