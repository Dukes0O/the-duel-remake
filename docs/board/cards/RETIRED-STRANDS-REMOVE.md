# RETIRED-STRANDS-REMOVE

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026, on the older story cards written for the town screen: they do not support a web of storylines
that leaves the player free to explore, build and fight, and he does not want to overbuild. Drop them and keep each
strand's idea. Their cards left the board the same day. This card removes what only those strands used: finding S5 of
`docs/board/audits/retired-methods.md`, and the Ships script that finding S2 found inside `src/story/ember-lines.js`.

## Goes

- `src/story/board-lines.js`, `rail-lines.js` and `sea-lines.js`, the Ships in the Sand script inside
  `src/story/ember-lines.js` (no game file reads it; the rest of that file stays), and the suites and scenes that test
  or show only these.
- The data rows only these strands read (`SHIPS_WORK`, `SEA_WORK`, `RAIL_WORK`, `PEACE_JOBS` and any like them under
  `src/town/content/` or `src/world/jobs/`), and any switch only they use.
- The models made only for these strands (the rail, sea and peace sets, about 21 MB; the audit lists them under
  "Checked" for vehicles), with their Blender scripts and look sheets, when no current file loads them.
- The story pages `docs/story/the-notice-board.md`, `there-is-no-2-15.md`, `the-sea-works.md`, `ships-in-the-sand.md`
  and `the-polite-letter.md`, once each strand's idea is one paragraph in `docs/story/strands-set-aside.md`: who is in
  it, the trouble, its best moment, and what it would need from today's game. A strand that comes back is written fresh
  as a choice story in the open Scablands from that paragraph.

## Stays

- The Far Side: `docs/story/the-far-side.md`, `src/story/far-lines.js`, `src/world/jobs/far-side.js`, the `far-jobs` and
  `far-rain` switches, `FAR-REGION` and `FAR-RAIN`. Its green land may become the forest Kyle described on 8 December
  (timber for Home Ground), and it is decided with that.
- The Iron Mule (`docs/story/iron-mule.md` and its work) is current. Anything it reads from the railway strand moves into
  the Mule's own files with no value changed.
- Every save reader (finding K1): a save key a deleted strand could have written stays readable.
- The Water Road and the Kogane Invitation (K2), and `TOWN-STORE-RESTORE`, which waits for Kyle.

## How

Before deleting a file, find every file that names it (`git grep`), including `tools/run-tests.mjs`,
`tools/run-browser-scenarios.mjs`, the switch file and the asset lists. A file that a current game path reaches stays,
and the change note names it with the path that reaches it. Nothing on the land moves, and no world signature is made
again.

## Checks

The four guards; every suite that named a deleted file (deleted with it, or still passing); `test-board`,
`test-repo-hygiene`, `test-feature-flags` and `test-preview-launcher` when a switch goes; the asset checks that list
models; `npm run build`.
