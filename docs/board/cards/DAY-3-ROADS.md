# DAY-3-ROADS

The short board entry controls current state, ownership, dependencies and locks.

**13:22, 5 December 2026 (Claude): `NIGHTS-GROUNDWORK` is merged, so this card can start in the same session, from
`integration/wasteland` as merged.** One small thing from its review, to do in this card's first hand-over:
`missionNotes()` (`src/story/mission-board.js`) builds its rows again on every call, and the board asks for them on
every step. Build them once for a set of switches and freeze them, as the old table was.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: the roads are driven and seen in a real browser.
**Session:** the session that built `NIGHTS-GROUNDWORK`, starting from that merge. It goes on to `DAY-3-MESA`.
**Design:** [Five Cold Nights](../../story/five-cold-nights.md), section 12 for every scene, line and choice, section 5
for the surround, section 17 for where the chapter starts and ends and the names it writes.

Day 3, "Bess goes for gas", with the three ways that are driven. The fourth way, under the mesa, is the next card.
Every line of dialogue is in section 12 and is spoken as written.

## What it builds

1. **The chapter's row** in `src/story/chapters.js`, for night 3 of the ledger, behind a new switch `story-day-3`
   (`dev`). Its files are its own: `src/world/jobs/day-3.js`, `src/world/jobs/day-3-rule.js` and
   `src/story/scenes/day-3.js`, each under 450 lines.
2. **Scene 1, the forge yard at first light:** Moss, Cinder and Auntie Solder, then the map of the Scablands with the
   ways drawn on it and what is known of each. The four questions cost nothing. The ford is offered only if the
   Walkers are Friendly.
3. **The run as three stretches** of two to three minutes each (leaving the well, the crossing, the last kilometre
   to the gate), with the empty road between them passed in one line of text. A full tank is 100 gas and bakes five
   embers. Build it on what exists: `gasRunJob` in `src/world/jobs/gas-run.js`, the holes, plugs and weeping of
   `src/world/jobs/gas-load-rule.js`, and the riders of `src/world/jobs/rider-rule.js`.
   **Do not call `gasRunAvailable`.** Day 3 needs no Everburn job won and does not read `scablands-runs` or
   `story-everburn`.
4. **The Girder Bridge.** Two banks of ash across it (Night 1's banks), men on the girders above with sacks, and
   Clinker in the road. Pay the toll of one ember, fight Bess across, or turn back for the long road and drive the
   last kilometre in the dark. In the fight, about three minutes: burn the two banks, keep the riders off Bess, and
   ash that lands on a hole stops it being plugged.
5. **The long road by the ships.** Captain Imre is a lamp on a ship's rail and a voice. Three answers. Then the
   raids, by the feud: one at Watching, two at Raiding, three at Hunting, three riders in each, who ram Bess, shoot
   and can wreck the player. With the ships' watch they are on the map a full minute early.
6. **The South Ford by night,** about two minutes with nobody against the player. Dace walks ahead with a lantern,
   the player drives ahead of Bess at walking pace and Moss follows the tracks exactly. Off the lantern's line Bess
   drops a wheel and weeps gas until she is pulled out. She comes home with about three quarters of her gas at
   best. If the ledger holds `ash-men-know-south-ford`, the Ash Men are waiting at the ford.
7. **The close at the kiln:** the count rises on the screen, Cinder says what the gas baked, and the scene banks
   night 3.
8. **The ways to lose,** each as section 12 writes it: Bess home nearly dry, Bess stopped and towed in at dawn (then
   the asking goes the other way, and only somebody holding an unburned ember can lend one), the player's car wrecked
   (home on Bess's running board).
9. **The day's outing.** The run reserves the outing (`reserveOuting` in `src/world/open/day-rule.js`). If the outing
   was already spent in the open land, Scene 1 says Bess stays in today, and the day closes with one ember burned
   and none baked.
10. **The ledger,** by the names of section 17: the toll, the fight, the promise to Captain Imre with its due night,
    the watch, the Deck Folk's word, the feud up or down, the Walkers' watch counted as paid.

## Settled here

- **The fourth way is drawn on the map and is not offered until `DAY-3-MESA` is merged.** Do not show a row the
  player cannot choose. The switch `story-day-3` is turned on only when both cards are merged and played by hand.
- **Rook rides with Bess only if the ledger holds the fact that his lost car was fetched.** No story writes that fact
  yet, so read it if it is there and build no way to earn it.
- **People without a rebuilt body** (Captain Imre needs none) use what `src/world/cast.js` gives today. The bodies
  come from `PEOPLE-REBUILD-LATER-NIGHTS`.
- **Kyle, 5 December 2026:** no hand weapon ends a man at full health with one hit. The riders and the men on the
  girders take the figures of `src/world/jobs/foot-fight-rule.js` and the riders' rule as merged.
- No new cue. Day 3 plays cues that exist. If a scene needs a sound that has no cue, say so in the change note.
- If anything here would change the shape of a save, stop and say so. The ledger's `marks`, `made` and `promise`
  already hold everything this card writes.

## Checks

New `tools/test-day-3.mjs`: each way from a named ledger, each answer's writes to the ledger, each way to lose, the
close's count from the gas brought home, the outing reserved, the ford refused without the Walkers, and the same
seed giving the same day twice. New browser scenario `tools/scenarios/story-day-3.mjs` with memory-only storage,
which takes the forge yard, the map, the bridge, the ships' lamp, the lantern at the ford and the kiln.

Also `test-run-gas`, `test-story-chapters`, `test-story-ledger`, `test-open-state`, `test-mission-board`,
`test-night-1.mjs`, `test-night-2.mjs`, `test-p4-audio`, `test-sound-bank`, and, because a switch is added,
`test-feature-flags`, `test-preview-launcher`, `test-course-kit`, `test-review-evidence`. The four guards and
`npm run build`. Never run `test-run-gas-medium.mjs`, `test-night-1-easy.mjs` or `test-everburn-easy.mjs` here. If
this card adds a suite that drives a real road for more than five minutes, put it on the night-only list in
`tools/run-tests.mjs` and say how long it took.

Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

## For Claude to run

The scenario in a real browser. Then each of the three roads by hand on Medium with sound: the toll paid and the
bridge fought, the long road with and without the watch, the ford on and off the lantern's line.
