# RAIDER-FLIGHT-SEEN

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** yes: its work stays in the flight's own files.
**Order:** can start now. It opens `FOUNDATIONS-FINISH`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, the table "Opponents". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/raider-flight-seen` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Kyle, 29 November 2026: "that'd be a perfect, absolutely perfect way to show the guy flying into the darkness and
explode into a series of fireworks", and "maybe not all of them explode. some might just go flying. others might
explode." Kyle, 3 December 2026, after Night 2: "the ashmen explode, but you can't see the explosion. they just kind
of shoot straight up in the air", and a man hit by a car should "blow off into the distance and explode into a
firework", "not straight up in the air out of view".

Today (`launchRaider`, `src/raider-flight.js:30`): a firework for two rocket men in three and for one other man in
four. A rocket man who bursts has `dx` and `dz` at zero (lines 61-62), so he goes straight up, about 30 m, out of
the driver's view.

## Build, behind a new switch `raider-flight-seen` (`dev`)

1. **Every hit:** a thump (a new cue) and a burst of ash and dust at the car.
2. **The three endings stay.** Two men in three, with or without rockets, are flung low and far along the car's
   path and burst into a firework. The rest tumble away and are seen going for at least a second before the dark
   takes them. A man carrying rockets who bursts climbs ahead of the car, 25 to 40 m along its heading, and bursts in
   the sky in front of the windscreen.
3. **Seen.** A test places the chase camera of a car that keeps its speed and heading. Each burst, and the first
   second of each tumble, must be inside the picture. Nobody leaves the picture upward.
4. **The flight keeps its own random stream**, so replays, aim, waves, drops and car physics do not move.

The same function serves the Ash Men of Night 2's chase and the raiders in races, so both change together.

**Checks:** `test-race-raiders-fly`, `test-race-raiders-down`, `test-raiders`, `test-night-2`, `test-p4-audio`, `test-feature-flags`, `test-preview-launcher`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** a look at night from the driver's seat, a frame check on Performance, and listening to the thump. The switch goes on at FOUNDATIONS-FINISH.
