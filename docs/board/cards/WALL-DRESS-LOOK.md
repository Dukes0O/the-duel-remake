# WALL-DRESS-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Claude's card (drawing). Left over from WALL-KEPT-LOOK (8 December 2026, branch `cloud/WALL-KEPT-LOOK`). Behind
`under-the-wall` (`dev`). Drawing only: no rule, number or save changes here.

**The faults.**

- Of the five dresses a player can wear in Ratchet, WALL-KEPT-LOOK draws the works apron and the guards' armband on
  him. The work jacket and the hung tag are still not drawn at all: he wears his own clothes in both, and the town
  greets him as if he wore them. The pictures `close-jacket` and `close-tag` in the `look-wall-town-people` scenario
  show him so.
- When he carries a crate, his arms keep their walking swing and pass through the crate's sides (pictures
  `close-crate-*` and `market-carried-crate`). The crate rides at his chest, but nothing holds it.

**What to draw.** The jacket as Ratchet's workers wear it (`wall-town-figures-look.js`): heavy, worn cloth with
sleeves, open at the front, cut from his own body the way WALL-KEPT-LOOK cuts the apron
(`src/world/open/looks/wall-town-kept-look.js`, which measures the drawn figure and follows its bones). The jacket's
sleeves follow both arm bones as well as the trunk. The tag as a small card on a cord round his neck, lying on his
chest. For the arms, settle in writing whether the carry is drawn by a carrying pose in the fighter rig
(`src/rigged-fighter.js`, which other cards share) or by placing the crate where the swinging hands are; the first
reads better and touches more.

Sound: none.

**Checks:** the `look-wall-town-people` scenario's close pictures `close-jacket`, `close-tag` and each `close-crate-*`
retaken; a look sheet under `docs/board/looks/`; rule 23's small test set.
