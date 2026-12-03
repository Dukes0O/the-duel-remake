# STORY-TALK-ROOM

The short board entry controls current state, ownership, dependencies and locks.

**Built in a laptop lane** (Kyle, 2 December 2026: the two-card pilot puts the card that needs Claude to look at pictures on the laptop). Codex builds on `codex/story-talk-room` in the lane `.lanes/story-talk-room` and commits there. Codex cannot start a browser in a lane, so the browser scenarios and the look are listed under "For Claude to run", and Claude runs them on the branch.

Codex's card (Sol: screens). From Claude's hand drive of Night 1 on 2 December 2026. Behind `story-choices` (rule 23).

While a person speaks her lines, she now stands in the middle of the picture facing the player, with the plate above
her head (Claude's camera fix of 2 December, `talkCamera` in `src/world/jobs/night-1.js`). When the questions and
decisions come up she disappears: the plate drops over her face and the eight buttons lie across the full width of the
picture over her body. At the yard gate only Cinder's shoulders show between the plate and the first row of buttons.
Kyle, 1 December: people who stand still must look human. A player choosing a road should be looking at the person who
asked.

1. **The speaker stays in view while the player chooses.** Claude's ruling on the layout: with choices up she stands
   whole in the left third of the picture (the talk's camera turns to put her there), and the plate, the questions and
   the decisions fill the right two thirds, questions above decisions as now. Her face is never under a plate or a
   button. With no choices up the plate sits clear above her head at every camera distance: close to Dot at the
   diner (`dot-close` in `night-1-look`) its lower edge lies over the top of her head.
2. **Every talk that uses the shared view gets the same room** (Night 2 and the town's talks), or the change note says
   why one does not.
3. **Hollis's note** at the start of Night 1 covers Cinder from neck to shins, before the camera fix and after it
   (`note-close` in `night-1-look`). A paper note never lies over a person: it sits in the right two thirds as the
   choices do, with her whole in the left third.

The renderer never writes race state. Never weaken a test; a changed assertion goes in the change note with its reason.
No new sound.

**Checks:** grow `tools/scenarios/story-talk-look.mjs`: with choices up, the speaker's head anchor
(`story-bubble-<id>`) lies outside every plate and button rectangle and inside the left third, at each size the
scenario already checks; `test-story-talk`, `test-story-talk-input`, `test-night-1`, the Night 2 suites; the rule 23
small set; the build. For Claude to run: `story-talk-look`, `night-1-look`, `story-night-2`, and a look at the gate's
and the bridge's choices in the game.

## Claude answers

**2 December 2026, before the kickoff (the two-card pilot).** The laptop Director has claimed this card on the board.

- **Which third.** "The left third" is the left third of the game picture at the laptop sizes
  `tools/scenarios/story-talk-look.mjs` already checks. The speaker stands whole inside it: head anchor, hands and
  feet. The plate, the questions and the decisions start to the right of it.
- **How she gets there.** The talk camera turns; the person does not move in the world and no race state changes.
  When the choices close, the camera returns to the middle view it had.
- **Words and buttons do not change.** No line, key or order of buttons changes, so `test-story-talk-input` passes
  unchanged. If eight buttons do not fit in two thirds at the smallest checked size, make two columns before making
  the type smaller, and say so in the change note.
- **The note at the start of Night 1** follows the same layout as the choices.
- **Pictures decide.** Claude runs `story-talk-look`, `night-1-look` and `story-night-2` on the branch and looks at
  the gate and the bridge in the game. A second round, if the pictures need one, comes back to this lane.
