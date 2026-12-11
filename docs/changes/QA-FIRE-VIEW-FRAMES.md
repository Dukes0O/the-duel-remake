# QA-FIRE-VIEW-FRAMES

Status: read-only finding, nothing changed yet; the measurement waits for a booking on the HDMI Dell after Kyle's print.

**What I read (night of 10 December, from the card's own record).** The card puts the first miss on the night of 29 November (`e979a2f14`,
committed 28 November 19:03). I diffed that commit against the one before the previous night (`7dea1b748~1`, 27 November) for everything a race
on the burnt Tremblant course draws or steps each frame: `src/render3d.js`, `src/sim-driving.js`, `src/config.js`, `src/app.js`, the HUD files,
`src/game.js`, `src/sim-rival.js`, `src/burnt-look.js`, `src/heli/heli-fire-view.js`, `src/world*.js`, `src/landscape-detail.js` and `public/`.

- Nothing in the burnt-course scene itself changed: `burnt-look.js`, `heli-fire-view.js`, `world.js`, `world-surfaces.js`, `world-props.js`,
  `landscape-detail.js` and `public/` have no commit in that window. The scenario's own file was not touched either.
- `render3d.js` gained two lines (the armour kit's `retire` callback, `70143b498`, called only when a kit leaves a car) and the Home Ground build
  camera (used only when the home outline is open). Neither runs in a plain race.
- `sim-driving.js` gained the flatbed crawl (`car.homeFlatbedCrawl`) and `homeFlatbedYawAuthority`: a handful of arithmetic operations per step, and the
  crawl share is zero for every car but the Home Ground flatbed. `sim-rival.js` multiplies two skills by `storyPace` (1 outside the Water Road).
  `config.js` and `app.js` add Home Ground tables and keys. These are well under a hundredth of a millisecond.
- The HUD adds a power-leaf loop per frame (`combat-hud.js`), but only on foot, and a route-name test (`screen-hud.js`): not a race cost.
- `sound-bank.js` +206 lines registers cue names at start; not per frame.

**Finding.** No change in that window can plausibly cost the 1 to 2 ms that separates a pass (Performance 18.2 to 18.4 ms on 26 to 28 November and
1 December) from the 18.5 ms limit. Together with the card's own record (misses on 29 November and 3 December on different courses, passes in between,
High at 18.3 on 1 December and 34.5 on 3 December), this looks like a run that sits 0.1 to 0.3 ms from the limit and tips over with whatever else the
laptop is doing, not a regression from a commit. It also means a retiming at one commit will not settle it: the measurement is the spread.

**Proposed measurement (needs a booking, the laptop alone on the HDMI Dell, rule 8).** `fire-view` and `deep-frames` run five times each at the
current integration tip and five times at `a0f63f625` (1 December, both passed), alternating tip, control, tip, control; report p95 for each run.
If the two sets overlap, the limit is the problem (a margin, or the limit moves to the median of three runs, which is Kyle's call); if the tip is
steadily higher, bisect between the two with the same five-run pairs. About 25 minutes in all.
