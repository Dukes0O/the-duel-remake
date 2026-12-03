# LESSON-PASS-YOUR-TURN

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: rules and their tests in the lessons' own files.
**Order:** can start now. It opens `CTRL-RELEASE` and `LESSON-EITHER-SET`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 2, part 2j. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/lesson-pass-your-turn` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Kyle, 3 December 2026: "the driving lessons are actually impossible to pass with the keyboard. We've been trying
for ages and we can't pass a single lesson using the keyboard." "Some of those lessons are gatekeeping other parts
of the game."

A lesson has four runs (`DRIVE_LESSON_STEPS`, `src/lessons/drive-lessons.js:27-30`). The third, "Your turn", has the
rule `clean-and-checks-or-faster`: a clean run that hits every brake zone, or one that beats the instructor's time.
The fourth, "Beat me", has the rule `clean-and-faster`, and only it passes the lesson today (the comment at line
87). Brian's Hairpin Lesson locks the next parts of the Kogane story (`src/story/story-ui.js:62-67`: 'Pass "Beat
me" to open the next part.').

## Build

- A lesson is passed when "Your turn" is passed. Everything that opens on a passed lesson opens then: the Kogane
  story's next part, and anything else that reads a pass (search for each reader and list it).
- "Beat me" stays and awards what it awards today, gold included. It no longer decides the pass.
- The words on the screen say so, in the lesson and on the story's page.
- Saved passes are kept. Where a save already holds a passed "Your turn" run, the lesson counts as passed.

No new rule is written and no brake zone moves in this card. If Claude's keyboard drive (LESSONS-V2-FINISH) shows
that "Your turn" is also out of reach on the keys, the brake zones get their own card.

**Checks:** `test-drive-lessons`, `test-drive-lesson-run`, `test-drive-lesson-save`, `test-drive-lesson-2`, `test-drive-lesson-3`, `test-drive-lesson-4`, `test-drive-lesson-lines`, `test-lessons-v2-view`, `test-lesson-instructor-any-car`. Then the lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** one independent review, because saved lesson results are read; the `story-kogane` scenario; then LESSONS-V2-FINISH, Claude's drive of every lesson on the keyboard.
