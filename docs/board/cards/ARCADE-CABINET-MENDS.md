# ARCADE-CABINET-MENDS

The short board entry controls current state, ownership, dependencies and locks.

Left over from ARCADE-CABINET-1, found at its merge on 8 December 2026. Behind `tin-town-arcade` (dev). The cabinet
stays switched off until Claude has played it and Kyle and Gratian have tried it.

1. **Scrap kept on a quit.** Quitting from the pause menu while the cabinet's start screen is up may leave the go's
   scrap spent with no go played. A go that never starts gives its scrap back on every way out, the pause menu's quit
   and a closed game included. This touches scrap, so it needs one independent review, recorded in the change note.
2. **The world behind the cabinet.** The 3D world keeps drawing behind the cabinet's screen during a go. Stop drawing
   it, or dim and hold it, so the go has the screen to itself and the laptop does not draw two scenes.
3. **The pad during a go.** Gamepad buttons other than the ones the game uses still reach the on-foot controls during
   a go. During a go, only the cabinet reads the controls. The joystick and wheel sitting on 25 December checks this
   again.
4. **How a new game waits.** Settle in `docs/ARCADE.md`, before the switch goes on, how a later game added to the
   registry stays out of players' reach until Claude has played it (for example, a registry field that keeps it in
   Preview only), and build that field.

**Checks:** `tools/test-arcade-cabinet.mjs` and `tools/test-arcade-games.mjs` with a test for each fault, the four
guards, `test-feature-flags`, the `arcade-games` and `look-arcade-cabinet` scenes, and the build.
