# FIGHT-WALL

The card names Ratchet and `under-the-wall`. At `1ea7f0e0e`, Ratchet's own-door escape emits `wallTownFightHook` from `wall-town-bell-rule.js`. There is no consumer, encounter step or health rule for that hook. Ratchet's guards still notice, pursue and capture through the town rules.

The implemented wall fight is `runaway/the-wall-fight`, reached from Runaway's `found` scene by standing in front. Its `defend` mission is at Tin Town's west gap, centred at world x=5914, z=0. It runs under `story-choices`. A measured tick requested `missionAsh` against the player, which the arena applies as 25 health damage. A hot swing requested a retreat and left the opponent at 100 health.

Which encounter should FIGHT-WALL build?

- Re-slice this card to convert Runaway's existing Tin Town defence. This is the recommended pick because it matches the existing brand loan, actor cast and both story outcomes. It needs the Runaway mission and shared arena hooks in scope, and coordination with the Night 2 follow-up on shared combat files.
- Keep the Ratchet scope and schedule the conversion with the authored encounter. `STORY-TUNNEL-RAID` puts the run and chase in slice 4 after the currently held trench-and-tunnel slice. An earlier Ratchet fight would need a trigger, combatants and a defined outcome first.

The choice changes which story is playable and which existing outcomes apply. Implementation waits for the Director's scope ruling.
