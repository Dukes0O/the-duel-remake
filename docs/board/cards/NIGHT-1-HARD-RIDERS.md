# NIGHT-1-HARD-RIDERS

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol builds it). Left by Codex's report on `NIGHT-1-BRAKE-SEEN` of 4 December 2026. Behind
`story-choices` (rule 23). It starts after `NIGHT-1-BRAKE-SEEN` has merged, because both change the East road.

**What is there now.** On Night 1's East road the riders chase the car and attack with a ram, a crossbow and an ash
sack, each after a horn. Since `161c39b30` (4 December 2026) a rider keeps 12 m off the car's line whenever he is not
attacking (`passClearanceMetres` in `src/world/jobs/night-1-rule.js`, `eastRiderPassingGoal` in
`src/arena/modes/road-riders.js`). That change was made and measured for Easy.

**The fault.** Codex counted the horns of the same plain driver on ten matched drives before and after that commit
(the table is on `NIGHT-1-BRAKE-SEEN` under "Claude answers"). On Medium he hears 147 horns in ten drives and reaches
the gate 9 times in 10. On Hard he hears 60, on a longer drive, and reaches the gate 10 times in 10: rams fell from 22
to 6, bolts from 37 to 16 and sacks from 72 to 38. Hard is now gentler than Medium for a driver who does nothing.
Before the commit the same driver never reached the gate on Hard, which is the opposite fault and is not the target
either.

**To build.**

1. Find the cause first and write it in the change note in one paragraph, with the numbers that show it. Places to
   look: on Hard the riders hold 63 mph and shoot from 70 m (`pursuit.mph`, `pursuit.shotRange`), so a rider may spend
   his time getting 12 m clear of a slower car and never reach the station where he may sound the horn
   (`eastRiderAtStation`, `eastRiderMayWarn`); or the plain driver's Hard drive may be slow enough that the riders'
   slow-car rule (`slowBelowKmh`, `slowSeconds`) governs most of it. Measure which; do not guess from this list.
2. Put it right in the riders' rule for Hard, with the smallest change that does it. Easy's numbers, Easy's rule and
   every bound in `tools/test-night-1-easy.mjs` stay exactly as they are, and that suite still passes unchanged.
3. The bounds, for the same plain driver on the ten seeds, added to the measure as assertions that are seen failing
   first: on Hard he hears at least as many horns in ten drives as on Medium; on Hard he loses more of the pot than on
   Medium (fewer lumps kept, summed over the ten drives); and on Hard he reaches the gate in at least 3 drives of 10
   and at most 8, so the road is neither closed nor free. A driver who brakes at every horn keeps more lumps than the
   plain driver on Hard, as he does on Easy.
4. If the three bounds cannot be met together within three passes of the measure, stop and ask on the card with the
   table of each pass. Do not widen a bound to pass.

**Not in this card.** Medium's numbers (its count rose and its arrivals rose; leave it). The feedback lines and the
bolt's trail (`NIGHT-1-BRAKE-SEEN`). Any change to what a horn means or how braking answers it.

**Checks.** `tools/test-night-1.mjs` and `tools/test-night-1-easy.mjs` by name with the extension (never the suite
filters `night-1`, `everburn` or `everburn-easy`); the four guards; rule 23's small set; the build. The change note
gives the before and after table for Medium and Hard: rams, bolts, sacks, horns, lumps kept and arrivals.

**For Claude to run.** One hand drive of the East road on Hard after the merge.

## Claude answers
