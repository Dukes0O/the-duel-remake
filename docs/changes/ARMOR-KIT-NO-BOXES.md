# ARMOR-KIT-NO-BOXES

Status: ready to merge

**What changed.** The box-built armour in `src/armor-kit-meshes.js` is gone. While a car's kit file loads the car is
drawn bare; if the file fails or holds no model it stays bare and one line in the console names the file. The old
stand-in loose plate and smoke and fire balls went with the boxes: `combat-effects` already draws smoke and fire on a
damaged car. The five scenes that looked for the box mounts now find the fitted kit. Fitted kits look as before.

**Changed assertions (rule 18).**

`test-armor-kit-visuals`. Before (5 tests): checked the box stand-ins: a registry of 20 mounts, per-car names such as
`armor-kit-N-bull-bar`, `plate-0-0`, `front`, `cage-0` and `crown-0`, loose plates flying from those stand-ins, no
stand-ins on Ash vehicles, and no kit mounted in undiscovered or ordinary races, plus the shared damage sheets. Now (7
tests): checks the same behaviours on the real fitted kit: one `authored-kit` node per car carrying its `kitActor`,
`kit-plate-0`, `kit-cage` and `kit-crown`, a registry of 4, the fitted plate itself flying off as `armor-kit-0-loose-0`,
the tiers, damage, the stock player staying bare, the CPU default of Scrapper, undiscovered races and Ash vehicles
asking for no file. It adds two checks: a kit still loading draws nothing and drops no plate, and a failed kit file
draws nothing and reports once (four cars sharing one file give one report). The damage-sheet test is unchanged. It is
not weaker: every behaviour the old tests held is still asserted, now against the shape the player sees, and two
behaviours are newly covered. What went was the check that the box shapes had particular names, because those shapes
no longer exist.

`test-armor-kit-authored`. Before: asserted that the box bull bar `armor-kit-0-bull-bar` was not visible once the
authored kit loaded. Now: walks the whole car and asserts that no mesh is present except inside the fitted kit. That is
stricter, because it forbids any stand-in shape, not only the one named bull bar.

**Look.** [Round 1](../board/looks/armor-kit-no-boxes/round-1-review.md): fitted kits, critical, wreck and a blocked kit file. [Round 2](../board/looks/armor-kit-no-boxes/round-2-review.md): the player and three opponents in a fight at 00:00.00 and at 00:03.00, and how long kits take to arrive.
Builder's verdict: does what the card asked; no picture from before the change.

**Checks.** 83 of 83 suites pass: `core`, `test-replays`, `test-combat-replays`, `test-world-composition`, the repository rules,
`test-board`, the browser suites and every older suite naming the armour kit, Sal, Warlord, Yeti, arsenal, combat, crew
and boarding. Scenes `armor-kit-visuals`, `armor-kit-purchase`, `blackiron`, `gunn` and `sal-art` pass. A one-off scene
(not kept) answered every kit file with a 404: the fight started, the cars were bare, and one console line named the
file. `npm run build` passes. Checked from base `7bc030cb3`; the newer work on `integration/wasteland` changes no file
this card changes.

**Left.** A kit that fails to load leaves the car bare with one console line and no on-screen message; if a player-facing note
is wanted, that is a small card.

**Removed.** The box builder, the rig socket roots, the plating texture loader in this file and the stand-in plate,
smoke and fire. `scrap-plating.png` stays, because the Bowl uses it.
