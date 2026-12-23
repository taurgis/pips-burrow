# Eight tunes

Approved by the owner on 2026-12-23. Use them as they are; A2 builds them in.

The tunes come from tracks generated with Google Flow Music (AI), and were arranged for this game with software and by AI. We claim no rights in the tunes themselves. The game plays them with its own code; there are no recordings. README and `THIRD_PARTY_NOTICES.txt` have to say so from the first push that holds them.

| Theme | Where | Beats a minute | Key |
| --- | --- | --- | --- |
| `menu` | Start screen, map, Pip's hill | 92 | C |
| `meadow` | Levels 1-20 | 100 | C |
| `patch` | 21-50 | 96 | F |
| `roots` | 51-80 | 85 | B flat, sounds like G minor |
| `stream` | 81-110, in three | 83 | F, sounds like D minor |
| `autumn` | 111-140 | 101 | F |
| `evening` | 141-170 | 76 | D |
| `feast` | 171-200 | 104 | G |

## Building it in

1. Take `src/audio/` of Pip's Penguins (architecture.md section 6).
2. Replace `music/tunes.js` and `music/themes.js` by the files here. Nothing else in the engine changes.
3. Take the tests from `tests/`.
4. `themeForScene` here is a stand-in. Write the real one.

Built in by package A2 as `src/audio/`. `tests/instruments.test.js` and `tests/music.test.js` here are for an older engine than the one that was copied, so `tests/audio/` took those two from Pip's Penguins.

## Known

- Loudness on the mix of the earlier games, 24 s, three seeds: -20.9 to -23.0 LUFS. The aim is -21 to -25, so `stream` is 0.1 too loud. `level` in `themes.js` sets it.
- Memory for the notes: 4.0 to 5.6 MB, limit 6. `autumn` is the heavy one: an organ as second lead took it over, so it has a marimba.
- In `feast` the last bar needs a note on the second beat, or the wait for a new note gets longer than 0.65 s.
- When the test for 36 of 40 different phrases fails, changing the chords of one bar cures it.
- Effects take their pitch from `harmonyTonic(theme)`.
- Not checked: Safari, a real phone or tablet, and together with effects.
