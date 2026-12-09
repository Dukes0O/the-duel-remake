# DAY-3-SCREENS

Status: ready to merge

The six things on Day 3's screens that FIRST-CUT-PLAY's hand drives found, mended so that Day 3 can go to Kyle and
Gratian. The design is settled in writing on the card (`docs/board/cards/DAY-3-SCREENS.md`, "Settled, 9 December
2026"). Day 3 stays behind `story-day-3`; nothing is switched on for players. No save, pay or money code changed: the
marks saved in the ledger are the same, and only the words a page shows for them changed.

## What changed

- **The forge's map stands beside the choices** (`src/world/world-hud.js`, `src/world/world-hud.css`,
  `src/story/talk-view.css`, `src/screen-router.js`). Before, the map of the four ways opened by itself at the forge's
  choices. With the game paused it covered them, as the hand drive saw; in play it was open but hidden behind the
  talk, and a pad's menu went to the hidden map instead of the choices. Now a chapter map that opens at a talk's
  choices (`showChapterMap` on a talk step: Day 3's forge is the only one) stands at the left of the screen with its
  list of ways under the land, and the talk's questions and choices move to the right, pressable by number, mouse and
  pad, since a pad's menu now stays on the talk. The map steps aside while an answer is spoken and comes back with the
  choices. CLOSE or M puts it away for the rest of that talk, and M brings it back; on a pad it stays beside the
  choices, covering none of them. The map does not pause the talk. Night 1's gate map is as it was.
- **One mark for a way in both places** (`src/world/jobs/day-3.js`, `src/world/scablands-map.js`). The map marks each
  of Bess's ways with the number its choice has in the talk (5 to 8 with every question, one fewer for each question
  not offered), in the ring on its line and in the list. A way the talk does not offer today has no number. Each ring
  stands on its way's own stretch (the bridge, the ships, the ford, the middle of the mesa crossing), where before the
  four letters sat on top of one another by Tin Town. Other maps keep their letters.
- **The question list names who answers** (`src/story/talk.js`, `src/story/talk-view.js`). A talk page now says who
  answers its questions: the one person who answers all of them, or no one when several do. The forge's list, which
  Moss, Cinder, Rell and Odessa answer, is headed "Ask a question" instead of "Ask Moss". A talk whose questions are all
  answered by one person keeps "Ask" and that name, and a scene with no written answers keeps the old heading.
- **The cut names its keys** (`src/world/world-hud.js`, `src/world/jobs/day-3-mesa.js`). Mabel's line reads "Raise the
  thrust lever with W to cut, lower it with S to clear a stall, and follow the survey with ↑ and ↓." The names come
  from the player's own machine bindings, as the controls help gives them, so a pad reads "left stick up", "left stick
  down", "right stick up" and "right stick down" in the same sentence. The step's written words say the keyboard keys
  for the few places that show them without bindings.
- **Every results page has the panel** (`src/story/ledger-ui.js`, `src/story/talk-view.css`). The dawn page that shows
  what people remember now has Night 1's paper panel on every night (Day 3, Day 4 and The Long Cold), and the talk
  underneath is hidden while it is up, so no caption or answer shows through. Night 1's page keeps its own mark,
  which `tools/test-night-1.mjs` checks.
- **The ending says what happened** (`src/story/ledger-ui.js`, `src/world/jobs/day-3.js`). When the bridge was fought
  and the car was wrecked, or Bess was towed in at dawn, the page says "You refused the toll and fought at the Girder
  Bridge." beside "Your car was wrecked and can't answer the night's alarm.", and the line under the panel says "The
  Ash Men remember that you refused their toll and fought them at the bridge." Only a crossing made says "You fought
  your way across the Girder Bridge." The ledger's marks are unchanged (`fought-the-bridge` still means the fight was
  chosen); the page reads the wreck mark or the day's ending beside it.
- **Rell stands at the kiln when she speaks there** (`src/world/jobs/day-3.js`). In the towed ending with the Walkers,
  Rell now stands at the kiln mouth beside Cinder, turned to the player, for the count and her line, instead of at the
  hearth out of the kiln camera's sight.

