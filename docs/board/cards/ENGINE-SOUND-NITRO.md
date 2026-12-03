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

**2 December 2026, review of pull request 135 (`c67ee7597`): not merged. One more round, on this branch and this pull
request (Sol).** The laptop suites passed on the merged tree (`test-audio`, `test-course-kit`, `test-earned-cars-ui`,
`test-medals`, `test-full-check`, the build), and on the flats the gears do step back down. The independent reviewer
then drove the base and the branch side by side, 19 cars, 120 steps a second, and measured four faults:

1. **The gear changes on every step, with a shift sound each time, while the nitro key is held and nitro is refused**
   (off the road, a Bowl flight, a lock). Falcone F42: 7 steps in a row. McLaren F1: 43 steps in a row and 68 shift
   sounds where the base makes 8. 15 of 19 cars. The rule at the start of the step widens the upshift point only when
   the key is up; the rule at the end of the step asks only whether nitro is burning. They answer each other.
2. **A brake tap of 0.15 s, or one step of rising speed, in the 5.5 s after nitro cancels the cure for the rest of the
   drive.** The F42 then ends in 4th at 0.552 revs, as on the base.
3. **The check "within a second" passes with the fault still there.** One second after nitro ends the base and the
   branch are both in 5th at 0.882 revs. The F42 is back in its gear after 5.53 s and the Titan after 2.07 s.
4. **Lifting off on the road after nitro changes a released race where nothing was wrong.** The McLaren F1 shifts
   down and coasts at 0.99 to 1.00 revs for 3.3 s (base 0.86); 3 of 19 cars differ.

The replay fingerprints did not move because the replay holds one 1 s nitro press. They prove little here.

**The rule, settled.** The fault is not nitro's. The automatic box holds a gear until 0.55 revs, and ground that limits
speed can hold a car between 0.55 and 0.96 revs in a gear two too high. Nitro is one way to arrive there; arriving
fast on slow ground is another. So the cure remembers nothing:

- Take `_nitroUpshiftGear` out, with the widened upshift point and the end-of-step recovery.
- **Kick-down.** On a step with the throttle on, the brake off and nitro not burning, when the ground is holding the
  car's speed or pulling it down (the speed is at or above what this ground allows this car: the surface's top-speed
  share, its cap, the off-road limit, the sea floor), the automatic box shifts down one gear if the lower gear would
  turn at 0.96 revs or less. One shift a step at most.
- **No hunting.** The lower gear lands at 0.96 or less and the upshift needs more than 0.96, so the two cannot answer
  each other within a step. The F42 sits at 0.958 on the flats, which is close: the box also makes no kick-down within
  half a second of its last automatic shift. That counter is race state: built where the car's state is built, reset
  where the gear is reset, counted in steps.
- **Throttle up, brake on, manual box, reverse, a knock, pit service:** the base rules, unchanged. With the
  engine-curve switch on, say in the change note whether the fault shows; if it does, the same kick-down with
  `ENGINE_CURVE.autoDownMaxRevs` as the limit.
- **Road races do not move.** On the road the ground allows the car's own top speed, and there the lower gear cannot
  carry it. Prove it for all 19 cars; name any car whose lower gear could.
- **A race that runs wide onto dirt at speed with the throttle down will now shift down.** That is the same fault
  cured. Re-record any replay that moves, one line of reason each (AGENTS "Gates").
- **Known and accepted:** the cured car is up to 6 m behind the stuck one after 7 s, because pull falls away above half
  revs. It is the car the player would have had without nitro.

**Acceptance, restated.** Kyle's "within a second" becomes three things a check can hold on every step: after nitro
ends with the throttle held, the box is never, for longer than half a second, in a gear whose lower neighbour would
turn at 0.96 or less while the ground holds the speed; the revs on the way down never fall below the lowest value you
measure on the cured car (pin it; the base sags to 0.55); when the speed settles, the gear and the revs are those
before nitro.

**Checks, in `tools/test-audio.mjs`, in place of the second check:** the every-step rule above on the F42 and the
Titan; the same drive with a 0.15 s brake tap one second after nitro; the nitro key held while nitro is refused off
the road, with no two shift sounds inside half a second; nitro, a 4 s lift on the road, throttle again, on all 19 cars,
with no gear change during the lift except below 0.55 revs; 60 s on the Scablands flats after nitro with a steady
weave, counting the shifts. Then the lane tier, `test-replays`, `test-combat-replays`, `combat-balance --check` and
the build. Take integration's `docs/board/STATUS.md`; the branch carries the cloud's copy.
