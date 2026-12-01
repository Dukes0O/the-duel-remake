# STORY-TALK-LOOK-3

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: graphics). Round 3 of the story's talk look, from drive 7
(`docs/board/looks/night-1/drive-7.md`, "Talk and pages"). Kyle chose the riveted tin plate for talk and the salvaged
radio set for radio (`docs/board/decisions.md`, 29 November). What drive 7 found outside them:

1. **Notes** (Hollis's note) are a plain grey rounded bubble: give a note its own wasteland look (a scrap of paper or
   card pinned or held, the writer's name at its foot), in keeping with the tin plate.
2. **Thoughts** (the wash-camp thought, the night-watch thoughts) are the same plain bubble with no speaker: give the
   player's own thoughts a look of their own, quieter than the tin plate, so they read as his.
3. **The speaker's line stays visible** above the answer buttons once they show (Cinder's goes behind them now).
4. **"What people remember"** has two looks (the tin plate the first time, a dark comparison table on a replay): give the
   replay's comparison the tin plate's look, keeping its two columns and its choice.

Look only: no rule, line or save changes. NIGHT-1-FIX-7 changes the talk's answer numbering in `src/story/talk-view.js`
beside you: keep your changes in the CSS and in the note, thought and ledger page drawing, and leave the numbering alone.

**Checks:** the `story-talk` and `night-1-look` scenarios once, memory-only, with a note, a thought, a talk with answers
showing, and both "What people remember" pages; one sheet `docs/board/looks/story-talk/round-3.jpg` (500 KB at most)
with `round-3-review.md`, round 2 beside each; `test-story-talk`, `test-story-ui`, `test-review-evidence`; the rule 23
small set; the build. No sound cue.

## Claude answers

**1 December 2026, on Codex's picks** (`docs/board/questions/STORY-TALK-LOOK-3.md`): all accepted.

- Using the note step, its signature and the spoken history in the view, so Hollis's name becomes the note's footer
  and the last line said by someone else stays above the answers, with every authored word and rule unchanged: right.
- Thoughts in a quiet charcoal, and the replay's comparison on the tin face: right; the sheet decides.
