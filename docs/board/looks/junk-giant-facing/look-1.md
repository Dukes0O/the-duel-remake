# Junk Giant: which way he faces on a wall, an example for Kyle (10 December 2026)

`look-1.jpg`: the Junk Giant on a building's left edge (top) and right edge (bottom), mid-punch. On the left of each
pair he is as the game draws him now: facing the camera, his back to the wall. On the right he is turned to face the
wall, his back to the camera. Nothing in the game is changed: this is a picture only.

How it was made: `LOOK_SET=facing node tools/junk-giant-look.mjs`, on `cloud/JUNK-GIANT-FACING-EXAMPLE` (built on
`cloud/ARCADE-JUNK-GIANT-CLIMB`, where he climbs only the edges). It is a staged go on day 1 in Tin Town (seed 11),
driven through the real rules: he walks to the edge, climbs to the eighth row and punches. The play camera is used, at
1920 by 1080, so he is the size a player sees. The four pictures are cut from the same 640 by 540 window of the full
picture, with no scaling. For the turned picture, after the game draws the moment, the tool mirrors his pose across his
own middle and turns him by the same mirror: that is his reflection front to back. He keeps his place, his outline and
his reach, and the fist going in becomes his other hand: his right on the left edge, his left on the right edge.

What turning him would cost: his ember eyes face the wall, so from the camera only a little of their glow shows past his
head. The look judge chose the three-quarter turn towards the camera in round 5 so his eyes and figure read. The other
monster, Big Henny, is not part of this question.

The Director asked for `example.jpg`. The repository's placement check takes a picture in `docs/board/looks/` only
under a name like `round-1.jpg` or `look-1.jpg`, so it is `look-1.jpg`, to keep the check passing without adding an
exception to it.
