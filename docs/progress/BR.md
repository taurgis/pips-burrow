# BR: Name, icon and first picture

## 1. Status

Status: done. The owner chose this icon from three: Pip looking out of a round hole with a mole popping up beside him, on sunflower yellow (`#ffc53d`). The other two were Pip leaning out of a hole in a hill on grass green, and Pip popping up from a molehill on lilac.

The name is "PIP'S BURROW" drawn as outlines. The O is a hole with a mole looking out of it, and the yellow line of the other games lies under the name. The same drawing of Pip and the mole is on the loading screen, the error screens and the map. The loading screen keeps its earth brown.

Everything is in `tools/brand/`, and `npm run images` draws it. The method is that of `tools/brand/` in Pip's Penguins (commit `75dea74`), which took it from Pip's Starfish. None of it is rendered from the 3D figures: they are flat drawings with Pip's head and scarf only.

## 2. "Done when"

| Line | How it was checked |
| --- | --- |
| The icon is clear at 48 px | All three were looked at at 48 px. In the chosen one Pip's face and the mole's pink nose still read; it holds two animals, so each is smaller than a face alone |
| And in a round cut | Looked at cut to a circle, large and at 48 px. In the maskable icon both animals stay inside the circle that every launcher keeps; the mole's right hand reaches its edge |
| It cannot be mistaken for that of another Pip game | Beside the icons of the five other games: none is yellow, and none has a mole. Its plan (a round opening with a friend at the corner) is like that of Starfish; the colours, the earth and the animal differ, and the owner was told this before choosing |
| Launch pictures for iOS | 48 pictures of the loading screen, for 24 screen sizes upright and on their side, linked in `index.html`. They are not stored for offline play |
| All pictures come out of one command | `npm run images`: five icons, `favicon.svg`, the launch pictures and the drawings and links in `index.html`. `tests/brand/art.test.js` fails when `index.html` or `favicon.svg` no longer matches |

In the built game, the start screen was looked at in Dutch at 375x667, 320x568, 667x375, 768x1024 and 1024x768, the map at 375x667 and 667x375, the loading screen at 375x667, 667x375 and 1024x768, and the screen of a browser without WebGL at 375x667.

## 3. Lessons

No line in [lessons.md](../lessons.md) names BR. Of the general ones: the drawings are kept in one place with a test, nothing photographed or measured is in the repository, and what was not checked is said below.

## 4. Not checked

- No real iPhone, iPad or Safari: installing, the icon on a home screen and the launch pictures.
- Android: the maskable icon on a real launcher.
- Whether a child reads the hole in the name as an O.
- A copy that is already installed may keep the old icon; on iOS probably until the game is added again.

## 5. Changes in files of other packages

The name on the screens needed `src/ui/base/brand.{js,css}`: the two drawings have other sizes. `tests/brand/` is new, and the README names `npm run images`.

## 6. For the other Pip games

Nothing new: they have this already.
