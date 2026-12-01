# Ratchet, round 3: builder review, 30 November 2026

Sheet: [round-3.jpg](round-3.jpg), 489,658 bytes. Claude's verdict is pending; `under-the-wall` remains in dev.
Every one of the eight views has its round-2 match beside it in Performance and High, day, dusk and night.
The old captures and credited photographs are cropped from the retained round-2 sheet; no captured scene is retouched.
New captures use the same cameras, memory-only saves and eight parked cars. Night retains the existing look ratios.

Three quarry steps now have wider shelves, broken lips, recessed faces, scree fans and fallen blocks. Face-based
texture projection replaces the stretched bands. The Stores gain lapped tin, posts, rails and gate leaves padlocked
back clear of the six-metre opening. The armoury has block courses, iron-door framing and open vent cheeks; the
Show Night container has corner castings, lock rods and parked door leaves. Roof edges and actual openings gain frames.
The buggy shed has a pitched entrance canopy and exposed trusses; its original flat roof remains the service deck.
**Claude must judge this roof tradeoff:** a fully pitched main shed roof is not demonstrated by this round.
Eight of twelve homes now have bus cabs, windscreens, side windows, curtains/boards, wheel arches and roof clutter.
The other four remain lean-tos/the den. Clutter and shoulders clear all plank routes, including Nan's roof link.

Dusk lights three Rows windows, one House of Doors window, the Flat Tyre and Dunk's fixed lamp beside his chair spot.
Dark leaves one Rows window and Dunk's lamp; Flat Tyre windows go out when the existing PEOPLE last-song clock expires.
All panes and the fixed bulb share the old single window draw. No new draw batch is added. The expanded window
bounds make that draw visible from the Ledge at dusk/night: **one added visible town draw there**, zero elsewhere. Point lights have no shadow maps. Bell-post lamps and figure dress are untouched.

Eight-car daylight colour-pass counts, shadows disabled only for counting; Performance and High agree.

| View | Scene draws R2 / R3 | Town draws R2 / R3 | Scene triangles R2 / R3 |
| --- | --- | --- | --- |
| rim | 566 / 566 | 11 / 11 | 996335 / 1008937 |
| bonnet-street | 490 / 490 | 11 / 11 | 894713 / 907315 |
| stores-gate | 72 / 72 | 10 / 10 | 274598 / 287200 |
| gate-yard | not recorded / 48 | not recorded / 10 | not recorded / 314848 |
| rows | not recorded / 485 | not recorded / 11 | not recorded / 873317 |
| works | 58 / 58 | 11 / 11 | 368387 / 380989 |
| quarry | 39 / 39 | 10 / 10 | 236914 / 249516 |
| ledge | 28 / 28 | 9 / 9 | 250961 / 263927 |

Round 2 retained no numeric baseline for Gate Yard or Rows; their new counts are reported without inventing one.
At dusk and early night, town draws are Rim/Street/Rows/Works 14, Stores/Gate/Quarry 13, Ledge 12.
R2 reported +3 lit draws in other views and +2 at Ledge; R3 is +3 in all eight views. No frame-time claim.
Final browser on `7b7051d72`: private port 42018, 48 captures, zero warnings/errors, memory-only saves.

Validation: the prescribed rule-23 filters are all covered and passing. The initial run on `cd156dd6f` reached nine
passes, then `test-review-evidence` could not locate ffmpeg and two suites were not run. On `7b7051d72`, the affected
checks and guards passed: replays, combat replays, world composition, unchanged under-the-wall and review evidence.
The installed imageio ffmpeg was supplied by environment variable only. The final build passed on `7b7051d72`.
The first browser launch closed before capture; a retry completed. Its images exposed buried facade panels, so a
corrected capture was necessary after fixing the wall-depth offsets and rock UVs. This is an explicit departure from
one look run, required to avoid submitting known bad captures. No test assertions or world signatures changed.
The ground check passed 104 production walks, eight hatch climbs, 15 rooms and exact off-state behavior.
Replay checks retain 306 race checks and 12 combat checks; world composition retains 65 exact checks across 32 events.
Independent review: the new buses' roof-clutter fault was fixed; 3,659 clearance probes passed, plus 279 side-opening
and 27 hatch probes with no new blockage. Corrected daylight captures show exposed glass and panels and real shelves.
A still does not prove temporal flicker is absent. No frame check (rule 9), no game event or new sound cue.

