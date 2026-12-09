# WALL-DRESS-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Claude's card (drawing). Left over from WALL-KEPT-LOOK, fixed 8 December 2026. Behind
`under-the-wall` (`dev`). Drawing only: no rule, number or save changes here.

**The faults.**

- Of the five dresses a player can wear in Ratchet, WALL-KEPT-LOOK (fixed 8 December) draws the works apron and the guards' armband on
  him. The work jacket and the hung tag are still not drawn at all: he wears his own clothes in both, and the town
  greets him as if he wore them. The pictures `close-jacket` and `close-tag` in the `look-wall-town-people` scenario
  show him so.

**What to draw.** The jacket as Ratchet's workers wear it: heavy, worn cloth with
sleeves, open at the front, cut from his own body the way WALL-KEPT-LOOK (closed 8 December) cut the apron
(`src/world/open/looks/wall-town-kept-look.js`, which measures the drawn figure and follows its bones). The jacket's
sleeves follow both arm bones as well as the trunk. The tag as a small card on a cord round his neck, lying on his
chest. His arms swinging through the crate he carries are PEOPLE-MOTION-CREW's: a carry pose in the rig, with the
crate placed from his hands.

Sound: none.

**Checks:** the `look-wall-town-people` scenario's close pictures `close-jacket` and `close-tag` retaken; a look sheet under `docs/board/looks/`; rule 23's small test set.

**Design, settled before the code (Claude, cloud line "Ratchet looks", 9 December 2026).**

- *The jacket.* A Rat's riding jacket (it comes off a wrecked bike or a washing line in the Rows) of heavy oiled
  canvas, worn paler at the shoulders and darker at the seams, cuffs and hem. Its body is cut round his drawn trunk as
  the apron's skirt is (the outer hull of the body, so it bridges hollows, hangs straight down and stands out over the
  pouch on the back of his belt), from a turned-down collar round the back of his neck to his belt, and it hangs open
  at the front a hand's width over his own shirt. It ends at the belt, as a rider's jacket does, because every crew
  body's hands hang in front of its hips: a jacket to below the belt was tried, and his hands came through its hip
  pockets. Buttons run down his right front, buttonholes down his left, and a flapped pocket sits on each side of his
  chest. Above the waist it rides his chest; at the belt it rides his hips, keeps its distance from his thighs, and
  gives way behind his forearms and hands where they hang against it. Each sleeve is a tube cut round that arm's own
  drawn points, from over the shoulder to the wrist, with a turned cuff; it rides the upper arm and the forearm bones,
  blended across the elbow and into the shoulder.
- *The goggles.* What he wears is "a jacket and goggles" (`TOWN_GOODS.jacket`), so with the jacket a pair of riding
  goggles hangs round his neck on its strap, the lenses lying at his throat between the open fronts.
- *The tag.* The card says "a small card"; the story (Dace's report: "a tin tag on each trader") and Chain's tally
  board in his hut make the trader's tag tin. Pick: a tin tag of the board's kind, the size of a playing card, with
  a punched hole and Chain's stamped number, on a string that runs from the hole up beside his neck and round behind
  it (under a scarf, where he wears one), the tag lying on his breastbone.
- *What is not drawn here.* His arms through a carried crate stay PEOPLE-MOTION-CREW's. In the first-person view
  nothing he wears is drawn, as with the apron.
