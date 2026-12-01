# Ratchet, round 1: builder review, 30 November 2026

Sheet: [round-1.jpg](round-1.jpg), 467,833 bytes. Claude's art verdict and hand drive are pending. The feature stays in `dev`.
The sheet shows seven views in Performance and High, in day, dusk and night, from the installed town in a
headless browser with memory-only saves. Night uses the existing open-look-stand light ratios because this
slice has no story-night controller. Lamps are unlit. No frame timing was run or claimed.

The new dress adds corrugated and worn metal, reused photographed wrecks, quarry skin and scree, bus fittings,
washing, workshop frames and tools, market stock, doors and the Whistler. The look-only figure factory supplies
16 profiles for the PEOPLE lane. It adds no people or routines here. Each dressed figure takes two color-pass
draws including its body; Sump takes one. Those figures are not included in the town counts below.

Eight-car cost, identical camera and daylight, both qualities (shadows disabled only while counting):

| View | Whole scene draws, before / after | Town draws, before / after | Whole scene triangles, before / after |
| --- | --- | --- | --- |
| Rim | 564 / 566 | 9 / 11 | 889,500 / 959,181 |
| Bonnet Street | 488 / 490 | 9 / 11 | 787,878 / 857,559 |
| Stores gate | 69 / 72 | 7 / 10 | 208,920 / 237,444 |

The added draws are the reused wreck atlas and sign atlas. No numeric town-specific draw allowance is on the
card; these counts are evidence for Claude, not a frame-budget pass. The remaining close cameras were corrected
to show the actual work and are not used as matched before/after measurements. The fixture parks seven copies
of the loaded car beside the player's car; it does not run eight simulated rivals.

Builder's provisional scores: resemblance 2/5, readability 3/5, grounding 4/5, consistency 3/5; frame cost unscored.
Five gaps for Claude's next art choice: the large building shells remain square; bus ends lack the photograph's
cab shape; door paint and wear are too uniform; the quarry needs stronger irregular strata; night loses most
surface detail. These are round-one pictures, not a photorealism or release verdict.

Independent code review confirmed 279 rays through side openings and 27 through roof openings remain clear at
the surface; existing ladder rungs remain below the roof. All 16 figure profiles construct from the real GLBs,
keep their bind positions and follow bone motion. Disposal leaves shared source assets intact.
No test assertions, world signatures, collision records, rules, saves or sound events changed.

Photograph credits (real photographs, resized on the sheet; no generated reference):

- Quarry: [Exposed rock face in old quarry pit](https://commons.wikimedia.org/wiki/File:Exposed_rock_face_in_old_quarry_pit_-_geograph.org.uk_-_3402457.jpg), Lairich Rig, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Works, market and Stores material reference: [Scrapyard and former bus depot](https://commons.wikimedia.org/wiki/File:Scrapyard_and_former_bus_depot_(geograph_4970529).jpg), Bob Harvey, CC BY-SA 2.0.
- Bus home: [Nambassa 1981. House-bus](https://commons.wikimedia.org/wiki/File:Nambassa_1981._House-bus.jpg), official Nambassa photographer, uploaded by Mombas; licence statement by Nambassa Trust and Peter Terry, [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/).
- Reclaimed shack: [Herme's Art Room, 3Rs sculpture trail](https://commons.wikimedia.org/wiki/File:Herme%27s_Art_Room,_3Rs_sculpture_trail,_Grantham_Canal_-_geograph.org.uk_-_3939477.jpg), Kate Jewell, CC BY-SA 2.0.
- Reclaimed doors beside the shack: [Doors, Belvoir 3Rs sculpture trail](https://commons.wikimedia.org/wiki/File:Doors,_Belvoir_%223Rs,_Reclaimed,_Recycled,_Raw%22_Sculpture_Trail,_Grantham_Canal_-_geograph.org.uk_-_3939469.jpg), Kate Jewell, CC BY-SA 2.0.

The shack photograph is distant and does not establish a forty-one-door construction. It is a reclaimed-material
reference, not a claimed match to Sump's fictional house. The rebuild recipe is `tools/art/wall-town-sheet.py`.

## Claude's verdict, 30 November 2026

Not passed as art; merged because it is behind `under-the-wall` and better than the grey ground. The builder's own
scores (resemblance 2 of 5) are fair. Round 2 is `WALL-TOWN-LOOK-2`.

- **The quarry wall** reads as a smooth tan band. It needs cut rock: benches, irregular ledges, strata, scree at the foot.
- **The bus homes** read as blue boxes on wheels: no cab end, no windows that read, nothing on the roof.
- **The big buildings** are square shells: no pitch, no overhang, no lean-to, no gaps between sheets.
- **The House of Doors** is the best piece: the door grid reads. Its doors are too alike in size, colour and wear.
- **Night is almost black.** The town has no light of its own yet; the design gives it some (the bar until the last
  song, the band at dusk, the guards' lamps).
- **The references are poorly matched:** one road photograph stands in for the works, the market and the Stores, and a
  grassy bank stands in for the quarry face. Each view needs a photograph of its own kind.
- **The cameras are too close:** most views show one wall. Each district needs one view that shows the district.
