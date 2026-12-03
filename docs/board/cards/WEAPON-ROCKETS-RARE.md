# WEAPON-ROCKETS-RARE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: rules and their tests in the weapons' own files.
**Order:** after `BELT-NOTICED`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 7. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/weapon-rockets-rare` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Kyle, 3 December 2026: the launcher "runs out of ammo and you don't know how to reload it".

On the belt the rocket launcher is rare and loud. A shot draws more notice than anything else on the belt, by the
noticing rule of BELT-NOTICED. When the rockets are low and when they are gone, the screen says in one whole
sentence where more can be had, and that place has them. First write in the change note where rockets come from
today in each place the launcher is carried.

**Checks:** `test-onfoot-weapons`, `test-arsenal-core`, `test-arsenal-runtime`, `test-under-the-wall`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** run out of rockets in a town and follow the screen to more.
