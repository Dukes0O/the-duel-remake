# ARMOR-KIT-NO-BOXES

Status: ready to merge

**What changed.** The box-built armour in `src/armor-kit-meshes.js` is gone. While a car's kit file loads the car is
drawn bare; if the file fails or holds no model it stays bare and one line in the console names the file. The old
stand-in loose plate and smoke and fire balls went with the boxes: `combat-effects` already draws smoke and fire on a
damaged car. The five scenes that looked for the box mounts now find the fitted kit. Fitted kits look as before.

**Changed assertions (rule 18).** `test-armor-kit-visuals` was rewritten around the bare car (7 tests).
`test-armor-kit-authored` checks that no mesh is on the car but the fitted kit, where it checked the box bull bar.

**Look.** [Round 1](../board/looks/armor-kit-no-boxes/round-1-review.md): fitted kits, critical, wreck and a blocked kit file.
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
