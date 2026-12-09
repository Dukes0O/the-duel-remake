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

## Design (Claude, 9 December 2026)

1. **Scrap kept on a quit.** The open land is written to a save in two places: the pause menu's "Home to the yard"
   (`_settleArenaResult` in `src/app.js`, with save points off) and a save point (`_writeOpenSavePoint`). Closing the
   game writes nothing, so a closed game keeps whatever the last of those two wrote. Both now write the world through
   one pure step, `withUnplayedScrap` in `src/world/open/parts/arcade.js`: a go paid for (its launcher up, or paid on
   the tick before) whose game never started has its price given back by the land's own scrap effect, as the refund
   `arcade/refund/N`, in the copy that is saved. A go has started once its game has sent `ready` and the player has
   seen it: the launcher tells the game so through the talk (`{type: 'cabinetBegun'}`), and the outing keeps the go's
   number. A started go stays spent, as it does when Escape ends it. "Restart from last save" and a closed game load
   the last save, which never keeps an unplayed go's scrap.
2. **The world behind the cabinet.** While a cabinet's talk is the outing's step, the whole game is not paused and the
   launcher is on the screen, `src/render3d.js` draws nothing: the window keeps the last picture of the world behind
   the cabinet's dark backdrop, and only the talk view is told its page, so the go ends as before. The pause menu draws
   the world again.
3. **The pad during a go.** The frame already skips the walking and driving controls during a talk, and the talk's
   own menu handler takes the menu buttons while the cabinet is up. The pad readers in `src/app.js` now say it
   outright: while a cabinet's go is up, the pad gives no driving or walking input and starts no action but the pause.
   A suite presses every button of a pad during a go and checks it.
4. **How a new game waits.** Each registry line gets `reach`: `'preview'` keeps the game's cabinet out of the land
   unless the development switch `arcade-preview` is on, which only Preview turns on; `'players'` lets it stand wherever
   the arcade is on. A new game is added with `'preview'` and changes to `'players'` once Claude has played a go of
   it at its cabinet in Preview. Hold the Wall starts at `'preview'`, since the card's own line says the cabinet waits
   for Claude's play. Settled in `docs/ARCADE.md`.
