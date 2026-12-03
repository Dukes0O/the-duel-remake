# WALL-ASKS
Round 2 of PR 148: kept menus put named talk first; Leave preserves access to doors. The people adapter proves Spanner (93, 27), Dunk at dusk and Sump at noon.
Home raids read and consume town food, early raids and diversion only at the current town version. Old town bytes wait for entry.
Every older record with trade now persists only basket transfers, survives save/load, returns goods home and migrates once on entry without taking goods twice.
Exception: v1 has no trade; round 1's session reservation remains, so a pre-entry reload forgets that pack. See questions/WALL-ASKS.md.
Spanner asks likes, then seen-a-hen, then offers the hen. Open asks repeat authored words beside their answers; said ids stay unique. No page line changed.
Career backup fixtures loop from 1 to WALL_TOWN_SAVE_VERSION, excluding current. The look script chooses Talk before Spanner's questions and Dunk's chair.
Before cures: shared menus failed for all three people; old raid-food and diversion changed bytes; v3 packing was not saved and old arrival did not return goods; hen order and reopened ask words failed.
After cures: test-under-the-wall passed (104 walks, 8 hatch climbs), including the round 1 entry cases and every packable good across old trade versions.
Changed assertions: packed outing's home eggs 2 to 0 and scrap 2 to 0 (goods now transfer immediately); old-record equality excludes only basket, with an added exact basket assertion. Entry coverage expands to every old version; Spanner's reward path now asks the hen question first. Nothing loosened; no fingerprints changed.
On c43d70acf: the four guards passed once (84.25 s); all 21 additional suites passed, with test-p4-audio rerun outside the sandbox so FFmpeg was visible; npm run build passed. All 55 look page scripts parse. Added registry save/load checks, test-board (570) and test-repo-hygiene pass. Claude runs the browser look and reviews this save fix before merge.
Round 1's townLugRecognition hook, authored content, ask rewards and cues are retained. Full people-part checks include Dunk at dusk; browser cannot run in this lane.
**Removed** The v3-only unsaved basket reservation and the competing kept-versus-talk interaction; round 1 removed unconditional fallback greetings.
