# FOOT-BOXES-ASIDE

The short board entry controls current state, ownership, dependencies and locks.

## Kyle's direction (7 December 2026, on three first-person pictures of Night 2)

"notice where the text boxes, whether they're health measures or map directions, are all directly centered. This
causes the main game to be occluded by these little information boxes. Those should be off to the side where they
don't interfere with the player's view of the screen. The health box can be near the person of course so they show
the visible relation of the person's health and which particular person the health is measuring. but the placement
of other informational boxes shouldn't by default occlude the screen. This is different from story line items that
must be promoted to have the player's attention on them, where story line or decisions etc. are presented."

The pictures: the chase at the west opening ("Through the alleys 591 m", "Round by the gate 684 m", "YOUR CAR
5369 m", the hand flamer's panel) and the scout fight in Tin Town ("Ash scout 4 m", "HOLD FIRE TO BURN"). Today all
of them stand in one column under the aiming mark, from the middle of the screen to its bottom edge.

## Where each kind of box goes (settled by Claude before the code, 7 December 2026)

On foot the screen keeps three kinds of thing in three places:

1. **In the world, beside what it measures.** The health bar over a person stays over that person. Nothing else
   joins it.
2. **In the middle, only when it asks for the player's attention.** The objective line at the top, the story
   caption, spoken lines, talk and choices keep their places. The aiming mark stays at the aiming point: it is the
   aim, not a box. It still turns orange and grows when a blow will land, and turns green when a rocket is locked.
3. **At the sides, everything else.** Two short columns at the right edge, one for the way and one for the hands:
   - **The way (upper right, under the M · MAP key):** the lamp bar ("LIGHTING THE PUMP LAMP", "SMOTHERING THE GATE
     LAMP"), then the story's routes in the story's order ("Through the alleys", "Round by the gate", "Ash scout",
     the brand's lamp row), then YOUR CAR last. Each row keeps its own arrow, which turns as the player turns, as the
     compass above it does.
   - **The hands (lower right corner, where the speed readout stands in the car):** the short prompt ("HOLD FIRE TO
     BURN", "LOCKING TARGET", "RELOADING 1.2s", "HOLD FIRE NEAR YOUR CAR") on a slim line at the top of the
     equipment panel, then the panel itself: what is held, its fuel or rounds, the restock note and the mouse or car
     door hint. The reward line (the notoriety toast) stands just above the panel while it shows.

Why these places:

- The right edge is clear on foot in every place a player can walk: the first-person hands are drawn left of it,
  the speed readout and mirror are hidden on foot, and the corner holds nothing else. The left edge is not clear:
  the heading, the job bars, the small map and the health strip are there, and in a race the circuit panel's height
  changes with its legend, so a column above it cannot be placed without measuring it every frame.
- The way column sits under the compass and the map key, so everything that says which way to go is in one corner,
  and every arrow in it turns the same way the compass needle does.
- The hands column sits beside the held weapon, where shooters keep the fuel and the ammunition. The prompt joins
  the panel because every prompt it shows is about the thing held.

**Does a route keep a mark near its target?** No new mark, for three reasons. The small map already rings the place
and names it ("THROUGH THE ALLEYS"); a person a route leads to (Dace, the Ash scout) already has his health bar over
him; and a mark on a place hundreds of metres away would stand on the horizon in the middle of the view, which is
what Kyle asked to clear. If Kyle's or Gratian's play shows a player losing the way, a small mark at the screen's
edge in the target's direction is the next thing to try, on its own card.

**Not moved, and why.** Home Ground's sentence, hammer bar and burst bar (low in the middle) are behind the `dev`
switch `home-ground`; they belong to the Home Ground line and move when that line next changes its screen. The "seen"
bar stands under the objective line at the top, which is the attention band. The controls list (H) is opened on
request.

## Checks this card names

- `tools/test-combat-hud.mjs` and `tools/test-night-2.mjs` (the route rows' places are stated there).
- Browser: `look-night-2-fight` (the scout pictures) and `story-night-2` (the chase at the west opening), before and
  after, on the same moments as Kyle's pictures; the sheet goes under `docs/board/looks/foot-boxes-aside/`.
- The scenarios that read the moved boxes: `onfoot-hints` (the hint must cover none of them), `open-home-ground`
  (the hammer bar must not cover the car row), `everburn-job2` and `look-night-1-lamp` (the lamp bar).
- The four guards, the lane tier once and `npm run build`.
