# RAIDER-FLIGHT-SEEN
Preview car hits thump and throw ash and dust, including slow contacts that recover. Flight uses the raider’s seeded effect stream.
Codex decided to burst rockets 34 m along the heading and shorten shell timing as speed rises. Other fireworks burst low at 41 m. Tumbles disappear after 1.65 s.
Checked source `f9bb7b6e5f13369706ae20a145fab514be648fd6` on base `38329e36e`. Node 22 passed 15/15 suites with memory saves. Production build passed.
Card suites passed: test-race-raiders-fly, test-race-raiders-down, test-raiders, test-night-2, test-p4-audio, test-feature-flags, test-preview-launcher.
Guards passed: core, test-replays, test-combat-replays, test-world-composition. Older coverage passed: test-arena-ambush-alley, test-road-riders, test-night-2-polish, test-night-2-scenario.
Changed assertions: flag count 71→72 pins the new dev switch. The pre-P4 bank hash excludes the new, separately checked thump. Replay fingerprints retained.
Removed: the vertical rocket arc and resting tumble from Preview car launches. Released flight checks still exercise both.
## For Claude to review
Review the speed-scaled timing, first-second tumble visibility and the flag and sound-bank assertions.
## For Claude to run
In memory-only Preview, drive Night 2 from the driver’s seat, listen to the thump and frame-check Performance. The visible and audible result awaits laptop review.
