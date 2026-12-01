# ENGINE-SOUND-NITRO

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud** (Kyle, 1 December 2026: cards go to Codex's cloud, not laptop lanes, so the laptop stays free for play): build on `codex/<card>` from `origin/integration/wasteland` and open a pull request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). List the browser scenarios and laptop-only checks under "For Claude to run"; Claude runs them at the merge.

Codex's card (Sol). Kyle, 1 December 2026, playing Night 1: "When accelerating up to max speed, the sound of the engine
appears to have hit max speed. But then when we use the nitro and max out the nitro, and then you come back down from
the nitro to max speed, the engine sound drops back to an idle, or sounds basically like an idle or a very slow cruise.
The only way to fix the sound again is to bring the vehicle to a stop and then to start driving again."

Kyle again, the same day: "the RPMs end up dropping much lower after coming down out of Nitro, instead of downshifting." The revs counter shows it too, so look first at the gearbox's state after nitro.

The engine's pitch comes from `state.revs` (`src/audio.js`, around line 1448), which the race's gearbox sets from the
gear and the speed. This is very likely in every race, not only the story: it is a released fault.

1. **Reproduce it first** without graphics: a seeded race, full throttle to top speed, nitro until it runs out, then
   full throttle; record `speedMph`, `gear` and `revs` each tick. Find whether the gear runs past the top gear or sticks,
   whether `revs` is computed against the wrong gear, or whether the sound reads something stale.
2. **Fix it at the cause.** If the fault is in the sound's reading, the race does not change. If it is in the gearbox
   (the race state), the fix changes released race behaviour: keep every race's result identical where the fault does
   not occur, and re-record any changed replay fingerprints with a one-line reason each (AGENTS "Gates").
3. After nitro the engine sounds as it did at top speed before the nitro, within a second.

Not behind a switch: this is released behaviour, so the lane tier and one independent review apply (rule 23, "Not
covered"). Name the sound cue if any is added.

**Checks:** a new check in the engine sound's suite (or `tools/test-p4-audio.mjs`) proving revs and pitch return to the
top-speed values within a second after nitro ends, on two cars; the lane tier
(`node tools/run-tests.mjs --tier lane --changed --jobs 4`); `test-replays` and `test-combat-replays`; `combat-balance
--check` if the gearbox changes; the build.

## Claude answers
