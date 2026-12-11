# NIGHT-5-ROAD-STUCK

Status: ready to merge

Night 5's roads now always offer R to a car that is stuck, and a car that cuts across open ground and rejoins the road at a later marker is not held by the markers it cut out. Two small rule mends in the road's own step code. No save, pay or money changes. No switch.

## What the first-cut drive found, and what was true

- **The R offer never came against a rail.** `watchNight5Car` (`src/arena/modes/world-job.js`) counted six seconds with the accelerator held and the car under 8 km/h, and set the count back to nothing at the first frame at or over 8 km/h. A car held against a rail bounces between 1 and 11 km/h, so each bounce above 8 km/h started the count again and "Press R" was never shown. R itself worked, as the card said.
- **Skipped markers held the step.** The road's markers (`night-5-markers.js`, `takeMarkers`) were taken strictly in order, and a marker only counted when the car came inside its radius (37 m) or passed its line while within 140 m. Cutting 400 m across open ground missed markers 10 to 16 of 17. The car then reached the bridge end, which is the 17th and only counts after the 16th, so the step could not end and nothing said to go back. The marker on screen was one the player could no longer see behind him.

## What changed

- **Stuck means one of two things, with the accelerator held for six seconds.** Slow, as before: under 8 km/h the whole time (a car creeping along a rail). Or still: not carried 2 m from the place the count began, whatever its speed (the place moves with the car once it is carried that far, as on Day 3's road). The bounce at a rail never leaves a metre, so it is "still", and the offer comes at six seconds. A car that really drives (30 km/h along the road, which carries it far over 2 m in six seconds) is not offered it. A car under 8 km/h the whole time still is, as before, even if it creeps. The count is one pure function, `night5StillStep`, so the suite can feed it a bounce. The brake is still left out, as on Day 3.
- **A later marker takes the ones before it.** `takeMarkers` now looks ahead of the next marker: if the car touches a later marker, or passes its line within 140 m of it, every marker before it is counted as passed and the road goes on from that one. The in-order rule stays for a car that drives the road, and a car far from every later marker takes nothing, so being carried somewhere else still does not skip the road. This chose the card's second way out ("not held by markers he can no longer see") over a line that says where to go back to, because there is nothing behind the car to go back to: the road is the one line, and a car that rejoined it ahead has driven past the rest in every way the game can tell. The same rule serves the last night's cold road (`night-5-escape`), which shares `takeMarkers`; its markers have no radius, so only the line rule applies there.

## Checks

`tools/test-night-5-bridge.mjs` has two new sections. 1b: the real 17-marker road with nine taken, the car reaching the bridge end, finishes the step with seven counted as passed; a car that simply drives the road still takes the next marker; a car far from every later marker takes none. 3a: `night5StillStep` fed a rail bounce (1 and 11 km/h, a metre of nudge, throttle held) offers R at six seconds; a 4 km/h creep is offered it; a car driving at 30 km/h is not; a car whose accelerator is let go every four seconds is not.

One existing section of that suite needed its set-up changed, and not its assertions. The truss section puts a car on the bridge deck with no markers taken and measures that it slides along the rail at 190 km/h. With a later marker now taking the earlier ones, a car on the deck finishes the road at Clinker's place and is held for the talk, as a real car that had driven the road would be. The set-up now gives that one run a road whose second marker is out of reach, so the step stays open and the rail is what is measured. The sliding rule itself and every one of its numbers are unchanged, and the "after the step" section that follows covers the car at the real last marker.

On the branch, with `integration/wasteland` (919f74142) merged: the four guards pass (`core` 804, replays 306, combat replays 12, world composition 65), `npm run build` passes, and the lane's 109 other suites pass, among them `test-night-5-bridge`, `test-night-5-last`, `test-night-5-furnace-words`, `test-night-5-furnace` and `test-walk-solids`. The suites the lane left for the night because `world-job.js` changed were run here as well and pass: `test-field-battle`, `test-old-smoke`, `test-night-1-easy`, `test-night-2`, `test-opponents`, `test-radio-home` and `test-test-runner`. The one lane failure, `test-full-check`, is `spawnSync pwsh ENOENT`: it needs PowerShell, which this Linux cloud box lacks, and it fails the same way on the FURNACE-WORDS branch before this card's change.

## Left over

- `story-night-5` is Claude's, and a scene drive of both cases is owed on the laptop: hold the accelerator against the East Road rail for six seconds and read "Press R"; cut across open ground from the first third of the road to the bridge and finish the road.
- A line to the player that is not R's: a car that is nowhere near its next marker for a long while is told nothing more than the arrow on screen. This is not a fault found by the drive. If Kyle finds a player lost on a road that is not Night 5's, that is its own card.
- `test-full-check` (see FURNACE-WORDS) cannot run on this cloud box for want of PowerShell. The laptop runs it.
