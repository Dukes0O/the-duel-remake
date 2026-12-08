# RETIRED-STRANDS-REMOVE: change note

Kyle dropped the older strands on 8 December 2026. This change deletes what only those strands used and keeps each
strand's idea as one paragraph in `docs/story/strands-set-aside.md`. Nothing on the land moved and no world signature was
made again.

## What went

| What | Files | Lines | Bytes |
| --- | --- | --- | --- |
| Line files `board-lines.js`, `rail-lines.js`, `sea-lines.js` | 3 | 710 | 73,253 |
| The Ships in the Sand script inside `src/story/ember-lines.js` (the rest of that file stays) | 0 | 106 | 16,282 |
| Suites that tested only these scripts (`test-board-lines`, `test-rail-lines`, `test-sea-lines`, `test-ships-lines`) | 4 | 140 | 9,850 |
| Story pages (Notice Board, There Is No 2:15, Sea Works, Ships in the Sand, Polite Letter) | 5 | 1,743 | 236,284 |
| Blender scripts for the sea, peace and railway-props models | 8 | 3,446 | 187,434 |
| Models: `sea-works`, `sea-camp`, `sea-magnet-big`, `sea-water-front`, `peace-props`, `peace-camp`, `peace-crane`, `rail-props` | 8 | | 16,955,868 |
| Look sheets `docs/board/looks/ww-art-peace` and `ww-art-sea` | 28 | 105 | 2,439,081 |
| Reference photos used only by the deleted scripts (sea, peace, railway props) | 86 | | 23,778,278 |

In total 142 files were deleted and about 43.7 MB left the repository. About 16.9 MB of that is models that nothing
loaded. The credit lists `tools/blender/references/scablands/CREDITS.md` and `town/CREDITS.md` lost the entries for the
deleted photos. The Blender output suite lost its entries for the deleted models and the checks that named the peace props.
`tools/test-town-view-art.mjs` no longer lists the three peace models as read "elsewhere". The `docs/ART_LINE.md` lesson on a
tank under a tied cloth lost its pointer to the deleted script, and the lesson stays.

The data rows named in the card (`SHIPS_WORK`, `SEA_WORK`, `RAIL_WORK`, `PEACE_JOBS`) were never in `src/`. They lived only in
the story pages and went with them. No switch was used only by these strands, so none was removed.

## What was added

- `docs/story/strands-set-aside.md`: the head paragraph, one paragraph for each of the five strands and one for the town
  screen's own jobs.
- `tools/fixtures/deck-jobs.mjs`: the six Ships in the Sand jobs as data, word for word from the deleted page (the helper
  rows `SHIPS_WORK` and the side job were left out). `test-deck-plates.mjs` and `test-job-vehicle.mjs` read it where they
  used to read the story page. Both suites test code a current game path reaches, so they stay at full strength. The one
  Big Mo loan line that `test-job-vehicle.mjs` needs is now written in that suite.
- Pointers: comments in `deck-plates.js`, `dust-night.js`, `job-vehicle.js`, `hold.js`, `people.js`, `far-lines.js` and
  `lights-on-the-whites.js`, and the docs that linked a deleted page (`the-long-dry.md`, `HOME_GROUND.md`,
  `WASTELAND_WORLD.md`, `under-the-wall.md`, two story threads, two people cards) now point at the new page or say the old page
  is in git. `docs/README.md` lists the new page.

## What stayed, and why

- **The Far Side** (page, `far-lines.js`, `far-side.js`, the `far-jobs` and `far-rain` switches): the card says so. Only a
  comment in `far-lines.js` that pointed at the deleted `rail-lines.js` changed.
- **Every save reader**, the Water Road, Kogane, Five Cold Nights, Under the Wall, Home Ground, the Iron Mule. The Iron Mule
  (`src/story/iron-lines.js`) read nothing from the railway strand, so nothing had to move.
- **Deck Town's scene** (`ships-layout.js`, `ships-scene.js`, `ships-solids.js`, `ships.glb`), reached from `main.js`,
  `world-job.js` and `town-world-data.js`.
- **`deck-plates.js`, `dust-night.js`, `dust-night-look.js`, `job-vehicle.js`**, reached from `world-job.js`, `onfoot.js`,
  `render3d.js` and `app.js`. They were written for the Ships strand but the open land and the other jobs use them.
- **`steps/hold.js`**, reached from `job-engine.js` and `world-hud.js`.
- **`the-whites-scene.js` and `rail/whites.glb`** with `rail-whites.py`: the open land draws the Whites.
- **`rail-trains.py`, `rail-trains.glb`, its references and the `ww-art-rail` look sheets.** The retired-methods audit (V1)
  says `rail-trains.py` stays as the worked example for plate work, wheels and lamps, and `ART_LINE.md` and
  `ASSET_PIPELINE.md` cite it. This is the one place the card (delete the rail set) and the audit (keep this recipe) differ;
  the model costs 4.0 MB and a later card can remove it if Kyle wants.
- **`mrs-vane.glb` and `sea-vane.py`**, the photo set `sea-mrs-vane-coat-*`, and `sea-old-gear.jpg` (the dam recipe reads it),
  and `peace-rock-untouched.jpg` (the Far Side recipe reads it). Mrs Vane is a person who stays in the game, and the audit's
  "sea set" lists only the four sea models. Nothing loads `mrs-vane.glb` today.
- **`crew-favours.glb`**: not in this card's list.
- **The town screen's own files** (`src/town/content/lines-act3.js`, `town-jobs.js`, `vane-letters.js` and the rest):
  separate cards remove the town screen, so they were not touched.

## Checks

Run from PowerShell on the card's branch with `integration/wasteland` merged (the output is in `.evidence/run1.txt` and
`.evidence/build.txt`, both deleted at the end).

- `node tools/run-tests.mjs --jobs 4 --keep-going` with the four guards (`core`, `test-replays`, `test-combat-replays`,
  `test-world-composition`), `test-board`, `test-repo-hygiene`, `test-feature-flags`, `test-preview-launcher`, and every suite
  that names a file or list this card changed: `test-deck-plates`, `test-job-vehicle`, `test-ember-*`, `test-everburn-*`,
  `test-field-battle`, `test-old-smoke`, `test-run-gas`, `test-run-gas-medium`, `test-story-talk*`, `test-town-view-art`,
  `test-blender-output`, `test-rail-region`, `test-rail-steps`, `test-far-*`, `test-town-jobs`, `test-lights*`,
  `test-people-*`, `test-ships-scene` and `test-art-intake`. **45 of 47 suites passed.**
- The two that did not finish are night-only suites that normally run in the idle night check:
  `test-everburn-easy` and `test-run-gas-medium`. Each plays all of its jobs at a child's pace and ran for 38 and 33 minutes.
  Both were stopped by hand, not failed: neither had printed a failure. Both only import `ember-lines.js`, whose Everburn
  lines are unchanged, and the quick `test-run-gas`, `test-ember-lines` and `test-everburn-line-audit` suites pass. The
  night check will run them on the merged result.
- `npm run build` passed.
- `test-deck-plates` and `test-job-vehicle` pass reading the new fixture file, with every assertion as it was.

