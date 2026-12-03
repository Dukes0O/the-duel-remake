# CREW-BODY-TRUE

The short board entry controls current state, ownership, dependencies and locks.

**Held on 3 December 2026 until the verdict of `PEOPLE-TRIAL`.** Do not start this card. It would build bodies by the
recipe that the trial is testing ([the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 6). After
Kyle's verdict (`PEOPLE-TRIAL-VERDICT`), `PEOPLE-REBUILD` rewrites this card to the winning recipe or closes it.

**For Codex's cloud:** build on `codex/crew-body-true` from `origin/integration/wasteland` and open a pull request into
`integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser: list the
rebuild and the `crew-fighters` sheet under "For Claude to run".

Codex's card (Astra: figures). CREW-BODY-RECIPE merged on 3 December 2026 after four rounds (sheet and note
`docs/board/looks/crew/round-14.jpg` and `round-14-review.md`). An independent review cast rays at the merged models
against the embedded front masks in `tools/test-crew-fighters.mjs` and measured four small departures from the
photographs, none visible on the sheet but each a place where the body is not the photograph:

1. **A slit below the hand.** `crew-fighters.py` moved `bottom` from .74 to .76; where the hand rests on the hip, the
   view through below it is open (Cinder near, x -0.17, y 0.715 to 0.725; Dune far, x +-0.17, y 0.755 to 0.760). Rays
   inside the photograph that miss, in the hand band, rose from 0 to 7 to 13 to 35 on Nell, Jax, Odessa, Cinder and
   Dune. The contact grid stops above it (Cinder's lowest row 0.739).
2. **Thighs cut thin on the inside.** The leg air is widened by `radius=ceil(voxel/scale)` and points move one more
   pixel inward: Cinder's thigh gap at y 0.70 is 63 mm against the photograph's 44, Wren's at 0.60 is 114 against 96,
   Nell's at 0.75 is 30 against 18.
3. **The waist taper cuts photographed cloth.** `taper_trunk_waist` sits 28 mm inside the photograph on Tusk's right
   at 1.02 and 18 mm on Rook's left; misses inside the photograph in the waist band rose from 9 to 88 on Tusk. Taper
   only where the photograph shows air at the waist.
4. **Sleeves past the outline.** The +-4 mm sleeve correction puts Rook's arm up to 9.3 mm out into photographed air
   (21 rays, against 1 before). The outline check skips every arm vertex.

**The cure is the checks, both ways.** In `tools/test-crew-fighters.mjs`, at both detail levels and at rest: every ray
inside the photographed figure hits the body (allow the review's measured round 3 counts, 0 to 9 a band, as the
limit), and every ray in photographed air misses it, arms included, with one source pixel for rounding. The contact
grid runs down to the lowest row of each hand. Record what the merged models give first; then correct the recipe
until both pass, keeping everything CREW-BODY-RECIPE proved (contact rays, thigh air, the 1.6 edge limit, the aim
waist no wider than the chest, three closed parts, one draw per level, the vertex budgets).

**Checks:** `test-crew-fighters`, `test-vesper-art`, `test-story-people`, `test-night-2`, the four guards, the build.
For Claude to run: the Blender rebuild of the eight, Vesper and the folk, and the sheet.

## Claude answers
