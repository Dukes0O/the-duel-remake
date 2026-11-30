# Deck Town: lamp and bulkhead lockup

29 November 2026. DECK-TOWN-LOOK-2. Builder review; Claude's art verdict is pending.

The stepped glass, small bulb, brass carriage and fixed guard now read as a lighthouse lamp. The lockup reads as cut ship plating: thin returns, exposed frames, rivets, rusty salvage, a chained hatch and a worn DOME stencil. Its padlock is small in the overview, and the dust on the glazing is subtle. Those are the remaining weak details. The three ships, masonry tower and pilot boat retain the previous round's shapes and materials.

The final row shows the same loaded Falcone F42 held aloft at settled dusk, with the real spotlight off and on. Its warm highlight is now clear. This is an optical comparison, not a driven jump: the scenario clones the loaded vehicle for two compositor captures and removes it afterwards. Any lit mesh crossing the rotating shaft receives the same light without a gameplay event. No new sound cue.

The lamp mechanism sits 1.2 m beyond the tower centre to keep the stair landing clear. Its drawn pedestal, guard, glazing bars and gallery rails contribute to the regenerated collision skin. All original climb and ship checks remain; the headless check also proves the new fittings block walking.

Final capture on code `31809440a`: private port 53377, memory-only saves, 18 browser screenshots plus two compositor captures, zero warnings or errors. The earlier fitting pass was inspected and improved before this capture. The sheet is 457,973 bytes. No frame check.

The first eight rows place round one's High views on the left and the new High views on the right. The old panels come from our retained round-one sheet. The remaining rows show new Performance details, dusk/boat checks and the airborne comparison. Full screenshot panels are scaled without retouching; only the old sheet's labels are excluded. The lamp camera aims at the shifted optic. No outside photographs are used.

Rebuild: `node tools/browser-harness.mjs scenario look-deck-town --output-dir .evidence/<date>/deck-town-look-2`, then `python tools/art/deck-town-sheet.py .evidence/<date>/deck-town-look-2 --round 2`.

Independent code review found an inward-facing stencil and missing solids on the lamp fittings. Both fixes were confirmed; no remaining concrete code fault was found. Existing assertions were retained, with new lens/light and collision assertions added for Claude's review.

The requested rule-23 command passed all 10 selected suites on code `31809440a`: core, replays, combat replays, world composition, Ships, Scablands, Iron Line, review evidence and both repository-hygiene suites. Race fingerprints (306 checks), combat fingerprints (12) and world signatures (65) are unchanged.

The production build passed on the same code in 3.04 s, with advisory chunk/import/plugin warnings only. The raw captures and generated builds were removed after review; the sheet and reproducible recipes remain.
