# CAST-LIST

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: one data file and its test.
**Order:** can start now. It opens `HARM-PEOPLE-RULE`, `PEOPLE-FIRST-SHEET` and `PEOPLE-REBUILD`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 6. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

**For Codex's cloud:** build on `codex/cast-list` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

Kyle, 3 December 2026: "if Dot has a particular character body, that body will be used for Dot. It's assigned to
Dot, and that is Dot. Dot does not get someone else's body because it was convenient at the moment something was
written."

## Build

One data file (for example `src/world/cast.js`) that `sourceFor` in `src/world/story-people-view.js` and `PROFILES`
in `src/world/jobs/story-people.js` both read. For each named character it holds: sex, age, build, clothes, the one
body, and a mark for a main character (anyone a later night needs).

What a player sees does not change in this card. Today's stand-ins are written down as known exceptions, each with
the character, the body borrowed and where: Dot, Clinker, Captain Imre with three bodies, Mr Penny, Gasket and Pim
with two each, Moss with three stand-ins, and about 35 characters who borrow a body. A test fails when two named
characters share a body and the pair is not on the list, and the list may only get shorter.

Nell, Odessa, Wren, Cinder and Vesper are women. Where a character's sex, age or build is not written anywhere in
the story files, put the question in `docs/board/questions/CAST-LIST.md` and leave the field empty, never guessed.

**Checks:** `test-story-people`, `test-crew-fighters`, `test-night-1`, `test-night-2`, `test-under-the-wall`, `test-home-ground`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** review which characters are marked as main, and answer the questions file.
