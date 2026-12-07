# FOOT-BOXES-ASIDE

**What changed.** On foot, nothing but the aiming mark and the health bars over people stands in the middle of the view
(Kyle, 7 December 2026). `src/combat-hud.js` groups the boxes in two columns: the way column at the right edge under
the map key (the lamp bar, the story's routes, then YOUR CAR, each row with its turning arrow) and the hands column in
the lower right corner (the prompt such as "HOLD FIRE TO BURN", then the equipment panel). `src/combat-hud.css` places
them; the reward toast stands above the hands column on foot; both columns go while the big map is open. The lamp bar
loses the prompt's class, so `.combat-foot-action` names the prompt alone.

**Checks.** On the branch with integration `3493c47a5` merged in: the lane tier, 189 suites passed and none failed
(it left seven heavy suites to the night); test-combat-hud (16 passed) and test-night-2 passed again after the last
change; `npm run build` passed. Browser scenarios at 1280 by 720 with memory-only saves: story-night-2 and
look-night-2-fight (the pictures in `docs/board/looks/foot-boxes-aside/`), onfoot-hints, everburn-job2,
look-night-1-lamp, first-person-gear, onfoot-rpg-wrench, open-forge-shed, people-stand, story-day-4,
onfoot-controls-camera and open-home-ground passed. night-1-look failed on its door picture (door 0 pixels, cart 0
pixels at 40 m), the failure the night check of 7 December found before this change and card QA-NIGHT-1-LOOK-DOOR
holds; its route-row check, which runs earlier in the scenario, passed. One independent review found no fault; from
its note that a long lamp name could outgrow the 240-pixel column, the lamp bar's words now end in an ellipsis.

**Design kept.** `docs/ARCHITECTURE.md`, "Where things stand on the screen". BOXES-ASIDE-ALL carries the same places
to the car, the helicopter, the Deep and the Scablands.

**Changed assertions.** `tools/test-night-2.mjs`: the two CSS checks that pinned the route rows at 64 and 108 px under
the aiming point now check that both routes are rows of the way column, that the column stands at the right edge, and
that no on-foot row or panel is centred; the two checks that the rows dropped an inline bottom edge are gone, because
no row has an inline place now. `night-1-look`: the route rows must stand clear of the middle half of the view at the
right edge (was: in the lower half). `open-home-ground`: the hammer bar must not cover the car row (was: above it).
Nothing is loosened: each check now states where the rows are, which the old ones also did.

**Removed.** `BRAND_RULE.footMarkerBottomPixels`, `lampProgressTopPixels` and `lampProgressWidthPixels`, and the inline
`bottom`, `top`, `width` and `display` the HUD wrote on the route rows and the lamp bar.
