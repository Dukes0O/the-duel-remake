# The current plan (written 16 November 2026; the Everburn rows brought up to date 17 November, night)

This page replaces every earlier run plan. The rules are in `AGENTS.md` and `docs/HOW_WE_WORK.md`. Kyle's direction is in
`docs/board/decisions.md`: draw in code before building model files, a boss needs a reason, a new world or story stays
off until Claude has driven it by hand and Kyle has tried it, and (16 November) checks are sized to the card.

Kyle, 16 November: the changes to how we check are made; build again, and look back in a few days to see whether more
of each day now goes into play and pictures.

## Kyle's holds and one-time plans (moved here from decisions.md, 2 December 2026)

A hold stays until Kyle lifts it. Delete a line here when its work is done or Kyle has given the word.

- **Show Night:** round 3 is held until Gratian has played the existing nights and Kyle gives the word.
- **The story of choices:** Claude maps the choices and works a chapter in full, and Kyle reads the design before the
  mechanics and art are built.
- **The Everburn (EVERBURN-REMAKE):** Kyle tries the remade jobs before Gratian finds them.
- **Five Cold Nights:** Claude drives Nights 1 and 2, then Kyle and Gratian play both. What they find is resolved before
  Day 3, Day 4 and Night 5 are carded.
- **The Dig:** on hold pending Kyle's decision.
- **The mission board and Under the Wall:** the Director designs the board. Fable designs Under the Wall at high effort.
- **The helicopter:** its story, and how players discover courses from the air, still need Kyle and Gratian.
- **Blender model cards:** a new one waits for Claude's list of places where code-drawn work would help. Kyle exempted
  the Bully and the desert and city wildlife on 19 November.

## For the Codex director, 1 December 2026

Kyle played Night 1 and asked that Codex's cards go to Codex's cloud rather than laptop lanes, so the laptop stays free
for play. Ready for the cloud, in this order: **ENGINE-SOUND-NITRO** (a released fault: the engine drops to idle at top
speed after nitro; lane tier and one review), **NIGHT-1-COMBAT** (weapons that hit in the Scablands, riders who fight;
after NIGHT-1-PLAY-FIX merges), **NIGHT-1-MARKERS** (no moving rings, a pot that never vanishes; after
NIGHT-1-PLAY-FIX). Each card says what to list for Claude to run. NIGHT-1-PLAY-FIX and STORY-PEOPLE-BODY-FIX are in
laptop lanes already; the words of Nights 1 and 2 are being rewritten by Claude's prose session.

## Overnight, 29 to 30 November 2026 (Kyle: "we're now ready for overnight run for you two")

**Codex, six laptop lanes running** (each card's own model; a capacity stop is retried later on the same model, never
switched, Kyle 29 November): HOME-GROUND-13B the Iron Mule part two (Sol), RACE-RAIDERS-DOWN (Astra), the SHIPS-SCENE
load-size fix (Astra), STORY-TALK-LOOK (Astra), STORY-NIGHT-1 (Sol), PREVIEW-STORY-START (Sol).

**As a lane merges, the next starts** (one per lock): RACE-RAIDERS-FLY after RACE-RAIDERS-DOWN (Kyle's "over the top on purpose"); IRON-LINE-LOOK-4 after 13B; DECK-TOWN-LOOK-2 (the lamp, the
lockup, the interface bars; Claude writes it) after SHIPS-SCENE; HOME-GROUND-14 The Polite Raid and the Ships in the Sand
jobs on Home Ground (Claude designs both tonight) after 13B.

**Claude, every check-in:** judge each lane by its log's last line; merge what is finished with the merge's checks plus
`test-feature-flags`, `test-preview-launcher`, `test-review-evidence` where a switch or a sheet is added; answer
questions on the card; start the next card in a freed lane while the disk stays above 20 GB. Between check-ins: write
the cards above, and the mission board itself (STORY-MISSION-BOARD), while the tunnel raid mission is designed by Fable at high effort in
its own session (Kyle, 29 November; Claude merges that branch when it reports); once PREVIEW-STORY-START is merged, drive Home Ground's chapters 11 to 13 by hand with
`tools/hand-drive.mjs`, then Night 1 once it is merged, and card what the drives find.

