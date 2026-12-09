# FAR-RAIN-LAPTOP-LOOK: rain on the laptop

Owner: Claude, on the laptop. Made 8 December 2026 from the director's verdict on FAR-RAIN round 2.

Round 2 of `FAR-RAIN` passed its look sheet, but the sheet was drawn in a cloud browser with software graphics, so
nobody has yet seen the rain on the laptop's graphics card or timed it. The rain stays behind its `far-rain` switch
until this card is done.

## What to check

1. **Frame time at full rain**, on High and on Performance, parked and at 100 km/h, on Hot Delivery's start. The
   falling streaks cover about 4 to 6 per cent of the screen on High. The rain passes when the frame check stays
   within its usual limit on both qualities (`docs/HOW_WE_WORK.md`, the frame check).
2. **Colours on the graphics card**: the grey sky, the wet ground and the beads against the round 2 sheet.
3. **Puddles on open land**, away from the yard, where there are no containers for them to mirror.
4. **The first drop from the driver's seat**, against the bright dry sky.
5. **The first minute.** The first drop lands at 1.5 s and is gone by about 7.5 s, and the rain is hardly visible until
   about 20 s (`src/render/rain-look.js`, the arrival table). Drive through it by hand (`tools/hand-drive.mjs`) and
   judge whether the player feels the shower building or sees nothing happen. If the gap reads as nothing, bring the
   second drops and the first dark spots on the ground forward in that table.

## Done when

Each point above is judged in `docs/board/looks/far-rain/laptop-review.md`, any change to the look table is made with
its own before-and-after picture, and the frame check passes on both qualities. Then the rain can be switched on.
