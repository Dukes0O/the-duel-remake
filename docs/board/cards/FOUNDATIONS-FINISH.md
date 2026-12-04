# FOUNDATIONS-FINISH

The short board entry controls current state, ownership, dependencies and locks.

**Claude's card.** Codex does not start it.
**Order:** after `RAIDER-FLIGHT-SEEN`, `BELT-CORE`, `BELT-HOLDS-LOOK`, `HARM-PLAY`, `SAVE-POINTS-PLAY` and `PEOPLE-REBUILD`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), its order section. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Several cards of this plan change what a player of the released game sees, and each waits behind its switch until
Claude has played it by hand on the merged game and Kyle has tried what he asked to try:

- with `home-ground` on, from the merge of CTRL-MACHINES-LEFT (4 December 2026): work a borrowed digger and a drill rig
  on the keyboard (the arrow keys move the arm and the drill feed, P pauses) and on the wheel and joystick, and open a
  talk while seated with a key held: the mast and arm stay still;
- the click that worked with nothing in the hand (LAMP-HANDS), in every released place on foot;
- a man hit by a car, with `raider-flight-seen` on, in a race and in the arena;
  the look of 3 December (`tools/scenarios/raider-flight-seen.mjs`) passed; still to judge at the wheel: by day the words
  "RAIDER DOWN / +STYLE" sit over the place where a rocket man bursts, and the daylight sparks are pale;
- amounts in a conversation (MENU-AMOUNTS), with `under-the-wall` on: at a nest, F and then Enter gathers every egg; one
  batch bought and one batch sold at a stall, with the total on the row matching the scrap that moves;
- the helicopter on the keyboard after CTRL-ACTIONS-HELI: one whole dispatch job from the radio call to the pay, the
  `Fly Real` choice with `heli-real-mode` on through one paid job (it pays 25% more), and both bracket keys with the
  Medevac winch fitted. Flown by hand at the merge: the climb, tilt, turn, camera and hook keys in Assisted, and in
  Real the collective and the tilt staying where they were left;
- the belt in the three released arena fights on foot, with `belt` on: one round of each, judging that it feels as
  it does today (the launcher is out when the player leaves the car, and the screen says "You refilled your rockets"
  on getting back in, where today it says "BACK IN THE CAR"). Done by hand at the merge of BELT-CORE, in Tin Town:
  hands start empty and the screen says EMPTY HANDS, a click does nothing, Z draws and puts away, the bracket keys
  step along launcher, wrench and hammer, 1 picks the launcher, and a rocket fired takes the count from 3 to 2.
  Still to judge there: with empty hands the next-item key draws the item after the one last held, and nothing of
  the arms is drawn while the hands are empty (BELT-HOLDS-LOOK);
- with `belt` on, from the merges of 3 December 2026: stow the ember pot at Night 1's hearth and the tongs at
  Dot's oven, read each line that names the tool, draw it and see the line go (BELT-TELLS). Walk through Tin Town
  and Ratchet with the launcher drawn and again with it put away, then try a shop with the wrench in the hand, and
  listen for the warning and Ratchet's bell (BELT-NOTICED). Judge each of the fourteen items in the glove at full
  size: on the first sheet the crew's gear is small in the view and built of plain blocks, which may read as toys
  (BELT-HOLDS-LOOK);
- with `belt` on, from the merge of WEAPON-ROCKETS-RARE (4 December 2026): in Tin Town fire both rockets, read the
  sentence under the count at one and at none, follow it to the car and see the count come back to two; in Ratchet
  fire one and hear the bell; in one arena fight on foot, check the launcher still carries three;
- harm and its consequences, with `people-harm` on;
- save points, with `save-points` on, through the four walked sequences;
- the rebuilt bodies and the first-person arms.

Each part is released when it is green and played, with the frame check and the full release checks, and none
waits for another. When the last card of the plan has merged, Claude moves whatever design is still only on the
plan page to the pages the cards named (`docs/ON_FOOT.md`, `docs/CONTROLS.md`, `docs/SAVE_POINTS.md`,
`docs/ART_LINE.md`) and deletes `docs/board/plan-2026-12-03-foundations.md` and the audit page of the same day.

Owed from the merges of 4 December 2026, made while the disk had no room for a browser check:

- the scenario `people-stand` ran and passed on 4 December 2026 at `5cbf9aba8` (its default run takes the hands with
  `belt` off and with it on); the judging is still owed: judge the
  sheet `hands.jpg` at its full size: the glove's fit on each item across the eight strips with the belt off and
  the fifteen with it on. Codex found the folded turret and the marksman crossbow harder to recognise than the
  grapple;
- going from one item to another now lowers the first and raises the second, about half a second in all. Judge
  whether that reads as quick enough in a fight (BELT-HOLDS-SWITCH);
- in both towns, a person who cannot step back turns once to where the player stood and then stays; see whether
  that reads as a person minding the weapon. A step back is also refused on a rise or fall of about a metre
  (BELT-NOTICED-FRIENDS);
- the Bellows defence at Hollis's well now refills two rockets, not three, with `belt` on. Play it and judge
  whether two are enough (WEAPON-ROCKETS-RARE).
- an item now acts only once it is in the hand: 0.26 seconds from empty hands, 0.48 seconds from one item to
  another, less after a change of mind part-way (BELT-ACTS-WHEN-RAISED). Judge the draw and the change of mind by
  feel in each of the three fights. Three things to look for: on leaving the car and at the start of Ambush Alley
  the first shot waits 0.26 seconds; a press made in the very frame the item arrives is dropped and must be made
  again; the on-screen prompt ("HOLD FIRE TO BUILD", "DRAW THE TONGS") can stand for a quarter of a second before
  the press is taken. A belt record with no change in progress (an old picture, the people-stand sheet) shows the
  item in the hand at once.
