# HUD-BOXES-OVERLAP-2 design

- Jump box: above speed, beside speed, or move standings? Pick: beside speed, max(18 px, 4vw) to its left, top aligned with the speedometer to leave the bottom weapon strip clear. The standings keep their right-hand column.
- Mouse hint: inside equipment, centre overlay, or first in the lower-right hands column? Pick: separate first child in the hands column, above action and equipment, with wrapping text and the existing gap. It stays clear of its sibling boxes.
- Remove unreachable SEEN model, DOM, styles and stepGlassSeen. Remove only tests that solely check these, recording original lines. Retain other furnace sight and pursuit rules.
- Checks: HUD suites, older affected suites via lane tier, four guards, build. Claude runs arena jump and onfoot-controls-camera scenes and pictures.

- Refinement: standings use right:4% and width:268px; speed uses right:35px and width:262px. A fixed 18 px gap can still overlap. Choose max(18px, 4vw), leaving at least 11 px horizontal clearance from the standings at every width while staying beside speed.
