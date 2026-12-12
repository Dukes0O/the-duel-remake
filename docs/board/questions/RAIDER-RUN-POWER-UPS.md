# RAIDER-RUN-POWER-UPS decisions

10 December 2026. What counts as losing a life in a health-bar game? Options: add spare lives, lose a level on
every hit, or lose the last collected level on a wreck. Pick: a wreck. It preserves the existing health and end
rules and costs exactly one level. Levels carry through the stage garage, including a surviving co-op player's
levels. No in-go level enters the kept progress record.

Switch and scope: use the existing arcade-preview dev switch, since games cannot import src and the entire
cabinet remains preview-only. Options were a new cabinet message/switch or the existing gate. Pick: the existing
gate; no cabinet, feature-flag or saved-progress changes are needed. Files: Raider Run's rules, scene, HUD,
sounds, its rules suite and simulation driver, plus this card and its change note.

Collection after the first rules run: an idle car caught drifting crates and cleared stage 1, breaking the existing
under-three-minute idle contract. Options: weaken that assertion, reduce all upgrades, or require steering over
the crate. Pick: steering (nonzero car velocity) at collection. The card explicitly asks for driving over pickups;
no idle reward is needed. Keep the assertion and the satisfying weapon strength.

Baseline balance checks: with crates, the old sweeper clears stages and the human driver wins stage 1 more often.
Options: reduce upgrades until the old death/win limits hold, replace the old assertions, or test baseline balance
with crates disabled and add enabled-feature checks. Pick: keep all old assertions on a go with powerUps:false,
and test the enabled game separately (real scripted collection, wins, effects and determinism). newGo's optional
third argument supplies this game-local switch; the actual page keeps it on inside arcade-preview. This protects
the old guns and health balance without requiring the new reward to leave win rates unchanged.
