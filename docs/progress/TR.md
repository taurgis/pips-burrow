# TR: Sixteen languages

## 1. Status

Status: done. No native speaker has read any of the languages that were added.

## 2. "Done when"

**A test refuses a missing or extra key in any language.** `tests/i18n/i18n.test.js` now reads every `messages.js` under `src/` and every idea in `src/ui/play/ideas/`, and asks each for all 16 languages with the same keys. The list of languages that could come later is gone. The word limits for Pip's lines (`coach.test.js`, `idea-words.test.js`, `ideas/i3.test.js`) run over every language too. A word there is a run without spaces that holds a letter, so a French `!` with its space does not count. Chinese has no spaces, so the limit says little there.

**Screenshots of play, solved and settings in German, Arabic, Hindi, Korean and Japanese at 320x568 and 375x667.** Made in Chromium with Noto fonts, and looked at, together with the own hill maker and the end of a part. A temporary script also measured every screen it opened in all 16 languages at 320x568, 375x667, 667x375 and 1024x768 for text off the screen, cut, outside its button or broken inside a word: start, map, own hills, maker, hill, play, solved, part end, settings, the grown-ups' sum, the grown-ups' corner and "start again".

- Found and fixed: the Japanese map title broke inside a word at 320 px (now `おかめぐり`).
- `tests/e2e/words.e2e.mjs` found long lines of Pip that reached the hill on three sizes. They are shorter now.
- Left as it is: Japanese sentences for grown-ups have no spaces and break between characters, which is how Japanese is set.

`npm run verify` is green, and so are `update`, `own` and `words` in `tests/e2e/`.

## 3. Lessons

- No lookbehind, and French gets its unbreakable space inside `t()`, as before. Tests that compare a French line turn that space back.
- Korean: no rule for breaking was added. The general one held on every screen measured.
- A button of one word breaking: measured, none found.
- 320 px and a phone on its side: both are in the sizes above, for every card listed.

Added to `docs/lessons.md`: `page.waitForFunction` does not wait for a promise. `tests/e2e/update.e2e.mjs` did that and passed without waiting. It now asks in a loop with an end.

## Words

The same thing has the same word in every Pip game, from the shared glossary of the series. The new words:

| | hill | tunnel | rabbit | mole | hedgehog | toad | otter | shelduck | bat | mouse | badger | ladder (shaft) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| nl | heuvel | tunnel | konijnen | mollen | egels | padden | otters | bergeenden | vleermuizen | muis | das | ladder |
| en | hill | tunnel | rabbits | moles | hedgehogs | toads | otters | shelducks | bats | mouse | badger | ladder |
| de | Hügel | Tunnel | Kaninchen | Maulwürfe | Igel | Kröten | Otter | Brandgänse | Fledermäuse | Maus | Dachs | Leiter |
| fr | colline | tunnel | lapins | taupes | hérissons | crapauds | loutres | tadornes | chauves-souris | souris | blaireau | échelle |
| es | colina | túnel | conejos | topos | erizos | sapos | nutrias | patos tarro | murciélagos | ratón | tejón | escalera |
| pt | morro | túnel | coelhos | toupeiras | ouriços | sapos | lontras | tadornas | morcegos | ratinho | texugo | escada |
| it | collina | tunnel | conigli | talpe | ricci | rospi | lontre | volpoche | pipistrelli | topo | tasso | scala |
| pl | pagórek | tunel | króliki | krety | jeże | ropuchy | wydry | ohary | nietoperze | mysz | borsuk | drabina |
| tr | tepe | tünel | tavşanlar | köstebekler | kirpiler | kurbağalar | su samurları | sunalar | yarasalar | fare | porsuk | merdiven |
| id | bukit | terowongan | kelinci | tikus mondok | landak | kodok | berang-berang | itik umukia | kelelawar | tikus | luak | tangga |
| ru | холм | туннель | кролики | кроты | ежи | жабы | выдры | пеганки | летучие мыши | мышка | барсук | лестница |
| ar | تلّ | نفق | أرانب | حيوانات الخلد | قنافذ | علاجيم | ثعالب الماء | طيور الشهرمان | خفافيش | فأر | غرير | سلّم |
| hi | टीला | सुरंग | खरगोश | छछूंदरें | काँटेदार चूहे | टोड | ऊदबिलाव | शाह चकवे | चमगादड़ | चूहा | बिज्जू | सीढ़ी |
| zh-Hans | 小山 | 地道 | 兔子 | 鼹鼠 | 刺猬 | 蟾蜍 | 水獭 | 麻鸭 | 蝙蝠 | 小老鼠 | 獾 | 梯子 |
| ja | おか | トンネル | うさぎ | もぐら | はりねずみ | ひきがえる | かわうそ | つくしがも | こうもり | ねずみ | あなぐま | はしご |
| ko | 언덕 | 굴 | 토끼 | 두더지 | 고슴도치 | 두꺼비 | 수달 | 혹부리오리 | 박쥐 | 생쥐 | 오소리 | 사다리 |

- The game's name stays `Pip’s Burrow`. Pip is written as the series does it: `Pip`, `пип`, `بيب`, `पिप`, `ピップ`.
- The names of the 20 guests are in `src/ui/base/hill-messages*.js`.
- The shaft is a ladder in the other languages, which a child knows.

Changed in texts that existed:

- "Start again" now says that the hills a child made go too, in all 16 languages.
- The Dutch maker said "gang"; it says "tunnel", as the rest of the game does.
- A treasure's label is now "name. what you did" in Dutch and English, so no capital follows a colon.
- A few French, Spanish and Chinese lines for grown-ups, to match the other games.

## 4. Not checked

- **No native speaker has read** German, French, Spanish, Portuguese, Italian, Polish, Turkish, Indonesian, Russian, Arabic, Hindi, Chinese, Japanese or Korean. Some animal names were looked up, others are not checked against a source.
- No real device, and no Safari or WebKit.
- The read-aloud voice was not heard in any language.

## 5. Changes needed in files of others

- **Z1:** `play.more` with its `more` flag can no longer be true (see V3), and no child gets `play.closed` (see ON). Both are translated; they may go.
- **Z1:** the page title, description and web app manifest are English only, as in the other games.

## 6. For the other Pip games

`tests/e2e/update.e2e.mjs` has the same `waitForFunction` with a promise in Pip's Penguins, Pip's Fireflies and Pip's Starfish.
