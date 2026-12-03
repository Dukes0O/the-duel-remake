# LESSON-BEAT-PASSES

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: rules and their tests in the lessons' own files.
**Order:** can start now. Nothing waits for it.

**For Codex's cloud:** build on `codex/lesson-beat-passes` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run a browser: list those
checks under "For Claude to run".

Found at the merge of LESSON-PASS-YOUR-TURN (3 December 2026). That card made "Your turn" the run that passes a
lesson, as asked. It also made a "Beat me" win leave the lesson unpassed, which the card's words allowed ("It no longer
decides the pass") and which Claude did not intend. A player who goes straight to "Beat me" and wins is paid the
reward and shown gold, and then finds the next lesson still locked and the Kogane story still at the lesson. A clean
run faster than the instructor is everything "Your turn" asks (`clean-and-checks-or-faster`) and more, so it passes
the lesson as well.

## Build

- A "Beat me" win marks the lesson passed, in the run (`finishAttempt` in `src/lessons/drive-lessons.js`) and in the
  save (`finishDriveLesson` in `src/lessons/drive-lesson-save.js`), in the same profile change as the best margin and
  the reward. A lesson that is already passed is unchanged. "Your turn" keeps passing the lesson exactly as it does now.
- On the Kogane row with the story on, a "Beat me" win that passes the lesson for the first time also marks the
  story's lesson step (`_storyLessonPass` in `src/app.js`), in that same profile change, as a "Your turn" pass does.
  When the reward is new on that same run, Brian's story caption is shown and his recorded reward line is not played
  over it: one voice at a time. A later "Beat me" win changes nothing in the story.
- The result screen says "Lesson passed" when the run that just finished is the one that passed the lesson, whichever
  run it was, and "Run passed" otherwise.
- The words stay true: the "Beat me" button's line says it also passes the lesson, and the story page's line
  (`src/story/story-ui.js`) and `docs/DRIVING_LESSONS.md` 14.4 are brought up to date in the same commit.

Nothing else changes: the once-only reward, gold at a one-second margin, the retry after a failed write, and every
saved field keep their meaning. No brake zone or time moves.

**Checks:** `test-drive-lessons`, `test-drive-lesson-run`, `test-drive-lesson-save`, `test-drive-lesson-2`,
`test-drive-lesson-3`, `test-drive-lessons-view-2`, `test-lessons-v2-view`, `test-story-hooks`, the four guards once
and `npm run build`. The assertions that say a "Beat me" win leaves the lesson unpassed (added by
LESSON-PASS-YOUR-TURN) change because this card changes what is true; list each one in the change note.

**For Claude to run:** one independent review, because saved lesson results are written; the `story-kogane` and
`lessons-v2-view` scenarios.
