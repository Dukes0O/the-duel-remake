# OPEN-MISSION-RACE — question for the Director

May this card add two runtime hooks before the Salt Mile hand drive?
The card currently covers src/world/open/content/race-mission.js, one registry row in
src/world/open/content/mission-kinds.js, and tools/test-open-race.mjs.

1. In src/arena/modes/world-job.js, consume threadCarSpeedCap and cap the player's
   speed at the requested mph while on the soft shoulder. Today the rival slows there
   and the player keeps full speed. The placement request would stop the car outright.
2. In src/sound-bank.js, register open.race.count and open.race.go using distinct
   countdown and start sounds. The count and Go appear on screen, but both are silent.

I recommend extending this card to those two files so the hand drive exercises both
behaviours. Alternatively, keep the current file scope and assign both hooks to a
follow-up card before the race is offered to players.
