# ASH-VEHICLES: scout bike, round 1

The soot-black scout shares the accepted Home Ground TC90 geometry and rider fit. The existing Ash rider reaches both grips and pegs. Its heat-blued saddlebag pot reuses the buggy's coal, cinders and shadowless light. The pot, leather carrier and mounts are additions absent from the TC90 photograph; no new reference images were downloaded or generated. The scout and actual Ash checkpoint lead draw the bike behind `ash-vehicles`. The checkpoint uses the lightest existing class, the Sirena. Speeds, health, armour and weapons are unchanged. There is no garage, race or home-car entry.

All 113 suites passed on game commit `0bfd78223`, including the four guards, named vehicle suites and every older suite naming a changed file, with all four full long encounter suites. The build, memory-only browser checks, board and evidence checks passed. Independent review cleared the repeated-pose allocation fix. Exact mesh buffers preserved the Home Ground bike, buggy and crate geometry against `771dedb9c`. Hygiene allows exactly the requested `scout-round-1.jpg`; positive and raw-frame rejection fixtures keep that exception narrow. No assertion or size limit was loosened.

The sheet shows day/night alongside and first sight at 250 m. Quiet Performance with the scout and four buggies moving at night: median 16.7 ms, p95 16.8 ms, longest 16.9 ms; world build 377 ms, on external displays with the laptop panel off. The map timing check failed under shared load, then passed unchanged alone at 14.5 ms against 40 ms; `QA-SCABLANDS-MAP-TIMING` records the follow-up.

Removed: Dusthawk drawings for the scout and Ash checkpoint lead when `ash-vehicles` is on. The Ash bike omits the jerrycan; the Home bike keeps it. No replay fingerprints or world signatures changed. This visual change adds no event or sound cue.

## Merge with integration

The merge with `d86a38c3d` keeps integration's board exactly and preserves every HOME-SNEAKS departure change. Home bike, buggy and crate mesh buffers, transforms and materials match that integration commit. The shared rider helper now exposes its lean reset; the loaded Home rider and departing bike test passes without pose drift. Independent review cleared that repair. The Kelp Coast test now captures the actual App constructor arguments because integration added the Show Night board option; it still requires exactly one provider with the real Kelp Coast function identity. Independent review confirmed that missing, duplicate and wrong providers fail. No game assertion or limit was loosened.

## For Claude to run

- The scout sheet is accepted at round 1. Review the Kelp Coast assertion repair with the merge.
- Drive the scout and actual Ash checkpoint with `ash-vehicles` enabled. The picture scenario is `ash-scout-bike`; `ASH_SCOUT_TIMING=1` selects the headed five-vehicle night sample.
- Run the laptop's join check on the completed merge commit. The ember hauler follows in this lane.

## Ember hauler, round 1

The furnace riders now drive a cut-down flatbed when `ash-vehicles` is on. It is the town's photographed flatbed with the doors gone, the rear tandem axle gone and the bed cut short. A riveted fire basket full of coal rides on the bed, and the cab is open, so the Ash rider shows on the bench with his gloves on the rim and his boots on the floor. Review sheet: `docs/board/looks/ash-vehicles/hauler-round-1.jpg`.

**Searched, picked and why.** I searched the game's own trucks first: the town's `trucks-1.glb` (fire truck, flatbed, water tanker, tow rig) and `trucks-2.glb` (ambulance, dozer, the vane truck and its escort), the Bowl's monster-truck add-ons (`bowl/trucks.glb`, fittings only, no bodies), the convoy tanker, Big Bess and the player's Longhaul and Bully. The card rules out the player's four cars. Big Bess is the gas load's tanker that the Ash Men attack, so the Ash Men driving one would confuse the story. The town flatbed is the right kind of truck, it is carved from four photographs like the buggy and the scout, and its cab already stops at the wings. I picked it. No new model file and no new pictures: `src/ash-ember-hauler.js` reads the existing `trucks-1.glb` through its own loader, which decodes only the flatbed's parts and photographs (the town keeps its own copy and paint). The cab, the fire basket, the bench and every other added piece are drawn in code with the scout's worn-steel finish.

