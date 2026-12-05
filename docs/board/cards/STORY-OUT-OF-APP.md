# STORY-OUT-OF-APP

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: a move of code with no change in what the game does.
**Order:** after `NIGHT-1-HARD-RIDERS`. The last of the moves out of `src/app.js` agreed
in the audit of 2 December 2026 (the ships' collision file, Show Night and the driving lessons moved that day).

**For Codex's cloud:** build on `codex/story-out-of-app` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

**What is there now.** `src/app.js` is about 4,000 lines. Show Night left it on 2 December as
`createBowlController` in `src/bowl/bowl-controller.js`, with one-line methods on the App that pass each call on. The
Story is still inside the App: the Kogane letter and duel (`_storyOn`, `storyProps`, `openStory`, `startStoryDuel`,
`_storyRadioNow`, `_storySay`, the lesson hooks, `storyMenuOpened`, `_storyLeave`), the Everburn's jobs and their
saves, Night 1 and Night 2 (`startNight1`, `startNight2`, `chooseNight2Replay`, `night2Continue`, and what settles
and keeps each night), and `_settleDeepStory`.

**To build.**

1. A story controller in `src/story/story-controller.js`, made as the bowl controller is made, that holds every
   method and field named above and every other one that only the Story uses. List in the change note each method
   moved, and each one left behind with the reason.
2. The App keeps one-line methods that pass each call on, for every name another file or a test calls. Nothing
   outside `src/app.js` and the new file changes, unless a test reaches into a private field that has moved; say
   which, and change only the reach, never what is asserted.
3. **No change in what the game does:** the same saves written at the same moments with the same keys, the same
   screens, the same switches read. This card moves code that saves, so Claude arranges one independent save review
   before the merge: name in the change note every place in the moved code that writes a save, and show that its
   call is the same before and after.
4. Report the line count of `src/app.js` before and after.

**Not in this card.** Any fix, rename or tidy of the Story's behaviour, however small: write what you see under "Left
for another card". The town's methods (`startTownJob` and the rest) and the helicopter's: other cards hold those.

**Files and locks.** `src/app.js` and the new `src/story/story-controller.js`. Lock `busy-game-files`. Merge
`origin/integration/wasteland` before the last run of the checks: other cards changed `src/app.js` on 4 December.

**Checks.** `tools/test-night-1.mjs`, `tools/test-night-2.mjs` and `tools/test-night-1-easy.mjs` by name with the
extension (never the suite filters `night-1`, `everburn` or `everburn-easy`); every suite that names `src/app.js`,
`story-save`, `ember-save`, `night-1-save` or `night-2-save` (list them with a search and run each); the four guards
once and `npm run build`. Say in the pull request which suites those were.

**For Claude to run.** The browser scenarios `story-night-2`, `night-1-look`, `look-night-1-lamp` and
`raider-flight`, and the save review.

## Claude answers