**The night check, 04:00:** full (shared files changed). No heavy job, merge test or drive from 03:45 to 06:30; Codex's
briefs say the same. From 06:30 Claude reads it and cures or cards each failure (rule 13). If it passes, Claude releases
its commit to the live game as Release Manager (rule 18): the combo text fix, the career restore's removal and whatever
else that commit holds; work merged after 04:00 waits for the next night. Kyle reads the release note in the morning.

## Who does what

- **Claude:** design, drawing code, story, the first example of each new kind of thing, and every verdict, by looking at
  pictures from the game and by driving by hand.
- **Codex:** the code of a settled card, its checks and its independent reviews, each card in its own lane. **Each Codex
  card names the model that builds it** (`model:` on the board, and the card's second line): **Astra** for graphics and
  physics, **Sol** for the rest (Kyle, 20 November 2026). Whoever writes a card for Codex sets it. The 55 Codex cards
  written before that day have none yet: set one on each before Codex starts it.
- **Sonnet helpers** (started by Claude, each in its own copy of the repository when it writes code): work that needs a
  real browser, redrawing to an accepted example, gathering pictures and play facts, routine fixes.

## Now, in this order

| Work | Card | Where it stands |
| --- | --- | --- |
| **Show Night round 2, first (Kyle, 20 November)** | BOWL-SHOW-2 | Designed 20 November after a hand drive, and cut into slices: BOWL-WALLS and BOWL-TRICKS start now (Codex), BOWL-CAMERA and BOWL-SOUND-CRUSH start now (Claude); then BOWL-HUD, BOWL-CRUSH, BOWL-OUT-SIM, BOWL-RIVALS-2, BOWL-TRICK-SCHOOL, BOWL-WEAPONS, BOWL-REX-2, BOWL-JUMP-EVENTS and BOWL-NIGHTS (Codex), and BOWL-OUT-LOOK, BOWL-WEAPONS-LOOK, BOWL-REX-LOOK and BOWL-SOUND (Claude). Nights 1 to 5 are the first release (BOWL-FINISH). Kyle answered the same day: the tour (BOWL-TOUR, nights 6 to 8) is at the Titan Monster Arena, and the tricks are for every vehicle that can play there (BOWL-TRICKS-ALL) |
| The Everburn's first four jobs, remade | EVERBURN-REMAKE | All on integration, hidden (17 November). **Job 1, Hot Delivery:** someone on every way, the car no longer sinks. Owed, Claude's: a hand drive of each way with sound, then Kyle's second try. **Job 2, Light the Town:** remade and played to its end by hand three times; slice 13 cured the hand plays' faults and slice 14 drew the evening, the windows and the lamps' glow. Owed: Ash Men figures that do not read as toys; then Kyle's try. **Job 3, Run Him Down:** finished by hand once. Owed: the gate shown to the driver, Cinder's line only at the furnace, a hand drive of the pass through the wrecks; then Kyle's try. **Job 4, Slow Ride:** finished by hand once (91 gas). Owed: a look at the arrival, Moss and the hose drawn; then Kyle's try. Nothing is switched on before Kyle has tried it. Codex's allowance was out on the night of 17 November (back about 08:40 on the 18th): Claude built slices 13 and 14 |
| The Dig as a toy in the Scrapdome yard | DIG-YARD-TOY | Slices 1 and 2 merged 16 November, switch `the-dig` off. Claude played it and its seven findings are cured. Owed, Claude's: a pale ring at a heap's foot (cause not found; the card says what was ruled out), one frame check in the Dig yard, then Kyle's try. The roller and the paver are left out until MACHINE-ROADS has their models |
| The nightly check's known failures | QA-STANDING-BROWSER | A Sonnet helper found none of five was in the game: four checks cured on its branch (arena-shove, drive-lesson-run, p4-audio, and arsenal-wave1-audio passes alone). ski-finish still timed out on a busy laptop and is with the helper again, with frame-pacing's wrong file path and deep-frames leaving the nightly browser step. Not merged yet. The frame stage's 34 ms readings are two refreshes of the screen (the screens were not set to one) |
| No credit loss for an Easy defeat | EASY-NO-PENALTY | **Merged 16 November.** Reaches the live game with the next release. Claude still owes the check of whether an earned car has a limit on where it drives |
| The Scablands as a place | SCABLANDS-LAND | The well, the Dead Mall and the Boneyard looked at the way Tin Town was; then one scene tried for the more real look (light and air first), with before-and-after pictures for Kyle |
| The Lab: a compelling place to learn | LAB-LOOK | Next: the three weak pictures listed under round 13 on the card; then the challenges in the 3D world |
| The machines drawn | MACHINE-ROADS, MACHINE-DRILL | The rules are merged; Claude draws the machines and the worked ground |

**Waiting for Kyle's word, do not start:** the apprentice's slice 2 (bores and apprentices kept in the save); RUN-FIRE-LINE
(a future idea); the Cockpit's "Background" view; everything in "when a boss comes out" (`docs/FEUDS_AND_RUNS.md`), which
waits for a job Kyle calls worth playing.

Nothing on integration is released since 14 November. `story-everburn`, `scablands-runs` and `scablands-realism` are
`dev`; `titan-bowl`, `wasteland-town`, `menu-front-door` and `deep-vasca` stay off.

## Looking back on Thursday 19 November

The same five counts, taken for 17 to 19 November and set beside these for 9 to 16 November (eight days):

| Count | 9 to 16 November |
| --- | --- |
| Cards merged | 22 in eight days, all on four of the days (3, 5, 10 and 4); four days with none |
| Lines changed in checks for every 100 lines changed in the game (`tools/test-*`, `tools/scenarios` and the check runners against `src` and `public`) | 85; on 15 November 137 |
| Lane runs a card had | Hot Delivery had two whole runs and six scripted drives; the rule is now one of each |
| Things put in front of Kyle or Gratian (a job to try, a picture sheet, a thing switched on) | One job to try (Hot Delivery), one story released and taken out again |
| Nights the full check reported by itself | None since 15 October; the task was repaired on 16 November |

Command for the first two: `git log --since <day> --until <day> --numstat` over those paths, and the merges by their
commit messages ("merged"). If the second count has not fallen and the fourth has not risen, the next change is to how
cards are cut, not to the checks.

## Rules of thumb learned on 11 and 12 November

- Pictures from the game and a scripted Medium driver come before believing a design. Both of Claude's escort
  designs passed their tests on Easy and could not be won on Medium until a helper played them.
- A model nobody has loaded in the game is not checked. Four Scablands models drew white and one stood on end.
- A helper that finds the card wrong stops and says so. That saved the gas run from being built on raids that did
  not exist.

- A battle's scripted table must count what the player sees, not only wins and health. The first field battle
  met its tests while the furnace's fire never once landed on Big Bess for a driver who fought; seconds of fire
  landing is now a column. A helper that finds the targets cannot be met inside its limits stops and says why.
- A hidden browser pane does not animate. A look in a real window needs the session open on a screen; say so in the
  release note when it was not done.

## Switched off, and staying off until its card says otherwise

`story-everburn`, `scablands-runs`, `scablands-realism`, `titan-bowl`, `wasteland-town` and `menu-front-door`. The front door was pulled
on 30 October at Gratian's request; do not switch it on unasked.

## Start prompt for Codex

```
You are Codex's lead for The Duel. Work in
C:\Users\kyleb\.codex\worktrees\wasteland-integration\the-duel-remake on
integration/wasteland. Read AGENTS.md, then docs/board/next-run.md, then run
node tools/board.mjs. Take the cards under CODEX CAN START NOW from the top,
audit cards first, and open the next card as soon as a lane merges. Never start
a card owned by Claude. Stop only when no Codex card is ready, then run the
janitor sweep and write one handoff line in docs/board/run-log.md.
```

## Retained facts

- Sound was approved by Kyle on 11 October; recipes and current runtime audio remain.
- Snow's accepted pine clearance is at least 6.44677 m; there is no fourth shared-snow art
  round.
- Claude owns Harbour base and finishing cost.
