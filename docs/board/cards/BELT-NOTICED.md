# BELT-NOTICED

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: it shares Ratchet's rule files with open cards.
**Order:** after `BELT-CORE`. It opens `WEAPON-ROCKETS-RARE`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 3. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle, 3 December 2026: "pulling a weapon out would realistically attract attention".

The game already counts what the people of Ratchet have noticed (`src/world/open/wall-town-notice-rule.js`). A
drawn weapon joins that count: guards raise the alarm sooner. In Tin Town and in Ratchet, townspeople who see a
drawn weapon step back and say so, and a trader refuses to deal until it is put away. A tool in the hand (the
hammer, the wrench) is not a weapon and nobody minds it. Each line a person says is a whole sentence, and each
reaction has its cue.

**Checks:** `test-under-the-wall`, `test-story-people`, `test-home-ground`, `test-open-doors`, `test-open-market-day`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** walk through Tin Town and Ratchet with a weapon drawn and again with it put away.
