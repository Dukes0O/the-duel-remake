# SCABLANDS-LAND-REST round 3: how the trodden paths are drawn

Sheet: `round-3.jpg`, for the round 2 verdict (`round-2-verdict.md`): break the paths' edges and vary their width, and
wear the cracks away inside a path. Before is round 2 at ca77b83ca; after is this branch with round 3's
`src/world/tin-town-yards.js`. Taken by `tools/scenarios/look-tin-town.mjs` in this cloud container's software Chromium
at 1280 by 720, memory-only saves, in Light the Town by day, from the player's own walking camera (first person, the
eye 1.62 m up, 72 degrees). The hands, the gear and the brand they hold and the small map are left out of the pictures;
the rest of the screen is the game's. The top row is scaled to 800 by 450; the full-size cut is at 1:1, and under it the
same cut from round 2, its ground only, also at 1:1.

What the builder sees, for the look judge to confirm or overrule:

- The full-size cut: the lane between the Ridge Row and old block 1 swells and narrows along its length and bends off
  its line and back; its edges break into scuffs, with patches of crust left at the sides. Inside it the mud's cracks
  are covered by smooth dust; round 2's lane let them run on under it.
- West Street by day: the street and the walks joining it are worn smooth, with the cracks gone inside them and ragged,
  uneven edges where they meet the mud. The worn ground is a little darker than round 2's, nearer the mud's own colour.
- Nothing stands along West Street yet. That is the next card, WEST-STREET-STANDING.

How it is drawn: each path is still one ribbon on the drawn ground, with nothing more to draw. Each vertex carries its
wear and how far across the path it lies, and the earth's shader works out from those where the worn ground ends,
pushed in and out by noise at a couple of metres, a stride and a footstep, so the edge breaks up finer than the
ribbon's triangles. Inside, the dust covers the cracks almost wholly (up to 95%) with a fine grain and a few small
stones.

Not judged here: the frame time (the laptop's frame check, left for later); the shacks' even orange colour from a
distance, left with the shack code as a whole.
