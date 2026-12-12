# CLOUD-REGISTER

Status: ready to merge (one independent review owed: it touches the doorbell)

Kyle, 11 December 2026: cloud sessions are not watched, and sometimes nobody knows one is there.

- `docs/board/cloud.md`: one line for each cloud session running (card, `cloud/<CARD>` branch, session id or "not recorded", start day, who started it). Seeded with the eight cloud branches whose cards are open and claimed on the board: ARCADE-JUNK-GIANT-ROOF-BLOW, RADIO-RAID-MATCHES-DEFENCE, RAID-AND-RACE-SIGNALS, RAID-START-PROMPT, SCABLANDS-LAND-REST, WASTE-CARS-IN-CHASES, WEST-STREET-STANDING, WHEEL-COURSES (FLATBED-SPEED-AND-GEARS has a branch but is still unclaimed). Session ids are not recorded anywhere in the repository, so none was invented.
- `tools/test-board.mjs`: each register line names a card on the board or in `completed.txt`, `cloud/<CARD>`, once.
- `tools/watcher-checks.mjs` (`readCloudRegister`, `cloudStill`) and `tools/doorbell.mjs`: each pass of `watch` reads the register, finds each registered branch's tip, age and change-note status, and rings `cloud-still` once per tip when a branch has had no push for 3 hours and its note does not say "ready to merge". A new push is a new tip, so it rings again only after another 3 still hours. A branch not fetched here (no age) is skipped.
- `docs/CODEX_PLAYBOOK.md` section 15: every cloud brief carries the line telling the session to put its questions in `docs/board/questions/<CARD>.md` on its branch and push; the director keeps the register.

Checks: `test-doorbell` (42), `test-board`, `test-watcher-checks` (40), hygiene.

Review (one independent review), mended: "ready to merge" is matched anywhere in the Status line (real notes say "done, ready to merge"), so RAID-AND-RACE-SIGNALS and RAID-START-PROMPT do not ring; a branch whose local copy is not the remote tip (a failed fetch) is skipped rather than aged wrongly; `test-board` fails when a line of the register starts with "- " but does not follow the form. Said plainly: the age is the tip commit's date, not the push time; and on the first run, or after the doorbell's state folder is wiped, every old registered branch with no ready note rings once (today ARCADE-JUNK-GIANT-ROOF-BLOW and WASTE-CARS-IN-CHASES), since they really are still.
