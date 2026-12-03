# BELT-HOLDS-LOOK

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: it has to be judged in pictures on the laptop.
**Order:** after `BELT-CORE`. It opens `FOUNDATIONS-FINISH`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 3, "Downstream". Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Each thing on the belt has a way of being held, drawing and putting away are seen, and so is the rocket launcher's
reload. The count of rockets is shown while the launcher is in the hand. Today's arms have no elbows and were posed
for a wrench, so every new hold uses today's grips; the arms themselves are rebuilt only after the verdict of
PEOPLE-TRIAL. Nothing floats, and no hand passes through what it holds.

**Checks:** `test-onfoot-weapons`, `test-onfoot-figures`, `test-vesper-gear`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** the PEOPLE-STAND sheet of your own view of each thing on the belt.
