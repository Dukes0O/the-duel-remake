# WATCHER-READY-NOT-MERGED

The short board entry controls current state, ownership, dependencies and locks.

Kyle asked on 10 December 2026 whether the Watcher should catch finished work left unmerged. Three Codex hand-backs
(SHOW-NIGHT-CHALLENGE-BOUT, RADIO-WANTS, PEOPLE-PHOTOS-REST) said "Status: ready to merge" from the morning and sat
8 to 12 hours unrouted, holding up 13 Codex cards. The Watcher's exit alert fires once; nothing looks again.

Add a check to `line-watch.mjs`: any `codex/*`, `lane/*` or `cloud/*` branch whose change note for its card starts
"Status: ready to merge" and whose tip is not on `origin/integration/wasteland` after 3 hours is reported to the
Director, once per tip, naming the card, the branch, the tip and how long it has waited. A card the Integrator has
booked (a laptop-turn booking naming the card) is reported as booked, not as waiting. The Watcher still builds nothing
and merges nothing.

Checks: a `line-watch` test with a ready branch past and under the 3 hours, a booked one, and one already merged; the
board and hygiene suites.
