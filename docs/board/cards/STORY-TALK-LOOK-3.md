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

## Codex decided (Claude to review)

- Hollis's note uses a clipped, folded paper scrap, with its existing final name at the foot. The note step and
  existing signature identify it in the drawing; no scene or saved data changes.
- Thoughts use pale italic Special Elite on charcoal, with a quiet pencil-like edge and no speaker plate or rivets.
  Paper is #d5c39c, paper ink #28251e, charcoal #202625, thought text #eee5d0, steel #b4b8bc, and rim #74797d.
- The options page draws the last non-player line from its existing history. A vertical stack keeps that line,
  the weighed thought and the answer grid separate. Words stay left aligned and retain their current type size.
- The replay uses the first telling's steel face, rim and title type. Its two columns, warning and buttons keep
  their words, actions and keyboard handling. No new game event or sound cue.
- Round 3 compares the current pre-change drawing (round 2 plus intervening fixes) with the new drawing at 720p
  and 1080p: note, thought, Cinder's full answer grid, first telling and replay. The existing look scenario and
  sheet recipe cover these specimens; the ordinary story-talk and night-1-look scenarios still run once.
- The design keeps Kyle's tin and radio choices. Paper is reserved for a written note; thoughts have no metal
  frame. These material differences identify how the words reach the player without adding labels.
