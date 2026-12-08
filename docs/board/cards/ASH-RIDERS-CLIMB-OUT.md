# ASH-RIDERS-CLIMB-OUT

The short board entry controls current state, ownership, dependencies and locks.

The hand drive of 7 December 2026 (PEOPLE-REBUILD-ASH-RIDERS on CLAUDE-HAND-DRIVES) found the driver at the side
window reads right, and the wrecked car stands empty with both men outside it. The way out does not: tracked every
100 ms, both men appear about 216 ms after the wreck, one already 2.26 m from the car's middle outside the door, the
other inside the cabin (0.84 m from the middle, 0.61 m to one side), who walks across the cabin and out through its
side. Neither steps down; both walk off at about 5.5 m/s. Pictures `wash-exit-1.jpg` to `wash-exit-3.jpg` in
Claude's scratchpad `drives-A`.

Done when each man leaves through his own door, steps down to the ground and then walks off, seen in a hand drive of
a private Wash run.

## Design (settled 8 December 2026, Claude)

Measured first: at the Wash a wrecked rider's car stops where it is hit (the arena has no wreck slide), so the man
"inside the cabin" was not left behind by a moving car. Both men were made 1.7 m out from the doors and set off at once
at 5.7 m a second straight for the Walkers' camp; the man on the side away from the camp ran back through the car to
get there. The Dusthawk's seats are 0.36 m each side of its middle line, 0.03 m ahead of its centre, with the hips
0.84 m above the ground; its body is 0.95 m wide each side at the doors. The buggy (drawn with `ash-vehicles` on) has
one middle seat, 0.39 m behind its centre, hips 0.68 m up, in a tub 0.49 m wide each side. The Dusthawk model has no
separate door, so a door cannot swing open.

- **Each man starts in his seat.** `crewBail` (`src/arena/modes/road-riders.js`) makes the crew in their seats, in
  the car's own frame, from a seat table in `src/world/jobs/rider-rule.js`: two seats for a car, one middle seat for
  the buggy and the scout bike when they are drawn (`ash-vehicles` on). A one-seat vehicle puts out one man, so a
  wrecked buggy does not put out two. The man at the wheel takes over from the seated driver in the same place and
  pose, so the seat never empties before anyone moves.
- **The way out**, timed from the wreck: the driver sits stunned for 0.35 s; turns to his door and slides to the sill
  (0.35 s, still seated); then stands up out of the door and steps down to the ground beside it (0.5 s), 0.35 m clear
  of the body. His mate starts 0.25 s after him from the other seat. A door with the player's car against it, or in
  the way of the man walking clear, is shut: that man slides across the cabin (0.45 s) once his mate is out, and
  leaves by the far door. The whole way out follows the car if it is moved.
- **Then he walks off.** He walks 1.2 m straight out from his door at 1.6 m a second, then runs at 5.7 m a second for
  the camp (or away from the player where there is no camp). If the straight run would cross his own car, he goes
  round its nearer end first. The Night 2 rule that a man who has stopped gaining on the camp has given up starts
  counting only once he is on his run.
- **The figure.** `src/world/ash-bodies.js` draws a man leaving his seat by blending the seated pose into the standing
  one as he rises (hips 0.08 m above the figure's origin seated, 0.92 m standing), so he rises from the seat and his
  feet come down to the ground.
- **In the fights.** A car hit still knocks a man flat at any moment, in the car or out of it. In Night 2's Wash fight
  a man joins the fight on foot once he has walked clear of his car and is on his run, so the fight never sends him
  back through his car, and he runs for the camp, never for the spot beside his door.
- **Coats.** The man at the wheel wears the grey coat, seated and when he climbs out; his mate wears charcoal.
- Not in this card: the Dusthawk's doors do not open (the model has no door part); he passes out where his door is.
