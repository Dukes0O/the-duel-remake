# ARCADE-JUNK-GIANT-ROOF-BLOW

The short board entry controls current state, ownership, dependencies and locks.

From the look judge's round 1 verdict on ARCADE-JUNK-GIANT-CLIMB (10 December 2026, `c/look-verdicts` 867be6ca6). Every
row scored 5 except the punch down from the roof, 2/5: the giant crouches with both fists low and nothing shows a blow
going down. Make the blow read: the fist on the side he faces comes down in front of him into the roof's edge. Hand back
one full-size look picture of the blow, like shot 13 of the climbing sheet, for the look judge.

Two small notes from the same verdict, for this line to take or leave: while player 2 is in, the second hint could name U
as well as SPACE; the raised arm that is not punching in shots 11 and 12 can stay.

Checks: `test-arcade-junk-giant`, the arcade contract and cabinet suites, the guards and the build; the scene
`arcade-games` is Claude's, on the laptop.

## The climb mend (the Director, 10 December 2026)

Round 1 of the blow passed (`round-1-verdict.md`). The Director folded one mend into this card from the look judge's
verdict on ARCADE-JUNK-GIANT-FACE-WALL: while he climbs, his outer hand grips open air about 125 px off the building and
his feet hang in the air beside it. Kyle chose this facing because it is the only way that makes physical sense, so both
hands and both feet must touch the building as he climbs. Show it from behind at both edges.

Settled before building it (Claude):

- **Where the holds are.** On a wall he hangs 9 points out from the building's face and 8 out from its edge, facing its
  corner. Everything near the corner is inside his outline from behind, so a hold there shows only above his shoulder or
  past his head. His far hand grips the front of the corner post, above his shoulder; his near hand grips the face
  further in, lower; both boots stand on the face, toes in. His head leans out, away from the building, so the far hand
  shows past it. The far hand cannot grip the post's side: from the play camera that puts it outside the building's
  outline, which reads as open air again.
- **How he climbs.** A hold stays put on the building while he rises. Every 12 points of climb, each limb in turn lets go
  and takes a hold a stride higher, a hand with the opposite foot. Each limb is placed by a two-bone reach, and every
  hold is within reach all the way through, so a hold never slides.
- **What stays.** The punch on a wall, the turn to the wall and the blow from the roof are unchanged. The punching arm
  and a hand holding someone to his mouth keep their own poses; the other limbs keep their holds.
- **Checks.** `test-arcade-junk-giant` gains section 19: in poses all the way up both edges, climbing and mid-punch, each
  fist and boot is within half a point of the building and not inside it; held holds do not move; a hand moves with the
  opposite foot; from behind the far fist is above his shoulder and beside his head. A look sheet from the play camera,
  both edges climbing and mid-punch (`LOOK_SET=climb-holds`).
