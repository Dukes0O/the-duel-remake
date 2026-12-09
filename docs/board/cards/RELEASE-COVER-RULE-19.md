# RELEASE-COVER-RULE-19

The short board entry controls current state, ownership, dependencies and locks.

From RETIRED-METHODS-AUDIT (closed 8 December 2026). The findings, with their evidence, files, sizes and guards, are in
`docs/board/audits/retired-methods.md`; this card names them by number. Nothing here changes the released game unless the card says so.

Finding C1, the code part (`tools/build-status.mjs`, `releaseCover`). Claude decides which way; Codex may
build it.

**Checks:** the status page's own suite and a status page built in the integration folder.

## Claude answers (8 December 2026): the status page follows rule 19, as far as its records go

The page reads night records. It cannot see whether a lane tier ran since a night, and a night record does not say
whether a failure sits behind an off switch. So the page keeps its plain **yes** or **no** on what the nights alone prove,
and follows the rule wherever the records can:

- The chain starts at the newest full night, whatever its result (rule 19: "the last full night"), not at the newest
  full night that passed.
- A failure holds the answer only until a later night of the chain ran the same thing and it passed ("cured and has
  passed again"). A scene left for time holds it only until a later night ran it.
- A night that did not compare with the night before it is still a plain no: commits between them were never tested.
- When the chain is whole but something is left, a second line names it: the failures not yet passed again (each holds a
  release unless it is behind an off switch), the scenes not yet run, and the lane tier since the newest night's commit
  for the commits after it.

The page never says yes for either thing it cannot see.
