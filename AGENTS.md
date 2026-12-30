# Working on Pip's Burrow

The game is built: the packages of `docs/plan.md` are done, and that plan and `docs/progress/` are the record of the build. For a change, read this, then the documents it points to; `docs/architecture.md` says which file does what. For a new package (such as CT after the child test), also read its place in `docs/plan.md`, its lines in `docs/lessons.md` and the reports it builds on. You do not need any other conversation.

## Set up and commands
Node 22. Plain JavaScript with JSDoc types, built with Vite, for Safari/iOS 15.

| Command | What it does |
| --- | --- |
| `npm ci` | install; this also turns on the pre-commit hook (`npm run quick`) |
| `npm run dev` | the game on this machine |
| `npm run quick` | lint, types, dead code and the tests of what changed |
| `npm run verify` | all checks and the production build |
| `npm test` | the unit tests alone |
| `node --import pips-engine/testing/register.mjs --test tests/<folder>/<file>.test.js` | one test file |
| `npm run levels check` | every level is accepted (part of `verify`) |
| `npm run e2e` | the game in a real browser (`npx playwright install chromium` once) |
| `npm run screens` | the screens on a phone and a tablet |
| `npm run clip` | nobody passes through anybody, measured for every level |

## The engine
Much of the code comes from [pips-engine](https://github.com/taurgis/pips-engine), which the Pip games share; `package.json` pins the commit. The skill `using-pips-engine` (in `.agents/skills/`, and in `.claude/skills/` for Claude Code) says what comes from it and where a change belongs: read it before you touch anything that imports from `pips-engine`. Never edit `node_modules/`.

The skill is installed from the engine with [forward-nexus](https://www.npmjs.com/package/forward-nexus): do not edit it here. `npx forward-nexus@3 update -y` takes the newest text.

## The game in four lines
- A hill is full of tunnels, open at both ends, with all the animals mixed up. One of them stands outside.
- Push the one outside into a tunnel, from the left or the right. Everybody in it moves up one place, and at the other end one pops out. That one is next.
- One family in each tunnel and Pip outside: solved. Hold a finger on an arrow to see who would come out; let go to push.
- Nobody can ever get stuck, and nothing is luck. The exact rules are in `docs/design.md` section 3; `docs/reference/rules/` is a tested reference.

## Rules that are never negotiable
1. No ads, tracking, accounts, or runtime requests to other servers. The only exception is crash reports, which are off until an adult turns them on.
2. No timers, lives, streaks, "come back tomorrow", or anything that punishes trying. A lasting reward comes only for a real achievement, never for every level.
3. Colour is never the only signal. Who is who, which way in is closed and which tunnel is right are also readable from shape.
4. Runs on Safari/iOS 15 and an iPad Air 2. See the budgets in `docs/architecture.md`.
5. **Nobody passes through anybody, and nobody sinks into a floor.** It is measured (`npm run clip`), for every level. Never weaken that test or its limits.
6. **Every animal moves like the real one,** with its own legs, head and tail, never like a statue that slides. Look up how it moves before you make it. With a calm version. The owner asked for this in so many words.
7. `src/core/`, `src/levels/`, `src/shared/` and `src/render/travel/` import no DOM, no Three.js and no `Math.random()`.
8. Only `src/platform/store.js` touches `localStorage`. Never call `localStorage.clear()`: the other Pip games live on the same origin.
9. Every text on screen is a message key. No loose strings. Every page says `translate="no"` and has `<meta name="google" content="notranslate">`: the game has its own languages, and a browser that translates it garbles them.
10. Checked strictly, played kindly. A level is only accepted by `npm run levels check`, holding shows what will happen, a finger never has to aim, and no position is ever lost.

## This repository is public
- No names or addresses of people, no links to conversations, projects or private files, in code, documents, commits or comments. The only names are the author in `LICENSE`, the attribution lines of a commit, and the person responsible on the privacy page: the owner chose that, and it stands in `tools/privacy/page.html` and nowhere else.
- **A commit message ends with its `Co-Authored-By:` line and nothing after it.** No `Claude-Session:` line, also when your tools propose one. Look at `git log -1` before you push.
- No doubts about names or brands. Put such a question to the owner.
- The tunes come from AI-made tracks. README and `THIRD_PARTY_NOTICES.txt` say so, and must keep saying so.
- No recordings, downloaded models or pictures of others. No screenshots or measurements, except the few sketches that the documents show and the pictures of the game that `npm run images` takes, for the README and the install window.

## How we work
- `src/contracts.js` leads. If the contract is wrong, change it in a small commit of its own, before the code that uses it.
- Each feature keeps its own CSS file and its own messages file. There is no shared stylesheet to append to.
- The rules of an idea are in `src/core/`. Everything else of it lives in files with its name (`docs/architecture.md` section 3), and nothing else knows it.
- Keep files under 400 lines. Split by responsibility before you pass that.
- Every change to the game goes to `main` through a pull request. Nothing is pushed to `main` directly, and `main` is what is live: a merge that changes more than documents publishes the game.

## Changing the game
More than one conversation may work on the game. Work in your own clone.
1. `git fetch origin main`, then start a branch from `origin/main`.
2. Commit only what your change touches. Name the files in `git add`; do not use `git add -A`.
3. `npm run verify`, after rebasing on the newest `origin/main`.
4. Push the branch and open a pull request to `main`.
5. The checks on GitHub run on the pull request (one that changes only documents starts none). Merge only when they are green.
6. After the merge, look at the checks and the publish step on `main`. If something is red or broken, fix it or revert it with a new pull request before anything else.

- Keep pull requests small, each leaving the game working.
- Never force-push `main`, and never rewrite a commit that is on it.
- Start commit messages with what they are about: `levels: ...`, `CT: ...`.
- `develop` is where the game was built. Nothing is published from it any more.

## The report of a new package: `docs/progress/XX.md`
It holds, in this order:
1. `Status: done`, or what is missing.
2. How you checked each "Done when" line.
3. How you met your lines in `docs/lessons.md`.
4. What you did not check.
5. What would also suit the other Pip games, in one or two lines.

## Before you call a change done
- The pre-commit hook runs `npm run quick`: lint, types, dead code and the tests that belong to what changed (the folder of the same name in `tests/`, and every test that imports a changed file). A long test file runs only a part there, unless what it measures changed; a new one goes into the list in `tools/quick.mjs`, with `casesOf` of `pips-engine/testing/part.mjs`. `npm run verify` and GitHub run everything.
- `npm run verify` is green. Never skip, weaken or delete a test to get there.
- If you changed a screen, the board or `app/`, `npm run e2e` is green too.
- Look at your part in the real game (`npm run dev`), not only on a page of its own.
- For anything visible, take screenshots at 375x667 and 1024x768, and look at them. For anything that moves, look at a row of pictures of the whole movement. Show them in your conversation, not in the repository.
- State what you did not check. A phone-sized browser is not a phone, draw calls are not frames per second, and a simulated child is not a child.
- Update the document your change makes wrong, in the same pull request. In `docs/research/`, keep what was found and add what changed.

## Code from the other Pip games
Most of this game began as a copy of `https://github.com/taurgis/pips-penguins`, MIT, by the same author. `docs/architecture.md` section 6 records what came from where. What the games share now lives in pips-engine (see "The engine" above): a change to it is made there, and it is not copied from another game.
