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

## Design (Claude, cloud, 9 December 2026)

**Why the pad does nothing in a talk.** The app reads the pad in one place, its fixed step, and the step skips the pad
for the whole of a talk that is not walked through (`_simulate` in `src/app.js`). A go at a cabinet is a talk. So during
any talk nothing reads the pad: with `controls-setup` off its Start button never reaches the pause, and the cabinet has
no pad to hear. The keyboard works because its keys arrive as browser events, which the talk view and the cabinet take
before the app sees them.

**1. A pad plays a go.**

- The controls layer, `src/input-contexts.js`, gains an `arcade` set of controls named after the keys a game answers
  (docs/ARCADE.md, "Keys"): up, down, left and right (the arrow keys), fire (Space), use (F) and back (Escape). On a
  standard pad the left stick gives the four directions, A fires, X is use and B is back. Each also takes the menu's
  matching control, so the direction pad moves as well, and a set-up wheel plays with its direction pad and its
  confirm button; use also takes the walking use control. A set-up wheel's Back button is the whole game's pause, so
  at the cabinet it pauses and is not back (changed after the review: at first it did both).
- With `controls-setup` on, each control is read through the player's own setup first, as every other set of controls
  is. A taught joystick plays with its stick (left and right, forward and back), its trigger fires and its thumb button
  is use: new jobs for those three steps of the joystick in `src/controller-layout.js`, and an Arcade group in the
  setup's list so each can also be set by hand. With it off, the first pad is read with its standard buttons, as the
  rest of the game reads it.
- The app reads the arcade's controls only while a cabinet's go is up and the game is not paused, and nothing while
  the controller setup holds the pad. The talk view hands them to the cabinet, which turns each control pressed or let
  go into the key it stands for and treats it as that key:
  - on the start screen the directions choose the initials, fire starts, and back leaves and gives the scrap back;
  - during play the directions, fire and use reach the game, and back reaches nothing, so a stray press never ends a
    paid go (Escape on the keyboard still does);
  - on the board fire and back return to Tin Town, and use does not, so a use button still held as the talk closes
    cannot pay for the next go.
- A stick held through the pause is pressed again when play comes back, and everything the pad holds is let go
  when the game is put away, as the keyboard's keys are. Outside play, a button down as the go comes back from the
  pause, or already down when the screen changes (start to play, play to board), waits to be let go before it counts,
  so the A that closed the pause card never starts a go and a B held as the go ends never skips the board (added after
  the review).
- No game changes: Hold the Wall already answers the arrows, Space and F.

**2. The pad's pause during a talk.** During a talk that is not walked through, the app's step now reads the pad for
its pause and nothing else. With `controls-setup` off, Start pauses the game and, pressed again, carries on, as Escape
does. The pad still walks, drives and opens nothing during a talk, and a button held through the talk is not taken
for a fresh press when the talk ends, nor held: it counts as up until it is let go, so the A that closed a cabinet's
board is not a held jump on the land (the last part added after the review).

With `controls-setup` on (Preview), a talk is a menu for the pad and its Back button already pauses, as before. A
cabinet's go hides that menu, though, and the arcade stands only in Preview, so without more a pad could not pause a
go at all. The same read therefore goes through the setup's own reader too, which lets the pad's pause through only
where no menu holds the pad: during a go its Start pauses, and on the pause card it carries on as it does elsewhere.
An ordinary talk with the setup on behaves as before.

**Checks added** to `tools/test-arcade-cabinet.mjs`: the arcade's controls on a standard pad, a joystick and a wheel
through the controls layer; the cabinet's keys from the pad in each phase; the press again after a pause and the let
go when the game is put away; and through the app's own step, the pad's pause during a talk and during a go, carrying
on again, nothing else from the pad during a talk, and no false press after it. Then the controls suites
(`test-input-contexts`, `test-controls-setup`, `test-controls-help`), `test-arcade-games`, the four guards and the
build.
