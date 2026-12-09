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

**The director's verdict on round 1 (9 December 2026).** The tag and the goggles pass. The jacket does not yet: on the
sheet it is a flat, blotchy fill laid over him, so it reads as a cardboard shell rather than canvas; its two fronts are
different tones; from behind and in the talk camera it is one dark mass. Round 1 merges behind its switch and the card
stays open for a round 2: one cloth across both fronts; a real cloth surface at his body's level of detail, from a
credited texture already in the repository rather than noise; folds at the elbows, under the arms and across the back
above the belt; thickness at the front edges and the hem; a back that reads, with a yoke seam, side seams and lighter
wear at the shoulders; and the tag's string darker and thinner. If the jacket cannot reach his body's look without a
Blender pass on the laptop, the card stops and the jacket moves to the people's motion line.

**Round 2, settled before the code (Claude, cloud line "Ratchet looks", 9 December 2026).**

- *Why the fronts differ and the cloth looks blotchy.* The round 1 jacket was tinted by the town's grain wear, a noise
  laid over the world whose broad blotches are metres across: one front fell in a dark blotch and the other did not.
  Each point of the cloth also had a random shade of its own. Neither is cloth.
- *The cloth.* No canvas or duck picture with an outside licence is in the repository, and a download is not allowed
  here. The town's own canvas pictures are (original, generated for the game and credited in
  `tools/blender/references/town/CREDITS.md`). Pick: `patched-canvas.jpg`, a seamless worn army canvas with a tight
  weave, creases and hand-sewn repairs. A recipe (`tools/art/rat-jacket-canvas.py`) makes it grey, evens out its
  broad light and dark so pieces cut from different places match, and softens its weave, which at a jacket's size
  reads as sacking; the jacket's own colour tints it. It ships as `public/assets/textures/rat-jacket-canvas.jpg`
  (89 KB), credited beside the other textures. The jacket's pieces
  are laid on it inside a window clear of the tent's long repair seams, at about 0.58 m to the picture, each piece
  in a different place so the weave does not run on across a seam. The same picture gives the cloth its relief under
  the light.
- *Pieces and seams.* The jacket is sewn from four pieces: a front each side from the hem over the shoulder to the
  collar, a yoke across the back, and the back below it. The side seams lie a little behind his sides and run on over
  the shoulders; the yoke's seam crosses his back a hand below the collar. Each seam stands a couple of millimetres
  proud, with a shadow beside it. The sleeves' seams run under the arms.
- *Folds.* The cloth is cut finer (rows a little over a centimetre apart) and folds: three soft folds across the back
  above the belt, fading toward the sides; folds that fan out from each armpit to the chest and back; folds across
  the inside of each elbow; rings gathered above each cuff; and long soft folds hanging down each front below the
  pocket, which do not mirror each other. The hollows are darker and the crests paler, so the folds
  read in shade as well as in sun.
- *Edges.* The fronts and the hem are turned: a rolled lip a few millimetres thick, rubbed paler, with a stitched band
  beside it.
- *Colour.* One brown for the whole jacket, paler than round 1 so the back reads in shade; paler over the tops of the
  shoulders, darker toward the hem.
- *The tag's string.* Darker (a dirty brown cord) and thinner (1.4 mm rather than 2.4 mm).
- *Stop line.* If the pictures do not reach the look of his body's own clothes, the card stops (as the director
  said) rather than shipping a jacket that only passes on a crop.