## Checks

On this branch with `origin/integration/wasteland` at f54fd23c1 merged in (no conflicts), 62 suites and the build, all
passing:

- `tools/test-day-3-screens.mjs`, new, six cases: the map's marks match the talk's numbers with and without the ford
  and stand on their own stretches; the question list names one person or no one; the cut's words for the keyboard and
  for a standard pad; every dawn page has the panel, and a wrecked or towed day says the bridge was not crossed while a
  crossing says it was; the forge's map through the real App (beside the choices with the game running, aside for an
  answer, back with the choices, shut for the rest of the talk once closed, gone on the road after it; the menu's rule
  that leaves a pad on the talk); Rell within 4 m of Cinder at the kiln and speaking there.
- `tools/test-day-3.mjs`, `tools/test-day-3-mesa.mjs`, the four guards (`core`, `test-replays`, `test-combat-replays`,
  `test-world-composition`) and `npm run build`. Before the merge these also passed with `tools/test-night-1-easy.mjs`
  and the story suites (`test-story-*`).
- Every older suite that imports a changed file: `tools/test-arcade-cabinet.mjs`, `tools/test-barricades-walking.mjs`,
  `tools/test-build-update.mjs`, `tools/test-controls-help.mjs`, `tools/test-course-access.mjs`,
  `tools/test-course-kit.mjs`, `tools/test-day-4.mjs`, `tools/test-deep-look.mjs`, `tools/test-driver-ui.mjs`,
  `tools/test-ember-pot.mjs`, `tools/test-ember-side-jobs.mjs`, `tools/test-everburn-job1.mjs`,
  `tools/test-everburn-job2.mjs`, `tools/test-everburn-job3.mjs`, `tools/test-everburn-job4.mjs`,
  `tools/test-everburn-play-fixes-a.mjs`, `tools/test-everburn-play-fixes-round4.mjs`,
  `tools/test-ghost-save-message.mjs`, `tools/test-grand-prix-career-menu.mjs`, `tools/test-heli-lesson-core.mjs`,
  `tools/test-heli-mode.mjs`, `tools/test-home-ground.mjs`, `tools/test-input-contexts.mjs`,
  `tools/test-jump-height-hud.mjs`, `tools/test-mission-board.mjs`, `tools/test-night-1.mjs`,
  `tools/test-night-2-polish.mjs`, `tools/test-night-2.mjs`, `tools/test-open-apprentice-run.mjs`,
  `tools/test-open-dace-goes-looking.mjs`, `tools/test-open-doors.mjs`, `tools/test-open-map.mjs`,
  `tools/test-open-market-day.mjs`, `tools/test-open-roam.mjs`, `tools/test-open-somebody-elses-flag.mjs`,
  `tools/test-open-stranded-hauler.mjs`, `tools/test-race-field.mjs`, `tools/test-save-points.mjs`,
  `tools/test-scablands-job-map.mjs`, `tools/test-scablands-map.mjs`, `tools/test-scablands-size.mjs`,
  `tools/test-screen-places.mjs`, `tools/test-story-chapters.mjs`, `tools/test-story-ledger.mjs`,
  `tools/test-story-replay-pick.mjs`, `tools/test-story-talk-input.mjs`, `tools/test-story-talk.mjs`,
  `tools/test-talk-reads-whole.mjs`, `tools/test-the-dig.mjs`, `tools/test-town-hooks.mjs`, `tools/test-town-jobs.mjs`,
  `tools/test-under-the-wall.mjs`, `tools/test-wasteland-beta.mjs`, `tools/test-world-hud.mjs`,
  `tools/test-world-job-mode.mjs`.
- Seen in the game (Chromium, `tools/menu-check.html` with `story-day-3` on, memory-only saves, 1600 by 900) before and
  after, on `docs/board/looks/day-3-screens/round-1.jpg`: the forge's choices, an answer and the choices after a
  question, the cut's caption, the wrecked results page and the towed ending at the kiln.

## What is left

- A hand drive of the forge, the cut and the results page by a person, with a pad as well as the keyboard.
