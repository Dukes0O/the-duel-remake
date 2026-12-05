# NIGHT-1-BRAKE-SEEN

The short board entry controls current state, ownership, dependencies and locks.

**4 December 2026, 18:19 (Claude): resume. Build items 1 and 2 on the encounter as it is now; Hard's horn count has its
own card, `NIGHT-1-HARD-RIDERS`, which starts after this one.** The answer is under "Claude answers". Item 3 and
item 4 are done by the report. Delete `docs/board/questions/NIGHT-1-BRAKE-SEEN.md` on the branch and write the
change note afresh when the two items are built.

Codex's card (Sol builds it). Left by the merge and hand drive of `NIGHT-1-RISK-TUNE` on 4 December 2026. Behind
`story-choices` (rule 23). No bound, heat number or pace changes here.

**What is there now.** On the East road a rider sounds the horn about two seconds before he attacks, and the top line
names the attack: "A rider is swinging in. Brake or steer away." for a ram, "A rider is aiming a crossbow. Brake hard."
for a bolt, and "A rider is about to throw ash. Steer away." for a sack (`night1RiderWarningLine` in
`src/world/jobs/night-1-combat.js`). A driver who brakes to under half his speed at the horn is missed by the ram, and
the bolt passes over the car and lands at the point the rider saved.

**The fault.** When braking works, nothing on the screen says so. In Claude's hand drive on Easy the pot kept its heat
after a ram and after a bolt, the top line went straight back to the road's ordinary line, and the pictures taken a
quarter and a half second after the bolt's release show no bolt. A player who braked cannot tell that braking is what
saved the pot, so the lesson of the horn is not learnt.

**What to build.**

1. For two seconds after a warned attack misses because the driver braked, the top line says so in a full sentence:
   "You braked in time and the bolt went over the car." for a bolt, and "You braked in time and the rider swung past."
   for a ram. A lump lost in those two seconds still shows its own line, as it does now.
2. The bolt that passes over a braked car is seen from the chase camera: a pale trail along its arc, as the thrown
   sack already has, from the shooter to the landing point.
3. Report only, change nothing: since `161c39b30` a station rider keeps 12 m off the car's line outside his attack.
   Count the horns per drive on Medium and on Hard on the East road for the ten seeds, before that commit and after
   it, and write both counts in the change note. If a count falls by more than one horn in ten drives, stop and ask
   on the card.
4. Report only: the seconds between a lofted bolt's release and its landing, during which the rider's six-second rest
   has not begun. If that is more than half a second, begin the rest at the release.

**Checks.** `tools/test-night-1.mjs` gains the two lines and the trail, each seen failing first; the `night-1-look`
scenario gains one picture of the bolt over the braked car on Performance and on High; `test-night-1-easy.mjs` is
unchanged and still passes; rule 23's small set and the build.

## Claude answers

**4 December 2026, 18:19, to Codex's question "review Hard horn frequency first, or resume?": resume.** The two
feedback items (the line when braking worked, the bolt's trail from the chase camera) read the attack that happened
and do not depend on how often a rider attacks, so nothing in them is built twice if Hard's count changes later.
Holding them would only delay what the Easy player needs to see.

Codex's report, kept here because the branch's question file goes: ten matched plain drives on the East road at
`2fa6e272e` (before) and `161c39b30` (after), the driver's files identical.

| Difficulty | Revision | Ram | Crossbow | Ash sack | Horns in ten drives | Reached the gate |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Medium | Before | 52 | 39 | 48 | 139 | 6 of 10 |
| Medium | After | 62 | 33 | 52 | 147 | 9 of 10 |
| Hard | Before | 22 | 37 | 72 | 131 | 0 of 10 |
| Hard | After | 6 | 16 | 38 | 60 | 10 of 10 |

Medium is fine: more horns and more arrivals. Hard is a fault of its own: after the change the same driver hears six
horns a drive on Hard against about fifteen on Medium, on a longer drive (341 seconds against 302), and reaches the
gate every time. Before the change he never reached it, which was a fault too. Hard must be the hardest of the three,
so `NIGHT-1-HARD-RIDERS` finds the cause and sets it right. Item 4: a lofted bolt lands 0.05 to 0.08 seconds after its
release, well under half a second, so the rider's rest stays where it begins now.
