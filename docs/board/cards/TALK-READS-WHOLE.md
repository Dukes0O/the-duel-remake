# TALK-READS-WHOLE

The short board entry controls current state, ownership, dependencies and locks.

The hand drives of 7 December 2026 (group B on CLAUDE-HAND-DRIVES) found three faults that every open-land storyline
shares. Fixing them helps the Salt Mile, the finds, the road storylines and the friends' threads at once.

- **Lines are dropped.** A beat hands all its lines to the caption queue at once (`say(beatId, beat.lines)` in
  `src/world/open/content/friends-thread-rule.js`), and `src/story/caption-queue.js` drops a line that has waited 6 s
  (`DROP_AFTER_SECONDS`), so a player sees about two lines and loses the rest. Lost on the drives: Lug's terms and his
  soft-salt warning, Hetty's "come to our red lamp", Imre's question at the channel, Maud's third line, all three of
  Parrot's terms in the Pocket, Finch's lines 3 and 4, and Rell's "due tomorrow at dusk".
- **The question comes after the choice.** An automatic talk opens its choice before its lines have shown, and the
  choice screen carries no question (the talk request in `friends-thread-rule.js` sends only `choices`). The queued
  lines then play after the player has chosen. Seen at the night mail radio and channel, the long haul offer, and
  Rell's count and answer (`mail-02` to `mail-04`, `wagon-01`, `wagon-06`).
- **A talk opens and closes at once.** A talk opens within `talkWithin` 3 m but closes beyond `TALK_RANGE` 2.5 m
  (`src/world/open/parts/people.js:51`, used at `src/arena/modes/world-job.js` near line 2624). A player who stops
  2.6 to 3 m away reads "We can talk when you come back." and is never asked to press F (`salt-03`, `salt-12`,
  `dog-05`).

Done when every line of a beat shows in order before its choice, the choice screen repeats the question, and a talk
stays open over the reach it opened at; seen by hand at Lug's tin, the night mail channel and Parrot's Pocket.
Pictures are in Claude's scratchpad `drives-B` until the card is done.
