# AX3 The hill as buttons

## 1. Status
Status: done, but not tried on a device with Switch Control or VoiceOver.

A switch, a screen reader and the Tab key can play: a real, named button lies over every place that can be tapped. The buttons come from `ui/board-buttons` of pips-engine 0.3.2 (design.md section 5, architecture.md section 2). A child who plays with a finger sees and feels nothing of it.

## 2. "Done when"

| Line | How it was checked |
| --- | --- |
| One level of every idea is solved with Tab and Enter | `tests/e2e/keys.mjs`, run by the three `keys-*.e2e.mjs` files, on the built game in Chromium |
| One double tap is one move | `tests/e2e/buttons.e2e.mjs`: a click and a touch at the same place, in either order. What a real screen reader sends is not known |
| Names in 16 languages | `tests/ui/play/board-names.test.js` builds the names of every level in every language. No native speaker has read them |
| axe is clean | No WCAG or best-practice finding on the play screen of level 2 at 375 × 667 and of level 161 at 1024 × 768, with and without the focus on a button. Run by hand; it is not a lasting test |
| A finger plays as before | `tests/e2e/buttons.e2e.mjs` checks that what lies under a finger on a button is the canvas, and the other browser tests play by finger as before |

## 3. Lessons
The buttons are looked at ten times a second, not every frame, and a failure in them is caught, so that they never stop the game. Words are short and have no verb that would have to agree with an animal.

## 4. Not checked
A real iPad or iPhone, Switch Control, VoiceOver, Voice Control, Safari. A child. Whether VoiceOver on iOS finds a button by touch that a finger goes through (`pointer-events: none`): WebKit has had trouble pressing such buttons. The goals of later ideas are pictures and are not spoken.

After a first try with VoiceOver on an iPad (it works, and it reads fast): Pip also said the sentence for a finger that slid away, "Just let go. Nothing happens.", each time the focus went on to the next button. The ring of the keys and of the buttons now says so when it lets go (`onCancel(byRing)`), and Pip keeps that sentence for a finger. Checked by recording the focused names and the live texts in Chromium.

## 5. For the other Pip games
The same part of the engine, with each game's own names: see "A game puts buttons over its board" in pips-engine's `docs/how-to.md`. Their arrow keys have to work from a `.board-button` too.
