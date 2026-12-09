# WALL-ASKS-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Claude's card (drawing). Moved here on 8 December 2026 from WALL-KEPT-LOOK (fixed the same day), which kept to the apron, the armband and
the carried crate. Behind `under-the-wall` (`dev`). Drawing only: no rule, number or save changes here.

**The faults.**

- From the pictures of WALL-ASKS at its merge on 3 December (`spanner-counting-house`, `dunk-chair`): Spanner is drawn
  with the same body as the Road Rat men, and Dunk's chair is a plain box stool with its lamp hanging in the air
  above it. Draw her as herself, and a chair with a back and a lamp that stands on something.
- From the pictures of WALL-BELL-PEN at its merge on 3 December (`sump-in-the-pen`): in the pen the chair is empty
  and Sump stands beside it, and nothing in the picture reads as a pen (no wire, no gate). Seat Sump on the chair and
  give the pen its wire and its gate.

The third fault from WALL-BELL-PEN (the chain drawn under the road, with no posts) no longer shows: the picture
`gate-chained` of 8 December shows the chain hanging a metre up between two posts.

**Sump's post.** Sump's place in the pen is a person's post, and WALL-PEOPLE-POSTS (merged 8 December) moved posts in
the same town. The chair and the wire are drawn round the place that card left him.

Sound: none.

**Checks:** the pictures `spanner-counting-house`, `dunk-chair` and `sump-in-the-pen` retaken; a look sheet under
`docs/board/looks/`; rule 23's small test set.

**Claude answers, 8 December 2026.** Spanner's own body belongs to `PEOPLE-REBUILD-BORROWERS-7`, and no stopgap body
is drawn here. This card draws Dunk's chair and lamp, seats Sump, gives the pen its wire and gate, and retakes
`spanner-counting-house` to show where she stands today.

**Design, settled before the code (Claude, cloud line "Ratchet looks", 9 December 2026).**

What the pictures show today, and why:

- *Sump in the pen.* The people part puts Sump on the pen's chair seated, and each penned friend seated beside him.
  It gives none of them a heading, so the figure's turn is not a number, and three.js draws nothing. This is why the
  chair is empty: Sump is missing, not standing beside it. The man beside the chair is the player.
- *The pen.* It is the Rats' Nest's ring of nine wrecks (`rats-nest-look.js`), with its chained gate of angle iron and
  bed mesh on the north side. The old picture looks south-east from above the gate, so it shows neither the gate nor
  any wire, and the ring reads as a scrapyard.
- *Dunk's chair.* What reads as his chair is the lamp's stand beside the armoury door: a box top on two boards, with
  the lamp's cage 0.29 m above it. Dunk himself sits on the folding stool that the people drawing puts under anyone
  seated with no seat of their own.

What this card draws:

- *Sump seated.* The pen's seated poses get a heading (`parts/people.js`), a pose value the drawing reads and no rule
  uses. Sump faces the way his chair faces, north toward the gate. The penned friends face the player's place, where
  the talk happens. The pen's chair keeps its place and its six boards, which are cut into the pen's walking outline. It
  gets a darker, worn wood and a sack on its seat.
- *The pen's wire.* Iron stakes rise above the ring's wrecks, from the tyre plugs between them, and three strands of
  barbed wire run from stake to stake round the ring, down to the posts of the chained gate. The wire goes in only
  under `under-the-wall`, because the Nest is also drawn without the switch. It uses its own seeded draw, so nothing the
  Nest places later moves.
- *Dunk's chair and lamp.* A wooden chair with a back and rungs stands at his post, facing the way he sits. The
  folding stool the people drawing puts under him stays inside its seat. When the town is dark he sleeps on that spot,
  and the chair stands against the armoury wall beside him. The lamp stands on a small crate on its stand, its foot on
  the crate's lid.
- *Pictures.* `sump-in-the-pen` is taken from the talk camera's place (`talkCameraPose`), which is the camera the
  player has in the pen. A second picture, `pen-gate`, looks from inside the pen at the chained gate and the wire.
  `dunk-chair` is retaken as it is, and `dunk-seated` is added, showing Dunk in his chair by day.

*Kept as it is.* Every piece of the drawing that Ratchet's walking outlines are cut from keeps its place and size:
the lamp's stand and cage, the pen chair's boards and the Nest's wrecks and plugs. Everything added is marked as
walked through, so `RATCHET_WALK` is unchanged (the `walk-solids` lock is not this card's). The wire, Dunk's chair
and the lamp's crate are therefore not solid. That is left as a card for whoever next holds `walk-solids`.
