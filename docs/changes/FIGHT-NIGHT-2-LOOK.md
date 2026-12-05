# FIGHT-NIGHT-2-LOOK

The scout, pursuer and Wash crews use the shared walking, striking and falling poses. A brand blow leaves a flat body and a small red pool. The flamer uses the eight-frame hold and silhouette. On release `fight.boof` sounds with `night.ash-man.poof`. The ash expands and clears in 1.5 s during the normal dialogue. The orange brand mark now has a dark rim.
Checked `eef44b7f2` from claim `f5148c12f`. All four card checks and four guards passed. Replay and world checks matched all 306 race, 12 combat and 65 world fingerprints. Production build passed in 1.86 s. Board and repository checks passed.
Screened 267 older suite references for the specific hooks, cues and scenarios. 25 of 26 selected older suites passed together. The unchanged terrain microbenchmark measured 0.183 ms under load, then passed at 0.048 ms alone against its 0.15 ms budget. The broad shared-file readers remain with the rule 23 night check.
**Changed assertions** The pre-P4 sound-bank hash excludes the new story cue, which has its own flag and bus checks. The figure and Night 2 checks now cover the three kinds, shared finisher, disappearance and dialogue clocks. All previous assertions remain.
**Removed** The rigid Night 2 poses, the flamer’s leftover body and brand arc, and the unoutlined orange aiming mark. Story rules, outcomes, saves and rewards keep their prior behavior.
## For Claude to review

[Eight game frames](../board/looks/fight-night-2/round-1.jpg) and the [look review](../board/looks/fight-night-2/round-1-review.md) show the result. The brand panel uses the shared rule’s fall pose. The ordinary scout outing supplied the flamer event.
## For Claude to run

Play `look-night-2-fight` and listen to the thump and ash in the scout outing. It passed with eight pictures and zero warnings or errors. The older private runs passed with 21 lamp, 18 hit and 14 Night 2 pictures, all with zero warnings or errors. Raw pictures and the stereo recording are in `.evidence/2026-12-04/fight-night-2-look/final/look-night-2-fight/`.
Check the two narrow `app.js` release-queue lines beside `STORY-OUT-OF-APP` and `TOWN-RUN-MESSAGES` when their branches reach integration. The merged control-prompt changes are in different functions.
