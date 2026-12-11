Status: ready for merge (hand drive done on Medium; see the last section)

From the play-tester's Day 3 drive (`docs/changes/PLAY-TEST-OWED.md` section 8 on `lane/PLAY-TEST-OWED`).

- **The wait is shown.** While the car is within 40 m of a standing block on Day 3's road and the flamethrower is recharging, the
  line at the top says so: "The flamethrower is recharging: 8 s. Press 4 again when it is ready." (the key is the player's own flame
  key). When an Ash rider is charging the car the line reads "An Ash rider is coming for your car. The flamethrower is recharging: 3 s.
  Press 4 again when it is ready." The number is the one on the weapon button (`combat.cooldowns.flamethrower`, rounded up), so the two
  agree; when the flame is ready the old lines ("Burn the block: get within 9 m and hold 4.", "Burn him with 4 to send him off.") come back.
  Code: `worldHudModel` in `src/world/world-hud.js` takes `flameWait`; `worldHudFrameModel` reads it from the combat state. Test: the last
  test in `tools/test-day-3-screens.mjs`.
- **The burnt heaps' walking height stays.** The walking cells for a burnt ash bank (`burnt/scrap-low/*` in
  `src/world/barricades-site-walk.js`) are cut from the drawn rubble by `tools/sites-outlines.mjs`, so a walker meets what the picture
  shows, up to 0.9 m. No step on Day 3's road needs a walker on the deck (every road step is a drive; the meetings are conversations), and
  each bank leaves one open half, so a player who steps out of the car can walk past on the open side. Lowering the walking height would
  let a walker stand inside rubble that the picture draws as a heap. Kept, with that reason.
- **Hand drive, Medium, real keys, 10 December 2026, 21:34 to 21:40.** Day 3 from the forge talk, the Girder Bridge chosen, Bess's road
  jumped to its end as the scene `story-day-3` does, the toll refused. On the fought bridge road an Ash rider came for the car. The first
  burn (key 4) put the flamethrower at 10.6 s; the banner then read "An Ash rider is coming for your car. The flamethrower is recharging: 9 s.
  Press 4 again when it is ready.", and went back to "Burn him with 4 to send him off." the moment the button was ready. The line and the weapon
  button gave the same seconds (picture: `docs/board/looks/day-3-burn-wait/round-1.jpg`). The cooldown is kept under `flamethrower` in the
  real game, which was the one open doubt.
- **The wrecked car and the ending.** A second burn did not stop the rider in time: the car was wrecked on the bridge road (armour 65 of 121 to
  nothing), Moss said "Your car can't go any farther. Ride home on Bess's running board.", the running board took the player to Tin Town ("Wrecked.
  Open ground in 4 s." on the deck), the kiln talk ran, and the dawn page read "You refused the toll and fought at the Girder Bridge. Your car
  was wrecked and can't answer the night's alarm."
- **Not seen:** the rider's car left wrecked on the deck itself, and the ash banks' walking height from the ground (the drive never got to the
  banks; the rider took the car first). The heap decision rests on the outlines and the step list, as written above; a hand walk past a bank is
  a card if Kyle wants one.
- **Checks (current integration merged):** `test-day-3-screens`, `test-world-hud`, `test-day-3`, `test-day-3-looks`, `test-gas-load-rules` pass.
  The lane tier (`--changed`, 3 jobs, from PowerShell) passed 56 of 56, including `test-walk-solids`; `npm run build` passes. Left to the night by the
  lane tier: `test-convoy-tanker-art`, `test-night-2`, `test-radio-holdout-home`, `test-radio-home`.
