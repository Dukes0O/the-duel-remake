# QA-NIGHT-TIME-LIMIT

**Built (7 December 2026, branch `c/night-time-budget`).** The night now gives its browser stage a stop time of five hours
fifteen minutes after the night began, so the night always has 45 minutes left to write its record, its morning note and
the status page. The browser runner starts no new scene after that time, finishes the scenes already running, and lists
the rest as not run. The next night reads the newest earlier record and runs those scenes first. A night with scenes not
run is never counted as a full-tier pass for a release. Windows' own limit on the task is unchanged. The change note is
`docs/changes/QA-NIGHT-TIME-LIMIT.md`.

**Built, part 2 (7 December 2026, same branch).** Kyle made it a rule that the night tests the impact of what was built.
The night is now full only on Saturday, by hand or with no earlier record; every other night is the usual night, which
compares with the newest night record and picks suites with a new `--tier night` and scenarios by area, with the save
and pay guards and 25 main-game scenarios added every night. 19 picture-only scenes run only for their own files. The
release question is answered by `releaseCover` in `tools/build-status.mjs`. A night that failed is not yet carried into
the next night's pick; that is QA-NIGHT-CARRY-FAILURES fixed 8 December.

**Merged (7 December 2026, Claude).** At the merge Claude took five story and open-land scenes and two that switch on
unfinished work off the main-game list, put seven scenes a player can reach in their place, and added a test that no
main-game scene needs a switch that is off. The card closes when the night of 8 December writes its record inside the
six hours.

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
