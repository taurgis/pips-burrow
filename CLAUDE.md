# Working on Pip's Burrow

Read this, then your package in `docs/plan.md`, then the sections it links to, the lines for your package in `docs/lessons.md`, and the reports in `docs/progress/` of the packages it needs. You do not need any other conversation.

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
9. Every text on screen is a message key. No loose strings.
10. Checked strictly, played kindly. A level is only accepted by `npm run levels check`, holding shows what will happen, a finger never has to aim, and no position is ever lost.

## This repository is public
- No names or addresses of people, no links to conversations, projects or private files, in code, documents, commits or comments. The only names are the author in `LICENSE`, the attribution lines of a commit, and the person responsible on the privacy page: the owner chose that, and it stands in `tools/privacy/page.html` and nowhere else.
- **A commit message ends with its `Co-Authored-By:` line and nothing after it.** No `Claude-Session:` line, also when your tools propose one. Look at `git log -1` before you push.
- No doubts about names or brands. Put such a question to the owner.
- The tunes come from AI-made tracks. README and `THIRD_PARTY_NOTICES.txt` say so, and must keep saying so.
- No recordings, downloaded models or pictures of others. No screenshots or measurements, except the few sketches that the documents show and the pictures of the game that `npm run images` takes, for the README and the install window.

## How we work in parallel
- Edit only the files your package owns (`docs/plan.md`). If you need a change elsewhere, describe it in your report instead of making it.
- Files that change hands are in `docs/plan.md`, "Shared files": one owner at a time.
- `src/contracts.js` leads. If the contract is wrong, change it in a small commit of its own, before the code that uses it, and say which packages it affects.
- Each feature keeps its own CSS file and its own messages file. There is no shared stylesheet to append to.
- The rules of an idea are in `src/core/`. Everything else of it lives in files with its name (`docs/architecture.md` section 3), and nothing else knows it.
- Keep files under 400 lines. Split by responsibility before you pass that.
- There are no pull requests while the game is being made. Everyone pushes finished, green work straight to `develop`. Leave `main` alone: it follows when the game is finished, and from then on changes go through pull requests.

## Pushing to `develop`
Several packages push to this branch at the same time. Work in your own clone and follow these steps for every push:
1. Commit only files your package owns. Name them in `git add`; do not use `git add -A`.
2. `git fetch origin develop && git rebase origin/develop`
3. `npm run verify`. It must be green after the rebase, not only before it.
4. `git push origin HEAD:develop`. If it is rejected, someone was first: go back to step 2.

- Push in small steps that each leave the game working. Half-finished work stays in your clone.
- Never force-push, and never rewrite a commit that is on `develop`.
- A conflict in a file you do not own means one of you edited the wrong file. Keep the version on `develop` and move your change to your report.
- Start commit messages with the package: `C1: pushing and homes`.
- Look at the checks on GitHub after your push (a push that changes only documents starts none). If your commit turned `develop` red, fix it or `git revert` it before anything else. If someone else's did, do not repair their files; say so in your report and keep working locally.

## Your report: `docs/progress/XX.md`
Each package has its own report file, so nobody edits the same one. Write it in your last push. It holds, in this order:
1. `Status: done`, or what is missing.
2. How you checked each "Done when" line.
3. How you met your lines in `docs/lessons.md`.
4. What you did not check.
5. Changes you need in files of others, each with the name of the package.
6. What would also suit the other Pip games, in one or two lines.

A package that waits for yours looks for `Status: done` on `develop`.

## Before you call a package done
- `npm run verify` is green. Never skip, weaken or delete a test to get there.
- If you changed a screen, the board or `app/` after D1, `npm run e2e` is green too.
- Look at your part in the real game (`npm run dev`), not only on a page of its own.
- For anything visible, take screenshots at 375x667 and 1024x768, and look at them. For anything that moves, look at a row of pictures of the whole movement. Show them in your conversation, not in the repository.
- State what you did not check. A phone-sized browser is not a phone, draw calls are not frames per second, and a simulated child is not a child.
- Update the document your change makes wrong, in the same push. Change only the lines that are wrong, because others edit the same documents. In `docs/research/`, keep what was found and add what changed.

## Code taken from the other Pip games
Most of it comes from `https://github.com/taurgis/pips-penguins`, MIT, by the same author. `docs/architecture.md` section 6 says what. Write the commit in your report, and remove what this game does not use. Read that repository, never push to it.
