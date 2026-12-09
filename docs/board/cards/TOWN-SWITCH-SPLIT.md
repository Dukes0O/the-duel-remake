# TOWN-SWITCH-SPLIT

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Finding T2. The ended town screen's switch still decides about 20 places in current work. Claude settles each
part's switch in writing first.

**Checks:** the lane tier for the changed files (some are released), `test-feature-flags`, the scenes for each
part, and the build.

## Settled before code (Claude, 8 December 2026)

| Part | Switch before | Switch after | Why |
| --- | --- | --- | --- |
| The neighbours' save points in the open land (five stops) | `wasteland-town` | `story-choices` | The stops belong to the story's land and its neighbours. |
| Ground tunnels on a course | `wasteland-town` | `the-dig` | Only the boring work and its trial open tunnels. Day 3's mesa tunnel keeps its own story switches. |
| Dust nights | `wasteland-town` | `deck-town` | The only steps with that weather are Deck Town's. |
| Wasteland paints in the garage | `wasteland-town` | `wasteland-paints` (new, `dev`) | No current work uses the paints but the garage, so they get their own switch. |
| The Dig's road machines, plant and rock heap, and the yard's list of them | `wasteland-town` | `the-dig` | They are the Dig's own machines. |
| The drawing of the flatbed Tin Town lends an exiled player | `wasteland-town` or Home Ground | also the exile's loan (`people-harm`) | The exile starts that truck, so the view draws it. |

**Keeps `wasteland-town`, because only the town screen reaches it** (`TOWN-SCREEN-REMOVE` takes it with the screen): the
outposts, Mrs Vane's things, their solids, people and walk data on a town drive (a drive is the only thing that lays
them out); the town drive, flight and jobs and their trucks, wrecks and sounds; the work vehicle a town job names; THE
TOWN on the yard; and collecting a car from the town's Workshop.

**Found while settling:** the open land draws no outpost building except Dot's Diner in the later chapters. The other
four stops stand at their places on the roads with only what the land already draws there. `SAVE-POINTS-PLAY` judges
that by hand before `save-points` goes on.

**Switch names after the split:** `wasteland-paints` is new, `dev`, and goes in `start-preview.bat`'s `PREVIEW_FLAGS` beside
the others (`test-preview-launcher` checks that). The garage's option `wastelandTownEnabled` in `paint-presets.js` becomes
`wastelandPaintsEnabled`. `feature-flags.js` stops saying "The Wasteland town and its shop finishes are still in
development"; the town switch now names only the town screen. Every switch named above is `dev` and already in the
Preview's list, so nothing the released game shows changes.
