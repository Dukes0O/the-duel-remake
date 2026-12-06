# DAY-4-CRANE-AND-KILN

The short board entry controls current state, ownership, dependencies and locks.

**Found in Claude's hand play of Day 4 (6 December 2026, real keys, memory-only save), after the girders reach the
forge yard:**

1. **The crane step shows the fight panel.** While the player works the forge crane (hook, swing, lift), the screen
   still shows the four weapon slots, the armour bar and the nitro bar. The crane step stands still and has nothing to
   fight; those panels only crowd the picture of the crane and the frame.
2. **The raised tower is never seen.** The step ends 1.2 seconds after the frame reaches the top, and the game cuts
   at once to the kiln conversation on foot, so the moment the tower stands is missed. When the frame is up, hold the
   crane's own camera on the standing tower for about three seconds while its sound plays and the watching townsfolk
   react, then go on to the kiln.
3. **The kiln step starts with a weapon in hand.** For a moment before the kiln conversation opens, the player stands
   in the forge yard with the rocket launcher raised, "HOLD AIM ON A CAR" in the middle of the screen and an arrow to
   "YOUR CAR 33 m". In a conversation step in town the hands are empty and those prompts are hidden.
4. **"Embers baked: 0 of 0".** When the kiln stays cold (here the tower took the day's work), the banner counts zero
   of zero. With nothing to bake, the banner says nothing about baking, or says the kiln stays cold today.

**The work:** fix each at its cause, and say in the change note where each came from (for item 1, whether other
stationary work steps show the same panels; fix those too if they do).

**Builder:** Codex, model Sol. **Cloud:** no: items 1 to 3 are judged in pictures of the running game.

**Checks:** `test-day-4` with a case for item 4, seen failing first; `story-day-4` with a frame of the crane step, a
frame of the standing tower before the kiln opens and the kiln's first frame, each seen failing first; the suites that
name the changed files, the four guards once and `npm run build`.

**For Claude to run:** the crane and kiln by hand.
