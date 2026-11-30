# NIGHT-1-DRIVE-FIX

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules and words), from Claude's drive 6 (`docs/board/looks/home-ground/drive-6.md`, items 1 to 6 and
8). Night 1 is behind `story-choices` (rule 23). Fix by cause:

1. **The Night 1 button must start Night 1** with `story-choices` on, whatever `story-everburn` is (`src/app.js`
   `_startArenaFight`: let `story-night-1` through as Night 2 is). A narrow hook in the shared file; say so.
2. **The Girder Bridge must be crossable by a child.** Markers wide enough for the deck, a missed marker never left
   behind the car (take the nearest marker ahead), side rails or kerbs on the deck, and off the bridge a recovery: the
   existing recover key puts the car back on the deck at the last marker, with the pot's lumps kept. Falling ash costs
   a lump only while he is on the bridge, never while stuck below it.
3. **START AGAIN restarts the road he is on,** at its start with a fresh pot, not the whole night; the gate talk is not
   repeated.
4. **The gate talk's answers keep their numbers** while the questions are asked, and road choices look different from
   questions (the thoughts' style for choices, a "?" mark for questions), so a number never commits to a road by surprise.
5. **The Wash is fair:** about three or four lumps reach Tin Town on a steady drive (section 13 says "most often three or
   four"), with the rough ground shown (a warning line and the map's mark) and the bar falling faster over it. Cinder's
   distance matches the map ("about eight kilometres" or as measured).
6. **The reserve trip and the lamp:** the reserve trip uses the shortest road home; at the gate lamp, "You've brought
   company" brings the Ash Men within ten seconds; the callout follows the lamps that are still dark.
7. **Text:** one ember says "only one night of fire left"; markers show place names, never numbers; the ember box and
   the callout say the same place; a line at Dot's says "Get out and walk the lump to the oven." (or parking in the
   ring counts, whichever the design keeps: section 13 says on foot with tongs); the first-visit arrival plays once; the
   yard intro points at the mission board's first note or Night 1, never "Chapter 0"; Bess is named before Moss speaks
   of her; the Wash's "camp tracks" thought only where tracks are drawn; the gate lamp's circle is drawn.

Checks: the Night 1 suite extended for each fix, the Easy proof (each road about six in ten or better, with the Wash's
lumps measured), `test-night-2`, the rule 23 guards and the build. Claude drives Night 1 again afterwards.

## Claude answers

**30 November 2026, the hooks** (the questions file, commit `bcd8ea266`): approved. The existing world-job adapter, talk
rule and view, HUD, lamp view and yard screen; in `app.js` only start admission, road retry, the recovery key and arrival;
R as the recovery key during Night 1's bridge driving only; fixed question slots opted in for Night 1's gate.

**30 November 2026, the barrier sizes** (commit `feec906b1`): approved, with one condition. Making the shared collision
adapter respect authored barrier sizes touches every job with barriers (Night 2's ash banks, the world jobs, the open
land): run every suite that names barriers, banks or the world-job collision (search `tools/`) and the replays, and name
in the change note each one that moved and why. The kerbs and R recovery on the reserve road's bridge are right.
