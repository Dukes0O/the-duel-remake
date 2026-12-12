# CLOUD-REGISTER

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 11 December 2026: cloud sessions are not watched, and sometimes nobody knows one is there. Three causes: a cloud
session cannot message the director (a session name does not resolve from the cloud, and the older route returns
HTTP 401); a cloud session sends nothing when it finishes; and the director's session list does not show cloud
sessions, so the session keeper cannot see them either. The doorbell already sees a cloud branch's pushes, its
"ready to merge" note and a question file under `docs/board/questions/`. What is missing is knowing which cloud
sessions exist and noticing one that has gone still.

1. **The register.** A file, `docs/board/cloud.md`: one line for each cloud session running, with its card, its branch
   (`cloud/<CARD>`), its session or task id, the day it started and who started it. The director adds the line when a
   cloud session starts and removes it when the session's work is merged or dropped. `test-board` checks that each
   line names a card on the board or in `completed.txt`.
2. **The still-branch alarm.** `doorbell watch` reads the register and rings once when a registered branch has had no
   push for 3 hours and its change note does not say "ready to merge": "cloud line <CARD> has not pushed for N hours".
   It rings again only after a new push and another 3 still hours.
3. **Questions.** Every cloud brief says: to ask the director anything, write it into
   `docs/board/questions/<CARD>.md` on the branch and push. Put that sentence into the cloud brief template in
   `docs/CODEX_PLAYBOOK.md` and the Claude cloud brief, wherever briefs are built.

Seed the register with the cloud branches whose cards are still open on the board.

Checks: test-doorbell (a still branch rings once; a branch marked ready does not; a fresh push resets it), test-board,
hygiene.
