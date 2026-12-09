# Junk Giant, round 1: the first playable slice (9 December 2026)

Sheet: `round-1.jpg`, drawn by `tools/junk-giant-look.mjs` with the game's own `screen.js` from real goes of its own
rules, played by the scripted player (`tools/junk-giant-bot.mjs`), the second player dropping in a second after the day
opens. Its six pictures: a Tin Town day with the Junk Giant and Big Henny both climbing, a building coming down with
both monsters alive, Big Henny mid-peck and eating, a Kestrel helicopter over a Ratchet's-wall day, the day's count, and
the Giant out of health with the continue asking.

This is slice 1: everything is drawn in code with plain shapes so the game can be played and tuned. Slice 2 swaps the
buildings, cars, people and helicopter for sprites rendered from our own models; the two monsters stay drawn in code.

What the slice already does (rules suite: 168 checks; the scene `arcade-games` plays it in a real browser): climbing and
punching windows in two punches, buildings falling at 40% holed, eating people and food to heal, harmful windows, guards,
trucks and helicopters firing back, monsters punching each other, a monster shrinking when its health runs out, the
continue (9.9 seconds), two players, and days with a bonus day every fourth. Player 1: arrows or WASD, Space punches, F
jumps. Player 2: I, J, K, L, U punches, O jumps.

Not yet: the sprites (slice 2); the cabinet's continue and second row (slice 3, with its independent review). Until the
cabinet answers, a continue asked inside it counts as refused after 1.5 seconds; opened alone in a tab, the page answers
yes itself.

Known rough in this sheet: the falling building only sinks behind the monsters (its slice 2 look is a lean and a dust
cloud); Big Henny's peck is a head dart that is hard to read in a still.
