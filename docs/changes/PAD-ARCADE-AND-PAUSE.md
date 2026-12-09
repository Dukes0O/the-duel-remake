# PAD-ARCADE-AND-PAUSE: a pad plays an arcade go, and a pad's pause reaches the game during a talk

Status: ready to merge

Built by Claude (cloud), 9 December 2026, on `cloud/PAD-ARCADE-AND-PAUSE`, from `origin/integration/wasteland`. The
design is on the card, `docs/board/cards/PAD-ARCADE-AND-PAUSE.md`, under "Design". No switch is added: the arcade stays
behind `tin-town-arcade`, and the pause during a talk is a mend to the released game.

## Why the pad did nothing

The app read the pad in one place, its fixed step, and the step skipped the pad for the whole of a talk that is not
walked through. A go at a cabinet is a talk. So during any talk nothing read the pad: its Start button never reached
the pause, and the cabinet had no pad to hear. The keyboard worked because its keys arrive as browser events, which the
talk view and the cabinet take before the app sees them.

## What was built

**A pad plays a go.** The controls layer, `src/input-contexts.js`, gains an `arcade` set of controls named after the
keys a game answers: up, down, left and right (the arrow keys), fire (Space), use (F) and back (Escape). On a standard
pad the left stick or the direction pad moves, A fires, X is use and B is back. With `controls-setup` on, each
controller is read through its own setup first: a taught joystick plays with its stick, its trigger fires and its
thumb button is use (new jobs for those steps in `src/controller-layout.js`), and a set-up wheel plays with its
direction pad and its confirm and use buttons. A wheel's Back button is the whole game's pause, so it pauses and is not
back at the cabinet. An Arcade group in the setup's list (`src/input-setup-view.js`)
lets each be set by hand. With it off, only pads the browser reports as standard are read, since a wheel read by
standard buttons holds a direction at rest.

The app's new `arcadePad()` reads those controls only while a cabinet's go is up and the game is not paused, and none
while the controller setup holds the pad. `src/render3d.js` hands it to the talk view, which hands it to the launcher
(`src/arcade/cabinet-screen.js`). Each frame the launcher turns every control pressed or let go into its key and treats
it as that key. On the start screen the directions choose the initials, fire starts and back leaves with the scrap
given back. During play the directions, fire and use reach the game, and back reaches nothing, so a stray press never
ends a paid go. On the board fire and back return to Tin Town, and use does not, so a use button still held as the talk
closes cannot pay for the next go. A control held through the pause is pressed again when play comes back. Outside
play, a button down as the go comes back from the pause, or already down when the screen changes, waits to be let go
before it counts. Everything the pad holds is let go when the game is put away, and when the pad and the keyboard hold
the same arrow, the game lets it go only when both have. The pad's keys never join the keyboard's kept keys. No
game changed: Hold the Wall already answers the arrows, Space and F.

**The pad's pause during a talk.** During a talk that is not walked through, the app's step now reads the pad for its
pause and nothing else. With `controls-setup` off, Start pauses the game and, pressed again, carries on, as Escape
does. With it on, an ordinary talk is a menu for the pad and its Back button pauses as before; a cabinet's go hides
that menu, so there Start now pauses, and on the pause card Start carries on as it does elsewhere. The buttons are
still noted through the talk, so a button held through it is not taken for a fresh press after it, and both of the
app's pad readers read it as up until it is let go.

`docs/ARCADE.md` says how a pad and the joystick play, in place of "the joystick comes later".

## What differs from the card

- The card asked for the pause with `controls-setup` off. Checking it on showed the same gap during a cabinet's go,
  which matters because the arcade stands only in Preview, where the setup is on. That case is mended too and written
  on the card before the code. An ordinary talk with the setup on is unchanged.
- The card named no browser scene. A new one, `tools/scenarios/arcade-pad.mjs`, plays a go with a pretend pad alone,
  and is listed in `tools/run-browser-scenarios.mjs` under the files it covers.

## Independent review

