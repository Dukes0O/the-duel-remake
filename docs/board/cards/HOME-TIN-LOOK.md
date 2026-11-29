# HOME-TIN-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: art), behind `home-ground`: Home Ground's tin. Seen in step 10's sheet
(`docs/board/looks/home-ground/level-2.jpg`, beside the photographed timber-and-tin wall): the level 1 tin panels read as
pale wooden pickets, light and dark vertical stripes with gaps, not as grey corrugated iron. The same tin is on the coop,
the shed, the huts and the tower walls.

What must read, from 3 m and from 20 m, in daylight and at dusk: corrugated galvanised iron sheet, grey with a dull sheen,
the ridges catching the light as soft highlights rather than stripes of a second colour; rust at the bottom edges, round
the nail heads and in streaks below them; a few dents and one bent corner per run; sheets overlapping by one ridge where
they join; no gaps you can see through. The braced level 2 keeps its timber over the same, better tin.

Method: code-drawn in `src/world/open/looks/home-ground-look.js` and the shared corrugated helper in
`src/world/open/looks/home-hens-look.js` (`corrugated`), using a normal or bump texture made in code for the ridges rather
than painted stripes; reuse `scrapSheetColours` from `src/world/scablands-yard-look.js` for the rust. One sheet,
`docs/board/looks/home-ground/tin-round-1.jpg` (500 KB at most), with a photograph of a corrugated iron fence and of
the same at dusk beside the game at the same angle, and a short review note. More rounds while each improves it.

Checks: `tools/test-home-ground.mjs` (draw counts and budgets), the rule 23 guards, `test-world-composition` and
`npm run build`. No frame check. Add what you learn to `docs/ART_LINE.md`.

## Claude answers
