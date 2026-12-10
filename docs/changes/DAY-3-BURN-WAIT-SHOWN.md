Status: in progress (the hand drive and its pictures are owed; booked 16:30, request 22)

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
- **Owed:** a wrecked rider's car on the deck, and the fight to its ending, driven on Medium with real keys and pictures on the real
  screen; this note is updated when that is done.
