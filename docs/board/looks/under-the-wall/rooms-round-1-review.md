# Ratchet rooms, round 1: builder review

All fifteen rooms now carry the objects in the story's Inside column. Existing tubs, six buggy frames, tyre stacks
and three loft cots are retained and named. New contents include the tag slate and key, bonnet desks, road map,
bar stock, salvage shelves, laundry baskets, stove and soup, chalk tower, tools and aprons, weapons, forty fireworks
in ten stacks, cart and glass, camp-marked crates, books and the scrap box. Floors have boards or concrete.

The look reuses the town's materials and photographed wreck kit. No runtime asset or dependency was added.
`Ratchet.userData.roomThings` maps stable `ratchet/<room>/<thing>` names to bounds and merged triangle ranges.
The same names are look-only Object3D handles. No rule reads them. The ground, solids, openings and saves are unchanged.
No new game event or sound cue. The feature remains behind `under-the-wall`.

The sheet pairs unretouched before/final captures at each production room camera with real photographs where useful.
It also shows the loft's three cots. Performance, daylight, eight drawn cars (one player and seven parked visual
copies), memory-only saves. Final browser: `ff97eeba6`, private port 15002, 16 captures, zero warnings or page errors.
One extra corrected capture was needed: extending the old three-room scenario exposed the loft road and balcony
inside the tyre-shop camera. Both drawings now follow that room's near-wall cutaway; their walking supports stay.
The original sandbox browser launch closed early; its approved retry passed. No world signature was regenerated.

Color-pass town draws, with shadow maps disabled for the count, before / after:

| Room | Before | After |
| --- | ---: | ---: |
| Chain's hut | 10 | 10 |
| Sump's shack | 10 | 10 |
| Flat Tyre | 11 | 11 |
| Magpie's shed | 10 | 11 |
| Wash-house | 10 | 11 |
| Nan's bus | 10 | 11 |
| Rattlings' den | 10 | 11 |
| Buggy line | 11 | 11 |
| Tyre shop | 11 | 11 |
| Tappet's office | 11 | 11 |
| Armoury | 11 | 11 |
| Show Night box | 11 | 11 |
| Loot store | 11 | 11 |
| Counting house | 12 | 12 |
| House of Doors | 12 | 12 |

The four extra draws come from the reused photographed-salvage batch becoming visible in more views. The batch
count itself stays at twelve. Town color-pass triangles range from 113,920–157,371 before to 167,008–208,900 after;
the photo batch's expanded bounds explain part of that change. No frame-time claim or frame check (rule 9).

Builder's provisional scores: resemblance 3/5, readability 4/5, grounding 3/5, consistency 4/5; frame cost unscored.
Five gaps for Claude: the old ground/rubble overlap in Sump's shack; simple retained loft cots; repeated crate wear;
sparse shelves in Magpie's shed; the generic workshop photographs support construction, not a matching interior.
The Sump overlap is present in the before capture and comes from outside this card's files. Its loose rocks match
the old Rats' Nest wall-foot rubble; the broad tan face's exact source remains unconfirmed. The question file asks
for a separate slice. The three camp crate names use the existing camps, pending Claude's answer there.
This is a review candidate, not an art approval or release decision.

Photograph credits (resized only; retained construction photos extracted from the round-2 sheet):

- Bar: [Interior of an English pub](https://commons.wikimedia.org/wiki/File:Interior_of_an_English_pub.png), 55belgianbeerfan, [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- Crates: [Wooden crates, geograph 4351588](https://commons.wikimedia.org/wiki/File:Wooden_crates_-_geograph.org.uk_-_4351588.jpg), Evelyn Simak, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Stove: [PotbellyStove](https://commons.wikimedia.org/wiki/File:PotbellyStove.jpg), Ewlyahoocom, public domain.
- Washing: [Man doing his washing in a large metal tub, 1900–1910](https://commons.wikimedia.org/wiki/File:StateLibQld_2_159170_Man_doing_his_washing_in_a_large_metal_tub,_1900-1910.jpg), unknown photographer / John Oxley Library, State Library of Queensland, public domain.
- Works: [Corrugated Iron Workshop Gledfield](https://commons.wikimedia.org/wiki/File:Corrugated_Iron_Workshop_Gledfield_-_geograph.org.uk_-_724207.jpg), Peter Gamble, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- Doors: [Christiania, glass house](https://commons.wikimedia.org/wiki/File:Christiania%2C_glass_house%2C_february_2009_%284415670931%29.jpg), seier+seier, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Reclaimed-panel construction only.

Recipe: `python tools/art/wall-room-sheet.py --download`, then `python tools/art/wall-room-sheet.py` after the
baseline and final browser captures. Sheet: 495,589 bytes. Raw captures and downloads were recycled at handoff.
