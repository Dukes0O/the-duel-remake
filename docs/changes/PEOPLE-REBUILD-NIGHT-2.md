# PEOPLE-REBUILD-NIGHT-2

Built by a Claude session on Opus on the laptop, with Claude helpers for the Blender rounds, 5 to 7 December 2026. The
design and every round's measurements are on the card (`docs/board/cards/PEOPLE-REBUILD-NIGHT-2.md`); the recipe is
`docs/ART_LINE.md`, "A person on a jointed base body". This note lists what changed in the game, the checks that were
changed and why (rule 18), and what is left. Night 2's people are behind `story-choices` (dev). Moss among Tin Town's
folk is the one change a player sees with every switch off.

## What changed

- **Twelve bodies.** Wim (a child of six, two levels), Rell, Dace and Moss (one level each) and four walker bodies (two
  levels each), each carrying two faces and two coat shades, so eight walkers. Built from the photographs in
  `tools/blender/references/night-2/` by `tools/blender/people-wim.py`, `people-rell.py`, `people-dace.py`,
  `people-moss.py` and `people-walker.py`, in `public/assets/models/wasteland/people/`. An independent judge scored
  each at talk distance (2.8 m) and at 8 m: Rell 90 and 89, Dace 84 and 85, Moss 82 and 85, the walkers 82 to 85.
  Kyle said of Wim's head on 6 December: "This is good enough." Credits in `public/assets/models/CREDITS.md`.
- **The walk.** `poseFigure` in `src/world/story-people-view.js`: each leg stays on the ground for 55% of the cycle,
  the stride comes from each person's leg, and a planted foot moves 3.4 cm a metre on Wim, 2.0 on the plain woman and
  1.8 on Clinker (24.6, 19.4 and 7.6 before). Running is unchanged.
- **The ground.** `src/world/scablands-drawn-feet.js`: people on foot stand on the drawn ground, and on the road's
  surface where a road is drawn, within 1 cm (they stood 2.5 cm into the ground, and 8.5 to 9.5 cm under the road at
  the Night 2 gate). Cars, rigs and cinders keep the old shift.
- **Night 2's Ash men** (`src/world/ash-bodies.js`, `src/world/brand-ash-view.js`): the scout wears the smotherer's
  body, the pursuer the thrower's, the Wash crews the raider's, and the three Wash riders sit at their wheels as the
  raider's lighter level. The small pool under a fallen man lies the way his body falls.
- **Moving in** (`src/world/cast.js`, `src/world/story-people-view.js`): the twelve, each as himself or herself, wear
  the rebuilt bodies; Wim and the walkers show the near level within 12 m and the far level beyond. A body from
  `people/` keeps its own width. Rell's salt rake and Dace's lantern go with their bodies; Rell's body was made lighter
  in a fifth round (7,367 triangles) and her rake too (592), so the two stay within the 8,000 a person may have up
  close. Everyone who borrows one of their figures keeps the old drawing (`walker-1-old` and so on, `moss-town` for
  Nan Tallow), until `PEOPLE-REBUILD-BORROWERS`.
- **Moss in one body.** Among Tin Town's folk (`src/world/brand-auntie.js`, `standingMoss`), a copy of his body stands
  in his folk place at his own height with his arms turned in to hang at his sides, and keeps the place's stepping
  aside, flinch and fall. At work in the open world his body carries a deck brush or a tin pail built in code for his
  right hand (`addMossTools`, `fitMossTools`). At the Slow Ride's meeting (`src/world/gas-load-view.js`) the same
  standing copy waits beside Big Bess and faces the player, in place of a drawn cylinder and ball. Climbing into Bess
  waits for the Everburn chapters' rebuild (Kyle rejected them as a fixed route on 18 November). `createCinderFigure`
  is removed from `src/world/ember-pot.js`.

## Checks changed (rule 18)

- `tools/test-onfoot-figures.mjs`: the Night 2 line that a stock driver comes back now asserts that the rider is seated
  in the Ash body, the change the card asked for.
- `tools/test-story-people.mjs`: "one skinned draw" counts the bodies shown, because Wim and the walkers carry two
  levels and show one at a time, and Wim keeps both levels; the approved borrowers are keyed by the old drawings and
  lose `moss-folk` and `cinder-procedural`, keeping `moss-town` for Nan Tallow; the Tin Town job has an open world; the
  handcart check measures the near body by name (stricter). New checks: Moss's brush shaft through his palm within
  3 cm, its head on the floor within 2 cm, the pail's inner side clear of his coat, and his triangles within 8,000;
  Rell's rake shaft through her right palm within 3 cm, its foot on her ground within 2 cm, she and it within 8,000,
  and the rake put away when she sits.
- `tools/test-walker-looks.mjs`: the crowd case becomes a borrower check (Ratchet's stallholder and Captain Imre keep
  the old walker drawings with no second face), because the crowd no longer wears walker bodies.
- `src/world/night-2-walk-outlines.js`, compared by `tools/test-walk-solids.mjs`, was cut again from the scene
  (`node tools/world-outlines.mjs night-2 --write`): each handcart's grips follow its pusher's hands, and the rebuilt
  walkers' hands sit differently. The changed rows are listed on the card under "Moved in".
- `tools/test-scablands-scene.mjs`: Tin Town loads one more body (9 files to 10, Moss's real file), Moss's folk figure
  is hidden and his copy stands in its place at 1.89 m with his hands 20 to 30 cm out and is hidden while the job
  places him; at the Slow Ride Moss is a skinned body with no drawn shapes.
- `tools/test-everburn-job1.mjs`: its three lines on `createCinderFigure` go with the function.
- `tools/test-night-5.mjs`: a chapter's people are checked against the body the game gives them (`bodyIdFor`), which
  for a borrower is the old drawing.
- `tools/test-walk-foot-slide.mjs` (new on this card): Wim is measured on her rebuilt body.
- `tools/test-blender-output.mjs`: the recipes' outputs are in `people/`; the plain woman stays in `trial/`.

## Left

- Standing a watch at a fence: `PEOPLE-REBUILD-LATER-NIGHTS`.
- `town/story-walkers.glb`, `moss-town` and the stand-in rows go with the last borrower (`PEOPLE-REBUILD-BORROWERS`).
- With the unreleased `ash-vehicles` switch on, the Wash fight cannot start (`Unknown vehicle socket layout:
  ash-raider-buggy`); `ASH-VEHICLES-FIXES` already holds it.