Builder's provisional scores: resemblance 3.5/5, readability 4/5, grounding 4/5, consistency 3.5/5; frame cost unscored.
Five gaps for Claude: the quarry remains faceted/repetitive; the shed's main deck is flat; bus shells are still broad
rectangles behind the cabs; some roof lines remain shallow; the Works and Stores have sparse light beyond Dunk's lamp.
This is a review candidate, not an art pass or release verdict.

Photographs below are real, resized only, and remain under their stated licences. The fictional town is not a
reconstruction. The reclaimed glass house is a panel-construction reference, not a forty-one-door-house match.

- Quarry: [Terraces on northern face of Taffs Well Quarry (geograph 6799241).jpg](https://commons.wikimedia.org/wiki/File:Terraces_on_northern_face_of_Taffs_Well_Quarry_%28geograph_6799241%29.jpg), Gareth James, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Works: [Corrugated Iron Workshop Gledfield - geograph.org.uk - 724207.jpg](https://commons.wikimedia.org/wiki/File:Corrugated_Iron_Workshop_Gledfield_-_geograph.org.uk_-_724207.jpg), Peter Gamble, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Bus: [Nambassa 1981. House-bus.jpg](https://commons.wikimedia.org/wiki/File:Nambassa_1981._House-bus.jpg), [Nambassa Trust and Peter Terry](https://www.nambassa.com/), [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/).
- Market: [ASC Leiden - F. van der Kraaij Collection - 19 - 055 - Shoppers near market stalls with corrugated iron roofs - Joe Bar market, Old Road, Monrovia, Liberia, 1976 or 1977.tiff](https://commons.wikimedia.org/wiki/File:ASC_Leiden_-_F._van_der_Kraaij_Collection_-_19_-_055_-_Shoppers_near_market_stalls_with_corrugated_iron_roofs_-_Joe_Bar_market%2C_Old_Road%2C_Monrovia%2C_Liberia%2C_1976_or_1977.tiff), Fred P. M. van der Kraaij / ASC Leiden, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Gate: [Entrance to Scrapyard, Wybeck Road, Scunthorpe - geograph.org.uk - 1921863.jpg](https://commons.wikimedia.org/wiki/File:Entrance_to_Scrapyard%2C_Wybeck_Road%2C_Scunthorpe_-_geograph.org.uk_-_1921863.jpg), Jonathan Thacker, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Shack: [Christiania, glass house, february 2009 (4415670931).jpg](https://commons.wikimedia.org/wiki/File:Christiania%2C_glass_house%2C_february_2009_%284415670931%29.jpg), seier+seier, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).

Recipe: `python tools/art/wall-town-sheet.py --round 3`. Raw captures and generated builds are disposable.
The sheet and this review remain; status and board are handed to Claude. No push, merge, release or Cockpit write.

## Claude's verdict, 30 November 2026

Passed for slice 1. Ratchet now reads as a gritty town to walk into: the quarry walls are cut rock with blocks and
benches; the Rows' buses read as buses, with windows, wheels and stovepipes, and a window lights at dusk; the Works have
pitched roofs, lean-tos and ladders; the Stores have their gate frame; the draw counts did not rise. The Works and the
Stores stay dark at night, which is right: the Works are empty after dusk and only Dunk sits by the Stores. Left for a
later polish: the buggy shed's flat main roof under its new canopy, and the bigger buildings seen from the rim. Claude's
drive of slice 1 comes next, then Kyle and Gratian try it.
