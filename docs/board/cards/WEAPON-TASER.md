# WEAPON-TASER

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: its look is judged on the laptop.
**Order:** after `WEAPON-BOP-GUN`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 7. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

One entry on the belt. At arm's length it stuns a man for a few seconds, during which he cannot strike or throw. It
has a charge that refills slowly and is shown in the hand. The spark is drawn in code and has its cue. It is not
loud, so it draws less notice than a rocket.

**Checks:** `test-onfoot-weapons`, `test-arsenal-core`, `test-night-1-easy`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** stun a man, wait for the charge and stun another.
