# NIGHT-5-SCREENS, look sheet round 1 (`round-1.jpg`)

Honest read, by Claude (cloud line "Night 5 mends"), 9 December 2026. Pictures are from a QA bundle built from this branch, 1280 x 720, memory-only saves,
`story-night-5` driven by the game's own steps (case "four" for the gate, car and walk; case "none" for the cold town).

**Plain.**
- *Item 1.* At the gate the EMBERS chip sits under the logo (right tile of row 1), not on it. In the car and on foot the same count is one small plate in the
  same corner, under the logo and clear of the lap map. DOM rects from the run: the plate is at left 42, top 72; the wordmark ends above it.
- *Item 2.* The car step's caption is one line (rect 20 to 60 px) and the mirror starts at 90 px. Before, the caption was three lines and reached the mirror.
- *Item 3.* The far walk (2.7 km from the car) has no "YOUR CAR" pill. Before it showed "2785 m". The pill is hidden above 300 m in every chapter.
- *Item 4.* "Shared fire" and "The cold town" are pinned at the top of the screen, above the page and the picture. Neither lies across the people or the fire.

**Weak or not shown.**
- The "before" gate picture was taken without the page panels, so it does not show the logo. It cannot show the old overlap; the overlap is on
  FIRST-CUT-PLAY's `round-3.jpg`, tile 3. The "after" picture does show the logo and the chip.
- Item 5 (actions first at the gate) is not in a picture: the pictured gate moment is a spoken line, not the choice list. It is held by
  `tools/test-night-5.mjs` (eight options, kinds say, then ask; other scenes keep asks first). A hand drive should look at the list once.
- On both ending cards the paper panel is drawn across the middle of the picture (the Day 3 look, unchanged), so on the cold town it still covers
  the hearth. The name is out of the way; the panel is not this card's change.
- The kiln-bank case reads 30 embers and 30 nights on its card, which is the settled "A cold night" count, not a fault here.
- The hand drive and the full `story-night-5` scenario cannot finish in this container (about 1.4 frames a second), so both are owed on the laptop.

## Look judge's verdict

Look judge, 9 December 2026: The EMBERS plate now sits in one place under the logo, clear of the lap map and the heading (4/5). The car step's caption is one line and the mirror is clear (5/5). The far walk has no "YOUR CAR" pill at 2.7 km (5/5). The ending's name is pinned above the picture as the card asked, but as a small chip, while the generic "What people remember" is the headline, so a player cannot tell at a glance which ending they reached (2/5). The paper panel still covers the middle of both ending pictures, and on "Shared fire" no fire can be seen at all: the picture shows an empty plain and one figure under the panel (2/5). Merge, and the card closes, because items 1 to 4 are done as written. One new card for the Night 5 mends line: make the ending's name the page's title, and move or shrink the panel so each ending's picture (the shared fire, the cold hearth) shows whole. When this merges beside NIGHT-5-COLD-ENDING round 5, check that the cold town card keeps round 5's lower, wider camera, which puts the hearth under the panel.

Look judge Argus, 9 December 2026: round 1 passes and the card closes. The EMBERS plate, the one-line caption and the hidden car pill are all right. One new card for the ending pages
is on the board: `NIGHT-5-ENDING-PAGES` (the ending's name as the page's title; the paper panel off the middle of every ending picture).
