# HAND-DRIVE-TALKS

The hand-drive tool (`tools/hand-drive.mjs`) now moves a story talk on and answers its choices with the keys a player
presses, and reads what is on screen from the page's own text. Built 9 December 2026 on Sonnet 5.5 from the card of that name.

## What changed

- `see`: runs the game for 0.4 s, waits for the typed line to stop changing, and prints one line of JSON: a talk
  (`speaker`, `line`, numbered `choices`), the pause screen, or the game with no talk. The reader is
  `tools/hand-drive-talk.mjs` (`readScreen`), run inside the page against its text; no game state is read or changed.
- `talk:next` and `talk:next:N`: Enter as a real key event, once or up to N times, printing each line after the press and
  stopping at a choice. `talk:pick:N`: the digit key for choice N (Digit0 for the tenth); the tool checks the choice is on
  screen first. The digits 0 and 5 to 9 were added to the tool's key table.
- A talk key (`talk:next`, `talk:pick`, or `hold` with Enter, Space or a digit) is refused with "Not sent: the pause screen
  is up ..." when the pause screen is still over the game once the game has gone on. Before this, an Enter sent between talks
  hit the pause screen's focused button and START AGAIN restarted the job (TIME ON THE JOB reset, 9 December 2026).
- Why `see` and not `eval` for reading: the game hands the page no talk while it is paused, and the tool pauses between
  bursts, so the talk is hidden then.

## Checks

- `tools/test-hand-drive.mjs` (new, found by the runner): the reader against a stand-in page (a line, choices by number,
  an undrawn choice, a hidden talk, the pause screen winning), the page-side source standing alone, the choice keys, and the
  tool's usage lines and refusal as text.
- By hand on the Night 5 hearth (first-cut-play tree, private port): `see`, `talk:next:6` through Auntie Solder and
  Cinder's talks and the boy at the gate to its eight choices, `talk:pick:6` and the boy's answer; each with the real game
  running and no pause-screen press. With a stand-in `.pause-help` element put on the page, `talk:next`, `talk:pick:1` and
  `hold:Enter` each refused and left the game paused; `hold:KeyW` was not refused.

## Not done (for a card)

- Walking on foot to a reach marker: the tool turns with ArrowLeft and ArrowRight (about 2.45 rad/s) and walks with W, but
  a straight line from the hearth to the boy's gate runs into a building 11 m short and the fighter stops against it.
  Reaching it took placing the fighter on the marker, which is a change of state. A walk step that routes round buildings
  (or a route list for Night 5's on-foot steps) is a card of its own; until then an on-foot reach is placed by an eval.
