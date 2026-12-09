# PAD-ARCADE-AND-PAUSE

The short board entry controls current state, ownership, dependencies and locks.

Left over from ARCADE-CABINET-MENDS, found at its merge on 8 December 2026. Take it with the work for the wheel and
joystick that arrive on 25 December.

1. **A pad cannot play a go.** The arcade's games read the keyboard only. A go reads the pad as well, and later the
   joystick, through the game's controls layer.
2. **The pause during a talk.** With a pad and `controls-setup` off, the pad's pause does not reach the game during
   any talk. It pauses the game there as the keyboard's does.

**Checks:** `tools/test-arcade-cabinet.mjs`, `tools/test-arcade-games.mjs`, the controls suites, the four guards and the
build.