**The cut.** The bed is cut from the photographed 6.6 m to 5.5 m long, so the hauler stays near the 4.4 m box the job cars use for solids; the width stays at the photographs' 2.76 m. Code adds the cab floor, firewall and back wall, a dash with two dead gauges, the steering column and a three-spoke rim with a leather grip, a gear lever, a stitched leather bench, the windscreen frame and a roll hoop. The bed carries a riveted, heat-tinted fire basket with 26 draught holes, round bars, angle-iron corners, chain lashings, a rolled leather cover strapped to one rail, and a heap of coal.

**The band's marks.** The photographed steel is pressed into a narrow soot band round the code-drawn soot, with a faint blue cast; without it the warm sky and ground turned the black olive. Panels, dents and rivets still show. Ash dust stays on the muddiest texels, mostly low on the body, and along the wing tops and bed rails. The basket carries straw, purple and blue heat tints, all dark. Stitched patches of dark bellows leather sit on the bonnet sides, the bench and the cover. No paint anywhere. In the daylight picture the bonnet side measures about as dark as the code-drawn soot and the ash ground; the scout's mid-grey is fixed here.

**At night.** The buggy's burning coals (`fitAshFirepot`) are stretched over the whole basket: a glowing bed with a slow flicker, rising cinders, no shadow-casting light. The draught holes glow with the same fire. The fire's one light stands just above the heap's front, so a faint warm light reaches over the cab's back wall onto the driver's shoulders, the bench and the floor.

**Rider and rules.** `src/world/ash-bodies.js` gains a cab seat beside the scout's saddle: the rider sits upright on the bench, gloves meet the rim (within 1.1 cm), boots meet the floor (within 0.6 cm). The hauler drives with the Bully's truck class (6,500 kg, 5.8 m long), the truck nearest its length; the Longhaul is 6.9 m and 9,000 kg. With the switch off the riders keep the Dusthawk. No speed, health, sight or pursuit rule changed: the new suite runs ten seconds of the furnace riders' chase with the switch on and off and finds every tenth of a second the same. There is no garage, race or home-car entry.

**My choice, for Claude to confirm or undo.** Job 3's `bellows-furnace-rider-1` and `-2` are named furnace riders and were left on the Dusthawk by the buggy round, so they ride the hauler too (one line in `src/world/jobs/everburn.js`). The Long Cold's furnace rider (`night-5-last.js`) stays on the buggy, because the card gives Night 5 to the buggy.

**Size and frame time.** The hauler is 20,134 triangles in 18 draws, plus the coal bed and cinder points at night, and one draw for the rider. It adds no file: the browser fetches the town's 3.3 MB `trucks-1.glb`, the same file the town uses. FRAME_PENDING

**The pictures.** The sheet is laid out like the scout's: the town flatbed's side plate it started from, side, front and three-quarters; alongside by day and at night; the furnace riders at their watch posts above the Steps by day and at night; four haulers moving at night; and first sight at 250 m by day and at night. The watch stands 32 m up and its edge hides the posts from the low ground, so first sight is where the pair comes over that edge down their line: the first point a car's eye 250 m further on can see. At night the two fires give them away there.

**Checks.** CHECKS_PENDING

**Left for a card.** A hand drive of the furnace riders' chase with the hauler, at night. The town's own flatbed has no cab above 1.73 m, no windows and no roof, because of a mask in `tools/blender/town-trucks-1.py` (`mask[:230,:]=False`); the hauler draws its own open cab, but the town truck needs one. The bench and cover take the scout's shared worn-steel finish, which adds rust spots to warm colours, so the leather shows a few rust-brown flecks. The picture scenario takes about three minutes. Unlike the scout's, it has its own entry in `tools/run-browser-scenarios.mjs`, so the night check runs it only when the hauler's own files change, and on Saturdays with every scenario.
