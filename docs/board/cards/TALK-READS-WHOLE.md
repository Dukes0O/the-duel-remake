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

## The design (settled by Claude, 7 December 2026)

1. **A talk carries its own lines.** When a storyline's beat ends in a spoken choice, the talk that asks it holds the
   beat's lines (speaker, words, and whether a line is whispered or on the radio), as the camp talks in
   `src/world/open/parts/threads.js` and the finds' radio calls already do. The player reads them one at a time at
   their own pace, and the last line stays on screen above the choices, so the question is always beside its answers.
   This covers the friends' storylines (`friends-thread-rule.js`) and the finds (`finds-thread.js`).
2. **The beat calls the player over, once.** A beat whose talk opens at the same moment it is reached says nothing in
   the captions. A beat whose talk waits until the player walks up or presses F says only its first line as a caption,
   to call the player over; that line gives way when the talk opens, so the words are never on screen twice. A beat
   with no spoken choice says its lines in the captions as before.
3. **Lines handed over together play whole.** In `src/story/caption-queue.js` a line waiting behind an earlier line
   that was handed over at the same moment does not grow late; its wait starts when the line before it in its batch
   leaves the screen. A late line from somewhere else is still dropped after 6 s. The answer after a choice, a report
   and a beat without a talk therefore show every line in order.
4. **A talk stays open over the reach it opened at.** A storyline's talk names the reach it opened from (its
   `talkWithin`, or the beat's own reach when it has no talk spot), and closes only when the player is a metre beyond
   it. Other talks keep `TALK_RANGE` as before.

Not in this card: a prompt that tells the player to press F near a storyline's speaker (none exists today), and the
roadblock's plan places (ROADBLOCK-PLAN-AND-GAP).

Done when every line of a beat shows in order before its choice, the choice screen repeats the question, and a talk
stays open over the reach it opened at; seen by hand at Lug's tin, the night mail channel and Parrot's Pocket.
Pictures are in Claude's scratchpad `drives-B` until the card is done.