An independent reviewer (a separate Claude agent, given the diff and the card, not this note) read the change and
found five faults. Each is mended, and each has a check in `tools/test-arcade-cabinet.mjs` that fails with the mend
taken out.

1. A or B pressed on the pause card was still down as the go came back, and reached the start screen as a fresh
   press, starting the go or leaving it. Now, outside play, every button down as the go comes back waits to be let go.
2. A set-up wheel's Back button is the whole game's pause, and the arcade's back took it too, so pausing a go from the
   start screen also left it. Now back does not take the button that pauses.
3. A button already down when the screen changed counted as a fresh press on the new screen: B held as the go ended
   skipped the board, and X held from the start screen pressed F in the game. Now a button down in the frame before
   the change waits to be let go; a press in the very frame of the change still counts.
4. The A that closed a cabinet's board was masked from the pad's edges after the talk, but not from what the pad
   holds, so the player jumped and kept jumping on the land. Now both of the app's pad readers read a button held
   through a talk as up until it is let go.
5. When the pad and the keyboard held the same arrow, letting go of either let it go in the game. Now the game lets it
   go only when both have.

The reviewer also noted that the setup-on checks drive the app's step and not the menu reader, and that the browser
scene plays only with the setup off and never reaches the board. Both stand as they are: the menu reader is not
changed by this card, and the board's pad keys are checked in the suite. A setup-on browser scene is a fair later
card if the hand drive finds anything.

## Changed assertions (rule 18)

`tools/test-input-contexts.mjs` pins the exact list of the controls layer's sets; it gains `arcade` at the end, as it
gained `firetruck` with TOWN-FIRE-JOB. Nothing was loosened, and every other check stands.

## Checks

Run on `cloud/PAD-ARCADE-AND-PAUSE` with `origin/integration/wasteland` at 1c2e89da4 merged in, in a cloud Linux
container, with memory-only storage throughout.

`tools/test-arcade-cabinet.mjs` passes 398 checks, the new section included. Each of the review's five mends was taken
out in turn and a check failed each time; with each one put back, every check passed.

The lane tier (`node tools/run-tests.mjs --tier lane --since origin/integration/wasteland --also
tools/test-boarding.mjs --jobs 3 --keep-going`) ran 99 suites, and 98 passed. They include the four guards (`core`,
`test-replays`, `test-combat-replays`, `test-world-composition`), the card's own suites (`test-arcade-cabinet`,
`test-arcade-games`, `test-input-contexts`, `test-controls-setup`, `test-controls-help`), the other suites that read
the changed files (`test-story-talk-input`, `test-machine-input`, `test-browser-scenarios` and the rest), and the board
and hygiene suites (`test-board`, `test-boarding`, `test-repo-hygiene`, `test-repo-hygiene-rules`,
`test-review-evidence`). Every replay stays the same byte for byte. The one that failed, `test-full-check`, fails in
its test 42, which starts PowerShell to make a Windows junction; the container has no PowerShell (`spawnSync pwsh
ENOENT`), as FAR-REGION, SCABLANDS-LAND and WHEEL-COURSES also recorded. This card changes neither `tools/full-check.mjs`
nor its suite. The lane leaves three long suites to the night: `test-arena-shove`, `test-convoy-tanker-art` and
`test-first-person-polish`.

`npm run build` passes.

The browser scene `arcade-pad` passes in a memory-only tab with the setup off. A pretend standard pad alone paid
(60 scrap to 50), stepped the first initial (PLA to QLA), started the go, scored 24 in Hold the Wall, pressed B during
play without ending it, and paused and carried on with Start. Its report and picture stay in the run's own
`.evidence/arcade-pad/` folder, which the repository does not keep; the scene writes them again on any run.

## Left for later

- A hand drive with a real pad, and on 25 December with the joystick: whether the stick's half-way threshold suits
  Hold the Wall, and whether the thumb button is the right second button.
- With `controls-setup` on, an ordinary talk pauses on the pad's Back button and not on Start, as before this card.
  Whether Start should pause there too is a question for the controls line.
