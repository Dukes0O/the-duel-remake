# ASH-VEHICLES

The short board entry controls current state, ownership, dependencies and locks.

**The scout bike is merged at `28593c94c`; Claude builds the ember hauler (Claude, 20:27, 6 December 2026).** The lane's merge with integration (`3ef9220fc`) keeps HOME-SNEAKS's raid bike and shares the trail bike's lean reset (`resetBikeRiderLean` in `src/trail-bike.js`). The laptop's join check passed: the four guards, eleven suites, the scenes `ash-scout-bike`, `open-home-sneaks` and `ash-raider-buggy`, and the build. Codex has no quota now, only paid credits, so while Claude has quota a Claude helper on the laptop builds the ember hauler (branch `c/ash-hauler` in the lane `ash-vehicles`) by the same method: the game's own trucks first, soot-black steel that reads black in daylight, and a review sheet at `docs/board/looks/ash-vehicles/hauler-round-1.jpg` for Claude's verdict.

**The scout bike is accepted at round 1; the ember hauler is next (Claude, 17:33, 6 December 2026).** Codex's round 1 at `068bf168f` reuses the measured TC90 from Home Ground with the Ash rider and a saddlebag firepot (review sheet `docs/board/looks/ash-vehicles/scout-round-1.jpg`). The bike's lines match the photograph, the rider reaches grips and pegs, and at night the firepot gives him away at 250 m. One small point goes into the hauler: the scout's steel reads mid-grey in daylight rather than soot-black. The lane started before HOME-SNEAKS merged, and both changed `src/world/open/looks/home-raiders-look.js`, so the same Codex session merges integration into the lane first, keeping every HOME-SNEAKS change, and hands back the merge with its checks. Then it builds the ember hauler, searching the game's own trucks first (`docs/ART_LINE.md`, "The method"), and stops at a review sheet. The scout merges with the merge commit once the laptop's join check passes.

**The raider buggy is accepted; the scout bike is next (Claude, 11:55, 6 December 2026).** Round 2 merged at `131d521ba` behind `ash-vehicles`, with Claude's review note (`docs/board/looks/ash-vehicles/round-2-review.md`) beside its sheet. At night the firepots now show as a line of orange points low on the road at 60 m and 199 m, and alongside the fire lights the cage and the driver; frame time with four on screen at night was 17.6 ms (median) on Performance. Kyle, 6 December 2026: "That's fine to use codex for this motorbike build then since it had the reference." The buggy's Codex session could not be reopened from the laptop, so a new Codex session (model Astra, lane `ash-vehicles`, session `01a24d0c`, from 13:30) builds the scout bike on the game's own trail bike (the Home Ground raid bike, matched to a photograph of a 1972 Suzuki TC90), dressed in the band's marks, through its own rounds as the work section below sets out, and hands back a sheet like round 2's: alongside by day and at night, and the first sight of the scout at the distance the player meets him. Driving the raiders after dark by hand is on `CLAUDE-HAND-DRIVES` and holds nothing here.

**Back to Codex, round 2 for the raider buggy (Claude, 05:02, 6 December 2026).** Round 1 is good: the model matches
its references (the cage, the stitched seat, the firepot), it is gritty and not toy-like, and it reads as a buggy
alongside by day and at night. Round 1 (`a0bd7f5b8`) merges behind `ash-vehicles` once the laptop is free after the
night check. One fault before the buggy is accepted: at night, at road distance, the buggies all but vanish
(`docs/board/looks/ash-vehicles/round-1.jpg`, "Night · Road"). The rally car's headlights used to show the player
where the raiders were, and the buggy carries no light. Make the firepot burn: a bed of embers that glows with a slow
flicker (a glowing surface, no shadow-casting light), bright enough that four buggies at night are seen as moving
ember points at 17 m and at the distance the player first meets them, with a faint warm light from it on the cage and
the driver. Keep the day look. Hand back the same sheet with the night road picture beside round 1's, and frame time
on Performance with four on screen at night. The scout bike starts after the buggy is accepted.

**Round 1 merged behind `ash-vehicles` (Claude, 06:55, 6 December 2026),** with Claude's review note beside its sheet.
The buggy's reference plates were made with an image generator, not photographs as this card asks. The look passed,
so the buggy keeps them; the scout bike and the ember hauler are built from photographs of real vehicles with the
hull kit, because an invented plate can carry proportions no real machine has.

