# HOME-GROUND-12A

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules, save, building by hand), Home Ground's step 12A: **the ground grows a strip at a time**. Kyle's
direction (`docs/HOME_GROUND.md` section 5: "The ground starts 40 m square and grows a strip at a time as he clears the
land beside it. It has no largest size."; Kyle's ruling of 14 November that his land is larger than the courses). Act 3's
The Deeds (HOME-GROUND-12, after this card) decides who may grow on which side; this card builds the growing itself, so
the deeds have something real to win or lose. Behind `home-ground`; it changes the save, so it keeps the lane tier and
one independent review.

## Design, settled by Claude before code

**The size is saved, not fixed.** The ground keeps its north-west corner and 2 m grid, and saves how many strips it has
grown on each side (`bounds: {north, east, south, west}`, each a count of 3-cell, 6 m strips). Every rule, look, raid,
route, digger and save check that reads `HOME_CELLS` or a fixed 20-cell edge reads the ground's own size instead. An
older save is a 40 m ground with no strips and loads unchanged.

**Opening a strip, by hand, in three steps.** Standing at his fence, G offers "Grow the ground this way" on a side
that may grow (a strip must not cross a road, Tin Town, another site or a side the deeds close; Mrs Vane's side from
step 11 stays closed, `vaneCanGrow`):

1. **Mark it.** He walks the new strip's outer line (6 m out, the whole side), and stakes drop at its corners, as his
   fence was first marked.
2. **Clear it.** The land beside the fence holds rubble, scrub and old wreckage, drawn from the ground's own seed. The
   borrowed digger clears it: about one scoop for each 2 m by 6 m patch, so twenty scoops for a 40 m side. Scoops of
   wreckage go on the salvage pile as scrap and parts (a strip pays back a little of its cost, never all). Auntie
   Solder, the first time: "Every bit of this was somebody's once. Now it's your yard. Keep what's useful."
3. **Move the fence out.** He takes up the panels on that side (free, as picking up is now) and hammers them up on the
   new line; the two short ends need new panels at the usual cost. The gate may move with its side. When the fence is
   closed again, the strip is his ground: buildings, beds and hens may use it, and the raid's approach starts from the
   new line.

Once he has grown one strip by hand, Rook and Wren can clear the next while he is away (do it, teach it, hand it over):
a real hour for the rubble, and he still moves the fence himself.

**Fair for a pre-teen:** a strip half done waits without loss; the hens stay inside while a side is open, and a raid
that comes while a side is open meets the stakes as a weak fence, not an open door.

**Sound cues** to name and register as aliases behind `home-ground` (`docs/HOME_GROUND.md` section 16):
`home.grow.stake`, `home.grow.rubble`, `home.grow.done`.

## Checks

- `tools/test-home-ground.mjs` by behaviour: a strip on each side; refused sides say why in words; twenty scoops clear a
  40 m side and fill the salvage pile; moving the fence closes the ground on the new line; buildings and beds place on
  the new strip; a raid and the digger respect the new edge; the builders clear a second strip in a real hour; a save
  from the previous version loads as a 40 m ground; a ground two strips larger on two sides round-trips.
- The lane tier, the rule 23 guards, every suite naming `HOME_CELLS`, `homeSolids`, the raid rules or `digDitch`,
  `test-p4-audio` with the new cues, and `npm run build`. One independent review of the save and every edge that read the
  fixed size. Claude drives it.

## Claude answers

## Builder notes for Claude's review

- The question file records the six-panel price, fixed grid origin, safe partial strip and future deed hook.
- Existing assertions now derive the outer delivery edge, far lane fence and measured starting-ground span from `homeBounds` instead of `HOME_CELLS` or `HOME_SIZE`. The starting fixture still has twenty cells and forty metres; its assertions and tolerances are equivalent. Fence fixtures in the home, hen and look checks also use their own bounds. Claude's written assertion review is due under rule 18.
- The independent save review found no confirmed defect. Its follow-up confirmed that seeded site clearings refuse growth before scrap is spent. The shared budget model excludes Home Ground; its pass proves storage failure and recovery behavior, not a largest grown save.
- Shared hook: only the existing `homeCameraPose` call in `src/render3d.js` gains the home record. All simulation work stays in the open-land modules.
