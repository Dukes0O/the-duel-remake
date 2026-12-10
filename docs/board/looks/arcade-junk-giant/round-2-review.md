# Junk Giant, round 2: sprites from our own models (9 December 2026)

Sheet: `round-2.jpg`, the same six moments as round 1, drawn by `tools/junk-giant-look.mjs`, now with the sprite sheet
the sprite sheet that `tools/arcade-sprites-junk-giant.mjs` renders from The Duel's own models:
the Rattler, Scarab, Ash raider buggy and Bully as the town's cars, the Longhaul as the trucks, the crew (Jax, Wren,
Nell, Dune) as the people in the street, the Kestrel as the helicopter, and the town's own shells (the two home blocks,
the forge, the motor pool) as the far haze behind the towers. Each is drawn from the side or the front with Three.js,
brought down to its size, put on a small palette and given a one-point outline; `art/atlas.js` says where each is on the
sheet and carries the sheet itself as a data address (the repository holds no raw image). The game imports nothing from `src/`; the sheet is an image the page loads.

The two monsters stay drawn in code. The towers, their windows and what shows in them are still code shapes: they have to
change state window by window (glass, cracked, hole, a person, a harm), so a rendered picture would only sit behind them.

Known rough: the people in the street are dark and thin at 18 points; the Scarab reads as a bike; the town's shells are
hazy on purpose and noisy up close. The Giant and Big Henny need a pass of their own once Kyle has seen them move.
