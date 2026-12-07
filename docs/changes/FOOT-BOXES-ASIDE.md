# FOOT-BOXES-ASIDE

**What changed.** On foot, nothing but the aiming mark and the health bars over people stands in the middle of the view
(Kyle, 7 December 2026). `src/combat-hud.js` groups the boxes in two columns: the way column at the right edge under
the map key (the lamp bar, the story's routes, then YOUR CAR, each row with its turning arrow) and the hands column in
the lower right corner (the prompt such as "HOLD FIRE TO BURN", then the equipment panel). `src/combat-hud.css` places
them; the reward toast stands above the hands column on foot; both columns go while the big map is open. The lamp bar
loses the prompt's class, so `.combat-foot-action` names the prompt alone.

**Checks.** To be filled at the build: test-combat-hud, test-night-2, the four guards, the lane tier, the build, and
the scenarios look-night-2-fight, story-night-2, night-1-look, open-home-ground, onfoot-hints, everburn-job2,
look-night-1-lamp.

**Changed assertions.** `tools/test-night-2.mjs`: the two CSS checks that pinned the route rows at 64 and 108 px under
the aiming point now check that both routes are rows of the way column, that the column stands at the right edge, and
that no on-foot row or panel is centred; the two checks that the rows dropped an inline bottom edge are gone, because
no row has an inline place now. `night-1-look`: the route rows must stand clear of the middle half of the view at the
right edge (was: in the lower half). `open-home-ground`: the hammer bar must not cover the car row (was: above it).
Nothing is loosened: each check now states where the rows are, which the old ones also did.

**Removed.** `BRAND_RULE.footMarkerBottomPixels`, `lampProgressTopPixels` and `lampProgressWidthPixels`, and the inline
`bottom`, `top`, `width` and `display` the HUD wrote on the route rows and the lamp bar.
