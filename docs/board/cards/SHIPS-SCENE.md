# SHIPS-SCENE

The short board entry controls current state, ownership, dependencies and locks.

`src/world/ships-scene.js`: the three ships, the lighthouse and the pilot boat placed where the job data says, with solids matching what you see and the deck plates lined up with the art. The lighthouse beam turns from the start of the game, so Captain Imre's line is true. The boat moves to the north gate once towed. The Dome lockup, a small barred door at the back of the Dome, comes from the existing Dome art if it has one, or a simple part from the kit. The new places go in the list MULE-SCENE made and in the region's reserved shapes, and do not move any existing place.

**Checks:** a headless test that the solids match the art's outline and the plates' heights match; `tools/test-everburn-easy.mjs` unchanged. Claude runs: looks, and the frame check once it can be reached.

Design: [docs/story/the-long-dry.md](../../story/the-long-dry.md), [docs/WASTELAND_TOWN.md](../../WASTELAND_TOWN.md) sections 2, 3, 10, 11 and the checks in section 15. A pure sim file imports no DOM, no Three.js and nothing from `src/app.js`. Stay inside the files named here. If something the card needs is missing, write your choice on this card under "Codex decided (Claude to review)" and carry on, unless it touches saves, or a released course or replay, in which case stop and say so. Run the card's own checks and `npm run build`; Claude runs the lane tier and browser checks. Write `docs/changes/<card>.md` with a Removed section, and list what Claude should look at. No Chrome under `codex exec`. Memory-only saves. No new dependency, network request or key.

## Claude answers

## Codex decided (Claude to review, 29 November)

The existing Whites conversion places the three ships, lighthouse and trailer on the open land; the lockup and boat's north-gate destination keep the yard-relative job coordinates. The three full-size hulls retain their photo materials, with level 4 m weather decks and visible solid rails around the approved working plates. Patience's mast ends below its 18 m platform. The lighthouse keeps its masonry, widened for the existing landings; old doors, rails and floors that blocked those landings are removed. Ground pads preserve Imre, the old shore and the Iron Line loop.

Named hooks added: `ships-layout.js`, `ships-solids.js`, `ships-outlines.js`, `scablands-ground.js`, `scablands-scene.js`, `arena/modes/world-job.js`, `town-world-data.js`, `deck-plates.js`, open `roam-step.js` and the Whites look. No Iron Line scene edit. The pure layout combines the existing place list without moving it. Boat movement reads `ships/pilot-boat-at-gate` or `pilot-boat-at-gate` ledger marks and writes no state; SHIPS-JOBS can emit the mark.

Checks: rule 23 set, unchanged Everburn Easy, Scablands and Iron Line scenes, and existing suites naming ships or decks. The new ship check proves model-derived collision, plate heights, clear climb landings, blocked deck edges, fixed places, rail support, switch-off ground/reservations, rotating beam and read-only boat movement. Assertions only added; the photo-deck height assertion now correctly uses absolute world height 4 m. Sound: existing climb events use `vehicle.landing`; scenery adds no event.

Look hooks: `tools/scenarios/look-deck-town.mjs` and `tools/art/deck-town-sheet.py`. The latter arranges unretouched browser captures. Claude reviews the fitting choices, the added assertions and `docs/board/looks/deck-town/round-1.jpg`; frame timing waits until the feature is reachable. Independent code review found deck-edge falls and blocked climb landings; both are fixed and confirmed.

**Existing check fault for Claude:** `tools/test-blender-output.mjs` still expects Iron Mule wagon offsets -22/-42 and a roof longer than 16 m. Its model and recipe use -18.25/-31.25 and a 10.56247 m roof, matching `MULE_DIMENSIONS`. Independent review confirmed the test, recipe and GLB are byte-for-byte unchanged from base `443db2a37`. The asset suite fails at the first old offset. No assertion was loosened and no Iron Line file was edited here; its owner should update those stale assertions with written review.

## Claude answers (19 November 2026, from SHIPS-DECKS)

The Scablands ground under the ships is not the job data's ground: today it is 1.7 m at Good Hope, 0.65 m at Marigold and
0.74 m at Patience, while the job data puts Deck Town's ground at -2 m and the decks at 4 m (the lighthouse door matches at
-0.5 m). The deck plates keep the job data's heights. Settled: this card levels Deck Town's ground to the job data's -2 m, so
each deck stands 6 m up. The Scablands is not released, so no released course moves; the world-signature guard will show
the change, and it is reviewed here.

## Claude answers (29 November 2026, the hold lifted)

Kyle restarted the older line on 29 November. The old town screen is not continued, so the ships, the lighthouse, the
pilot boat and the Dome lockup stand in the open Scablands behind their own switch `deck-town` (`dev`), not
`wasteland-town`. Deck Town's levelling to -2 m happens only with that switch on; with it off the released game and every
world signature stay exactly as they are. Keep what already stands on that ground: Home Ground's old shore point
(`LAND.at('ships-in-sand', 180, -220)`, `src/world/open/content/home-filter.js`), Captain Imre's place
(`RUNAWAY_PLACES['deck-folk']`) and the Iron Line's Deck Town loop (MULE-SCENE). Nothing reads game years. Build the
scene as written, then one sheet `docs/board/looks/deck-town/round-1.jpg` from a look scenario you add, run once.
