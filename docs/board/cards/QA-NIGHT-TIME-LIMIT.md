# QA-NIGHT-TIME-LIMIT

The short board entry controls current state, ownership, dependencies and locks.

The night check of 6 December 2026 (full, `6cfbb7469`) was stopped by Windows at 10:00, six hours after it started,
before it wrote `docs/board/checks/night-2026-12-06.json`, its morning note or the status page. The scheduled task
"The Duel full check" is allowed six hours (`ExecutionTimeLimit` PT6H), and its last result reads 0x41306, "terminated".
The 3 December night took 5 h 26 min; on 6 December merge checks ran beside it from about 06:00, and its browser
stage was still running its last scenes alone when the limit came. Five scenes never ran (lab-restore, lab-view,
lab-walk, open-home-ground and story-kogane); Claude's release check of the same day ran them.

Changing the task's limit changes the laptop's settings, which needs Kyle's word. The other ways: start the night
earlier, or make the browser stage shorter.

Done when a night as busy as 6 December finishes and writes its record, by a way Kyle has agreed to.
