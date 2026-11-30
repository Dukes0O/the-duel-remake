# RACE-RAIDERS-DOWN

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: combat and physics). Kyle's drive, 29 November 2026: "In regular mad max racing, you can't really
kill the guys who are ambushing you. You should be able to run them over or blow them up with your rocket launcher."
This changes the released game's Wasteland races, so it keeps the lane tier, combat balance and one independent review;
no switch (it is a fault in a released feature, and Kyle asked for it).

## What is true now (Claude, from the code)

The ambushers are the raider camps of a Wasteland race (`src/raiders.js`, `createRaidZones`, three camps at 29%, 55% and
81% of the lap). A raider has 70 health (`COMBAT_TUNING.raider` in `src/wasteland-tuning.js`). Rockets reach them
(`src/combat-projectiles.js`: direct 80, splash 55), and at 0 health they are knocked down, but `knockdownSeconds: 3`
then stands them up again (`src/raiders.js`, around line 419), so a player never sees one stay down. Whether the
player's car striking a camp raider damages him in a race at all is unproven: the run-over path that exists is in world
jobs only (`src/arena/modes/world-job.js`, around line 1397).

## Design, settled by Claude before code

First reproduce both in a headless race (a Wasteland course, memory-only): drive the player's car into a camp raider at
about 60 km/h, and fire one rocket at a raider; write what happens in the change note. Then:

1. **Run over.** The player's car striking a camp raider at 25 km/h or more knocks him flying and puts him **out for the
   rest of the race**. Below 25 km/h it shoves him down as a knockdown does now. The car takes no more wear than hitting a
   small obstacle.
2. **Blown up.** A rocket, bomb or flame that brings a camp raider to 0 health puts him out for the rest of the race.
3. **Out** means he lies still where he fell (flung by the hit's direction, from the existing fighter ragdoll or fall
   pose), fires no more, and is not stood up; the camp goes quiet when all its raiders are out, and its salvage crate
   still works. Knockdown scoring and notoriety count once, as now. No blood or gore for people; a thud, dust and the
   existing knockdown cue (name the cue used for the strike).
4. Only race camps change. Ambush Alley, Home Ground's raids and world jobs keep their own rules (each has its own wave
   or run-over logic); say in the change note that each was checked.

**Fair for a pre-teen:** this only makes the player stronger; raiders' own shooting is unchanged.

## Checks

- A new headless check that proves, on a Wasteland race: a strike at 60 km/h puts a camp raider out for the race and he
  is still down a lap later; a strike at 15 km/h is a knockdown that stands up; a rocket to 0 health puts him out; a camp
  with all raiders out fires no more.
- Every suite naming raiders, raid zones or knockdowns (search `tools/`), `node tools/combat-balance.mjs --check`, the
  lane tier, the replays (if a race fingerprint moves because camp raiders now stay down, re-record it with a one-line
  reason each; Claude reviews it) and `npm run build`. One independent review.

## Claude answers

**29 November 2026, the presentation hook** (the questions file, commit `ddb06ea3b`): approved. A dust-only branch in the
pooled bursts of `src/combat-scene.js`, made by the simulation and only read by the drawing; `raider.down` as an alias
of `night.ash-man.down`, under Wasteland; every zero-health race camper stays out whatever hit him, and a slow car
bump stays temporary. Update the older recovery assertions with a one-line reason each in the change note; Claude
reviews them at the merge.

**29 November 2026, the two Iron Line failures** (commit `1ffa9dc98`): right to keep your scope. Both were Claude's and
are fixed on integration (`429d11eed`: the preview flag and the review note's name); merge `origin/integration/wasteland`
and rerun only `test-preview-launcher` and `test-review-evidence`.