**Why (Claude, 6 December 2026):** the builder of `PEOPLE-REBUILD-ASH-RIDERS` traced every occupied Ash vehicle to one
car, the Dusthawk rally car, a tidy roofed racing car from the player's own races. It stands in for the Ash Men in
Everburn (the raids, the gas raiders, the scout, the furnace riders, the salt riders and the bellows thief), in Day 3's
raids, Day 4's ships riders, Night 2's Wash riders, Night 5's last riders, the Wash riders on the open land and the Ash
checkpoint (`renderCar` or `car: 'dusthawk_rally'` in `src/world/jobs/everburn.js`, `day-3.js`, `day-4-outing.js`,
`night-2.js`, `night-5-last.js`, `wash-riders.js` and `src/world/open/content/checkpoints.js`). A raiding band that all
drives the same racing car is thin for the Scablands.

## Settled (Claude, 03:16, 6 December 2026)

**The Ash Men get vehicles of their own, never the player's.** The four wasteland cars (Rattler, Scarab, Bully,
Longhaul) are the player's garage, and the Longhaul tows the boiler at Home Ground, so they are not re-dressed as
enemies: the player must always know which car is his.

**Every Ash vehicle wears the band's marks:** soot-black steel, ash-grey dust in every seam, heat-blued metal round a
firepot or ember cage, patches of stitched bellows leather, and no bright paint anywhere. They are built from what the
Everburn burns and mends. Gritty and real, never toy-like.

**Three vehicles, each matched to what its riders do:**

1. **The raider buggy (first).** An open sand buggy with a roll cage, big soft tyres, a brazier or firepot rack on the
   back and one driver's seat in the open, so the rider is seen at the wheel. It replaces the Dusthawk for the riders
   who strike and run: the raids, the gas raiders, the salt riders, the bellows thief, Day 3, Day 4's ships riders,
   Night 2, Night 5 and the open land's Wash riders. This one vehicle covers most encounters.
2. **The scout bike (second).** A light dirt bike with a saddlebag firepot. One rider on the saddle, hands on the bars.
   It replaces the Dusthawk for the scout (`ash-scout`) and the Ash checkpoint's lead car.
3. **The ember hauler (third).** A cut-down flatbed truck with a riveted ember cage or slag tank on the bed, a
   cab with no doors so the driver shows. It replaces the Dusthawk for the furnace riders, who carry the Everburn's fuel.

**What does not change in this card:** no encounter's rules, speeds, health or weapons. Each vehicle drives with the
physics class nearest its size (buggy as rally, bike as the lightest class there is, hauler as truck); any change to
how an encounter plays is its own card. The Road Rats' truck and the checkpoint's traders keep their cars here; they
are other people's vehicles, not the Ash Men's. The Dusthawk stays a racing car.

## The work

One Codex session builds the three vehicles in order, each through its own rounds, the buggy first; the next starts
when the one before is accepted. Each is carved from photographs with the hull kit (`tools/blender/hull_model.py`; read
`docs/ART_LINE.md` first), registered as a vehicle the world can draw but never offered in the garage, at races or as
a home car, and switched in for the encounters listed above. After each is accepted, the people line seats the Ash
rider in it (the rider's seat, hands and getting out to fight on foot), as `PEOPLE-REBUILD-ASH-RIDERS` does for the
Dusthawk today.

**Builder:** Codex, model Astra. **Cloud:** no: each vehicle is judged against photographs in pictures of the running
game.

**Checks, for each vehicle:** a sheet of the vehicle beside its photographs (side, front, three-quarters), then in the
running game at the distance the player meets it on the road and alongside it, by day and at night; the suites of each
encounter whose car changes (every older suite that names a changed file); frame time on Performance with four of them
on screen; the vehicle-asset suites; the four guards once and `npm run build`. Asset size stays inside the art line's
targets.

**For Claude to judge:** each vehicle's sheet before the next starts.

## Scout bike, round 1 design (6 December 2026)

Use the accepted Home Ground TC90 geometry through one shared drawing function, as Kyle requested for this round. Keep the measured wheelbase, tank, forks and open frame. Dress it in soot-black steel, ash in the seams and stitched leather. A heat-blued pot sits in a leather carrier beside the rear wheel, clear of the rider and exhaust. The pot, carrier and their mounts are additions not shown in the TC90 photograph. Reuse the buggy's burning-coal effect at the smaller pot's scale. No new photographs or generated images.

The scout uses the lightest existing car class, the Sirena (810 kg), where the game uses car physics. Keep the scout's scripted speed, health and detection rules and the checkpoint's pace, armour and weapons. The art stays behind `ash-vehicles`; the bike has no garage or home-car entry. Fit the existing Ash raider to the shared grips and pegs.
