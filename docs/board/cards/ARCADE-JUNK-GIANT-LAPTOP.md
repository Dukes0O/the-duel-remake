# ARCADE-JUNK-GIANT-LAPTOP

The short board entry controls current state, ownership, dependencies and locks.

Written by the director on 9 December 2026. Junk Giant round 5 (`cloud/ARCADE-JUNK-GIANT` 28430a6e1) has passed its look,
its suites and its independent review, but twice failed the laptop's `arcade-games` scene, which the cloud line cannot
run. This card finishes it on the laptop. The arcade line has moved on to Raider Run and leaves this branch alone.

## The three faults (the integrator, 9 December)

1. **Span.** "junk-giant: 56.4 / 56.9 frames a second while playing" is the scene's `span < 9` failure: the frame rate
   is fine, but less than 9 s of play is sampled. The lane's quicker start did not cure it on the laptop.
2. **Network.** "junk-giant: network {calls: fetch x 90}". Junk Giant loads the Duel's own GLB files, and GLTFLoader
   decodes each embedded texture by fetching a `blob:` URL, which the scene's recorder counts as a network call.
3. **The 55 floor on a busy laptop.** On clean integration, without Junk Giant, the scene passed 3 of 5 runs: Hold the
   Wall alone gave 51.1, 48.7 and 54.6 frames a second against the 55 floor while other sessions ran.

## What to do

1. **Network: settled by the director (rule 18 review, given here).** In `tools/scenarios/arcade-games.mjs`, let `blob:`
   and `data:` URLs pass the recorder, because they never leave the laptop. Every other fetch off this origin, or outside
   `/assets/`, still fails the scene. The check is not weaker: it still catches every real network request.
2. **Span:** on the laptop, find why the sampled play is short (the game's own clock starting late, the model loads
   holding the first frames, or the recorder starting before play) and cure it in the game, not the scene.
3. **The floor:** run the scene only in a heavy slot on a quiet laptop (no other browser run). If Hold the Wall still
   falls under 55 when the laptop is quiet, that is a real fault in Hold the Wall: find and cure the cause. Never lower
   the floor.

Work on `lane/ARCADE-JUNK-GIANT-LAPTOP`, cut from `cloud/ARCADE-JUNK-GIANT` 28430a6e1 with current integration merged in.

## Done when

`arcade-games` passes headed on the laptop three runs in a row in a heavy slot. The arcade suites, feature-flags,
preview-launcher, review-evidence, the four guards and the build pass. The note says what made the span short. Then
the integrator merges Junk Giant round 5 with this card, and ARCADE-JUNK-GIANT's look stays as judged.
