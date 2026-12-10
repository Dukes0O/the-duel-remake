# NIGHT-5-LAST-NIGHT-MENDS

The short board entry controls current state, ownership, dependencies and locks.

Found by FIRST-CUT-PLAY's round 6 on 10 December 2026: Night 5's last night, the East Road to the endings, on Easy (the drive tool's default, not Medium as first written)
(`docs/changes/FIRST-CUT-PLAY.md` on `lane/FIRST-CUT-PLAY` at 711353bed, "Round 6"). Four faults, one card, because all of
them are in the last night and share the `story-night-5` lock. Five Cold Nights is Gratian's Christmas present, so these
come before new Night 5 polish.

## What a player meets, and what to do

1. **Dropped, 10 December 2026.** The furnace stopping after one ram was correct: the drive ran on Easy, where one door is
   enough (`doorsToStop` `{easy: 1, medium: 3, hard: 3}`). The hand-drive page starts on Easy unless the tool sets the
   difficulty. Nothing to do here.
2. **The Tin Town raid cannot be finished.** On Easy (so likely worse on Medium; check both), Ash Men that stop 35 to 60 m out neither come in nor leave, so
   the fight runs to its 300 s dawn timer with six alive, and the player cannot tell why it goes on. A rider that has
   stood off for about 20 s either comes in to fight or rides away, and the raid ends when the last one is gone or down.
   The top card says how many are left. Keep the dawn timer as the outer limit.
3. **A dead-end pocket between buildings at about (6002.6, -6.4).** A fighter chasing an Ash Man went in and could only
   leave east; the walk outlines closed every way west and north. Look at the stilt houses and fence there; if the
   outlines close a gap the picture shows open, open it (recut the walk outlines, as every town drawing change needs,
   and run `test-walk-solids`). If the picture shows it closed too, leave it and say so.
4. **A car that overruns Big Bess meets Tin Town's east wall with no room to turn.** Bess then rests and restarts at the
   far end, about 1.5 km back. NIGHT-5-ROADS item 2 asked for a "get back to her" line when the car is more than about
   150 m ahead; if that is merged, check it fires before the wall. Add a turning place at the road's end (a widened apron
   inside the drawn ground, not a new road), or stop the car's lead earlier. Pick one, say why in the note.
5. **The cold-night ending's first picture is a line ahead of its words.** The hearth burns brightly behind Auntie
   Solder while she says it is out and everyone is wrapped in blankets; Cinder's next line says the fire was carried over
   from the kiln. Show the cold hearth for her line, and the lit hearth from Cinder's.

## Checks

`test-night-5`, `test-walk-solids` (item 3), `story-night-5` scene, the four guards and the build. Pictures of items 3, 4
and 5 before and after on a look sheet for the look judge. The laptop's first-cut line plays the raid and the overrun
again after the merge.
