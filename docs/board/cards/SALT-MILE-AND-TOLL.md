# SALT-MILE-AND-TOLL

The short board entry controls current state, ownership, dependencies and locks.

OPEN-T-SALT-MILE driven by hand on 7 December 2026: the board by day, the stake and the deal read right, and following
Lug within two lengths feels like a race; the deal pays 24 and the rematch works. Not ready:

- **The race.** The gap call lags 1.5 to 3 s and says Lug is behind while he leads (`salt-05`, `salt-07`, `salt-13`).
  Missing the finish gate by 2.5 m gets no word (`salt-06`). Lug runs 26 to 36 m/s against the player's 66, so the
  win is too easy. Lug's car vanishes at the line (`race-mission.js` near line 180) and he then speaks from nowhere
  (`salt-10`, `salt-11`). The rematch repeats "I'm Lug...". Soft salt slows the car to 30 mph with no word.
- **The toll.** Every parked car has a helmeted racing driver in it, Nan's included (`driver.js:8`, `threads.js`
  near line 958); Nan's car is a clean modern Heritage; Sump talks with his back to the player (`toll-01` to
  `toll-05`). The cars sit on the ground.
- **The night mail.** The channel choice opens with no caption and no question (fixed by TALK-READS-WHOLE, 7 December), the
  radio talk opened at 97 mph at the salt fork, and a band of haze crosses the sky at the Whites (`mail-05`).
- **Lug's stake.** Since TALK-READS-WHOLE the last line of a talk stays above its choices. Lug's last line is his
  soft-salt warning, so the stake's terms ("We each put up twelve scrap...") are not on screen when the player
  chooses: put the terms last in `src/story/threads/content/salt-mile.js` (seen in the game page, 7 December).

Design settled 8 December 2026:

- **The gap call.** The call is a caption, and each call waited behind the one before it in the caption queue, so it was
  up to 3 s old when read. Each call now names its own group and gives way, so a new call replaces the last one at once,
  and Lug's gap is called every second instead of every two.
- **Lug's pace.** A real car driven flat out through the drums (a headless run of the game's own car, 8 December) covers
  the mile in 26.5 s at a top speed of 66.8 m/s on the salt; Lug at his old 26 to 36 m/s needed about 52 s. Lug's pace
  is now a share of the player's own top speed on the salt (the figure the salt riders already use): 0.92 on Easy, 0.97
  on Medium, 1.02 on Hard, within 2 per cent either way from the night's draw. He pulls away at 11 m/s each second as a
  car does, instead of starting at full pace, and still brakes for the bend and (on Easy and Medium) runs wide once into
  the soft salt. That makes his mile about 31.5 s on Easy, 30 s on Medium and 27.5 s on Hard: a clean run wins on every
  level, a run with a wobble or a trip into the soft salt can lose on Medium, and Hard wants a nearly perfect line or
  the boost.
- **Words for the faults.** Passing a gate's line outside its drums says "You went outside the drums. Turn back and
  drive between them." (the finish says "You missed the finish. Turn back and cross between the last drums."), once for
  each gate. The first time a race puts the car on the soft salt it says "The salt is soft outside the drums. Get back
  between them."
- **The finish.** When the race is decided (either car crosses the line), the end line is said at once, but Lug's car
  drives on over the line and pulls up 200 m past it, to the left of the strip; the race's outcome, with Lug's and
  Sump's lines, comes when he has stopped (or after 20 s at most). His parked car then stands at that spot for the rest
  of the night, empty, and Lug stands at its door; Parrot waits there too, and Sump stands by the line as before. The
  next dusk his car is back at the start. Leaving the race still ends it at once, and a foul ends it at once with his
  car gone (it is meant to be stuck in the salt; that stays for a later card).
- **The rematch and the terms.** Lug says "I'm Lug..." and why he wrote the board only before the first race; a rematch
  opens "Back for another go? Same stake as before." The stake's terms are his last line, after the soft-salt warning,
  so they stand above the choices.
- **The toll.** A parked car's post can say it is empty, and the renderer then draws no driver in it; the toll's parked
  cars and Lug's parked car are empty. Nan's car is the Rattler, the worn hot rod from the workshop, in place of a clean
  Heritage. While a talk shows its choices its own person stays the speaker (before, nobody was), so Sump keeps facing
  the player instead of turning back to his post. This holds for every standing talk.
- **The night mail.** A radio talk that opens on its own while driving (the night mail's second voice, the only one)
  waits until the car is down to 20 mph, and says once "Slow down to answer the radio." The haze band over the Whites at
  night is the open land's night lighting, not this storyline: it goes to its own card, WHITES-NIGHT-HAZE.

Done when a hand drive races Lug to a close finish he can win, the toll's cars are empty and worn, and the night mail
reads from the seat. Pictures are in Claude's scratchpad `drives-B` until the card is done.
