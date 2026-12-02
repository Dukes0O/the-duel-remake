# APP-SPLIT-LESSONS

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud** (Kyle, 1 December 2026): build on `codex/app-split-lessons` from `origin/integration/wasteland`
and open a pull request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). List the browser scenarios
and laptop-only checks under "For Claude to run"; Claude runs them at the merge.

Codex's card (Sol: rules and screens). The second of three cards that take one mode at a time out of `src/app.js`,
after APP-SPLIT-BOWL. Driving lessons are released and nothing on the board is changing them, 11 other `App` methods
call into them, and 9 test files reach their internals.

**This card changes nothing a player can see, hear or save.** Driving lessons are released (`driving-lessons` is on),
so rule 23 does not apply: the lane tier runs before the merge and the change gets one independent review.

## What moves

The 16 methods from `drivingLessonsAvailable` (line 538) to `getDriveLessonGhost` (line 712), about 173 lines, move to
a new file, `src/lessons/drive-lesson-controller.js`, with the state they own: `driveLessonCourse`,
`driveLessonCourses`, `driveLessonMarkers`, `driveLessonMessage`, `driveLessonBriefing`, `driveLessonBoardOpen`,
`driveLessonRadioText`, `_driveLessonUi`, `_driveLessonPreparing`, `_driveLessonVoice`, `_driveLessonRadioEpoch`,
`_driveLessonRadioChain` and `_driveLessonRadioQueue`.

## The boundary, settled

1. **Build it the way APP-SPLIT-BOWL did.** `createDriveLessonController(host)`, no import of `src/app.js`, one named
   `host` object built in one place, getters for anything `App` reassigns. Read that card's merged controller first and
   use the same shape and the same host member names where the two need the same thing.
2. **Every name other code uses stays on `App`.** The methods stay as one-line calls into the controller:
   `drivingLessonsAvailable`, `driveLessonProps`, `driveLessonBoardProps`, `openDrivingLessons`, `startLesson`,
   `nextLessonAttempt`, `chooseLessonStep`, `lessonEscape`, `lessonRunKey`, `leaveLesson`, `retryLessonSave`,
   `playDriveLessonCue`, `getDriveLessonGhost`, `_driveLessonEvent`, `_clearDriveLesson` and `_sayDriveLesson`.
3. **State that others read stays readable on `App`.** Other files in `src/` read `driveLessonMessage`,
   `driveLessonBoardOpen`, `driveLessonCourse`, `driveLessonCourses`, `driveLessonRadioText` and
   `_driveLessonPreparing`. Tests read or set `driveLessonBriefing` (5 files), `_driveLessonUi` (4),
   `driveLessonMessage` (4), `driveLessonCourse` (3), `driveLessonMarkers`, `driveLessonBoardOpen`,
   `driveLessonRadioText` and `_driveLessonPreparing`. `App` gets a property of the same name for each, with a getter
   and a setter that go to the controller, so no reader changes.
4. **`startLesson` stays `async` and resolves at the same moment** with the same value. `_driveLessonPreparing` is the
   same promise tests wait on today.
5. **The story and helipad hooks stay in `App`:** `_storyLessonPass`, `_storyLessonSaid`, `_heliLessonAt`,
   `_heliLessonPromise` and `lessonHere`. They belong to the Story and the helicopter, they call the controller through
   the names in point 2, and the Story's own card comes later, once Night 1 has settled.
6. **The radio keeps its timing.** The lesson radio's queue, chain and epoch move together, in one piece, so a line
   that was cancelled by a newer one today is cancelled the same way.

## Acceptance

- The replay fingerprints and the world signatures are unchanged.
- No assertion changes anywhere. A test that fails is a fault in the move, not a test to edit.
- `src/app.js` is at least 110 lines shorter; the change note gives the line count before and after.
- `src/lessons/drive-lesson-controller.js` does not import `src/app.js`, and no other mode's private member is named
  in it.

**Checks:** every suite and scenario that names what moved
(`git grep -l -E "[Ll]esson" -- tools`), which includes `test-drive-lesson-run`, `test-drive-lesson-helipad`,
`test-drive-lesson-crash`, `test-drive-lessons-view-2`, `test-lessons-v2-view` and `test-story-hooks`; the lane tier
once (`node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`); `npm run build`. For Claude to run:
`test-drive-through`, and the scenarios `drive-lesson-run`, `drive-lessons-view-2`, `lessons-v2-view` and
`story-kogane`. `src/app.js` is a shared file, so the night after the merge is a full one (rule 13). Adds no game
event, so no sound cue.

**Removed:** the 16 method bodies and the 13 state fields in `src/app.js`, replaced by the controller in this change.

**Where the design lives after the card:** one line in `docs/ARCHITECTURE.md`, "Ownership" table, beside the Bowl
controller's.

## Claude answers
