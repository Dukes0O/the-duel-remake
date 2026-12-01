# Ratchet, round 2: builder review, 30 November 2026

Sheet: [round-2.jpg](round-2.jpg), 481,219 bytes. Claude's art verdict is pending; `under-the-wall` stays in dev.
The sheet includes every district and the rim, in Performance and High, day, dusk and night, with round 1 beside them.
The Gate Yard and Rows cameras were widened after the baseline; those two columns are not matched-cost comparisons.
The other six cameras match. The browser passed with memory-only saves, no console issues and eight parked cars
(the player car plus seven drawing-only copies). Night uses the existing look-stand light ratios; no frame timing.

Three quarry faces and ledges replace the smooth band. Roof wings and falling eaves, lapped sheets and rust runs
break up the buildings. Bus fronts have windscreens, lamps and grilles, with awnings, drums, tarps and stovepipes.
Door sizes, paint and angles vary; the porch and Whistler mount remain visible. The Flat Tyre and three homes have
warm windows, with two fire barrels and bone-attached guard lamps. Bell lamps remain unlit. All changes are drawing only.
The PEOPLE lane supplies guard placement; lamps read the town's drawing phase, or an explicit phase in an art stand.

Eight-car daylight colour-pass cost (shadows disabled only for counting), identical in both quality settings:

| Matched view | Whole scene draws R1 / R2 | Town draws R1 / R2 | Whole scene triangles R1 / R2 |
| --- | --- | --- | --- |
| Rim | 566 / 566 | 11 / 11 | 959,181 / 996,335 |
| Bonnet Street | 490 / 490 | 11 / 11 | 857,559 / 894,713 |
| Stores | 72 / 72 | 10 / 10 | 237,444 / 274,598 |
| Works | 58 / 58 | 11 / 11 | 331,233 / 368,387 |
| Quarry | 39 / 39 | 10 / 10 | 199,760 / 236,914 |
| Ledge | 28 / 28 | 9 / 9 | 214,983 / 250,961 |

The town's night windows and two flame batches add three draws where visible, two from the Ledge.
The guard lamp adds one draw per dressed guard; actual loaded Guard, Chain and Dunk rigs were checked separately.
The night bounce is a material uniform, not another draw. The sheet has no PEOPLE-lane actors.

Builder's provisional scores: resemblance 3/5, readability 3/5, grounding 4/5, consistency 3/5; frame cost unscored.
Five remaining gaps for Claude: quarry strata and drill cuts are too regular; roof pitches are restrained by existing
walks; buses still need richer cab curvature; the Stores remain a broad flat mass; unlit districts lose detail at night.
This is a second look round, not a photorealism or release verdict.

Independent review: 279 side-opening rays clear; 27 hatch rays see only original ladder rungs below the roof.
The review found two roof-wing/bridge overlaps; clipping those bays fixed all 5,577 probes over climbs and bridges.
Actual GLB checks confirmed lamp pose following, night toggling and shared-asset-safe disposal. Existing material hooks
remain intact and bounce is zero by day. No assertions, world signatures, collision records, rules or saves changed.

Photographs below are real, resized only, and remain under their stated licences. The fictional town is not a
reconstruction. The reclaimed glass house is a panel-construction reference, not a forty-one-door-house match.

- Quarry: [Terraces on northern face of Taffs Well Quarry (geograph 6799241).jpg](https://commons.wikimedia.org/wiki/File:Terraces_on_northern_face_of_Taffs_Well_Quarry_%28geograph_6799241%29.jpg), Gareth James, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Works: [Corrugated Iron Workshop Gledfield - geograph.org.uk - 724207.jpg](https://commons.wikimedia.org/wiki/File:Corrugated_Iron_Workshop_Gledfield_-_geograph.org.uk_-_724207.jpg), Peter Gamble, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Bus: [Nambassa 1981. House-bus.jpg](https://commons.wikimedia.org/wiki/File:Nambassa_1981._House-bus.jpg), [Nambassa Trust and Peter Terry](https://www.nambassa.com/), [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/).
- Market: [ASC Leiden - F. van der Kraaij Collection - 19 - 055 - Shoppers near market stalls with corrugated iron roofs - Joe Bar market, Old Road, Monrovia, Liberia, 1976 or 1977.tiff](https://commons.wikimedia.org/wiki/File:ASC_Leiden_-_F._van_der_Kraaij_Collection_-_19_-_055_-_Shoppers_near_market_stalls_with_corrugated_iron_roofs_-_Joe_Bar_market%2C_Old_Road%2C_Monrovia%2C_Liberia%2C_1976_or_1977.tiff), Fred P. M. van der Kraaij / ASC Leiden, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Gate: [Entrance to Scrapyard, Wybeck Road, Scunthorpe - geograph.org.uk - 1921863.jpg](https://commons.wikimedia.org/wiki/File:Entrance_to_Scrapyard%2C_Wybeck_Road%2C_Scunthorpe_-_geograph.org.uk_-_1921863.jpg), Jonathan Thacker, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Shack: [Christiania, glass house, february 2009 (4415670931).jpg](https://commons.wikimedia.org/wiki/File:Christiania%2C_glass_house%2C_february_2009_%284415670931%29.jpg), seier+seier, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).

Recipe: `tools/art/wall-town-sheet.py`. Raw captures are disposable; the sheet and this verdict record remain.

## Claude's verdict, 30 November 2026

Better, not passed; merged behind `under-the-wall`. Round 3 is `WALL-TOWN-LOOK-3`.

- **Better:** every district has a photograph of its own kind; the Gate Yard's fire barrels and the street's lights
  read at dusk and night; washing in the Rows; the Hook stands over the Works; the House of Doors reads as doors. The
  draw counts did not rise.
- **The quarry wall** is a flat surface with stripes painted on it. The photograph's benches are steps you could stand
  on, with broken lips, shadow under each, and scree fans at the foot. They need to be shapes, not a texture.
- **The Stores and most of the Works** are still plain boxes: blue walls with no roof line, no gaps, no door frames.
- **The bus homes** still read as a box with a wheel. The cab end, the windscreen and a row of windows make a bus.
- **At night** the Gate Yard and the street have light; the Rows, the Works, the Stores and the Ledge are black.
  A window or two lit in the Rows, Dunk's lamp at the armoury chair, and a lit window in the House of Doors at dusk
  would make it a town in the dark.
