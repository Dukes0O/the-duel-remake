Status: ready to merge
# RAIDER-RUN-POWER-UPS
Built: SPEED, FAN, POWER and ROCKET, three levels each, cycling kill-rhythm drops and guaranteed convoy leaders.
Crates: labelled riveted cases, distinct icons/colours, slow drift, pulsing reach rings; collection ring, HUD marks and four sound cues.
Rules: steer over to collect; personal levels carry across stages, a wreck costs the last level; new go resets them; garage weapons stack.
Gate: existing arcade-preview dev switch. Difference: no extra lives; wreck means life lost. Decisions are in the card and questions file.
Checks (runtime 5186131c6, final test/notes commit): Raider Run 313, game contract 604, cabinet 385 passed; six Easy seeds collected ten levels each and cleared stage 1.
Guards passed: core 804, replays 306, combat replays 12, world composition 65; build passed (chunk/import warnings). Board 618, repo hygiene and git diff --check passed.
Assertions: no old assertion text or limits changed; the 190 legacy checks now use powerUps:false to retain their original balance target.
Added 123 enabled-feature checks, including an enabled idle go under three minutes and full-run determinism; stronger powered winners are checked separately. Claude reviews the baseline setup change at merge.
Player text: SPEED; FAN; POWER; ROCKET; STEER OVER WEAPON CRATES TO LEVEL UP.
Player text templates: PLAYER {1|2}: {SPEED|FAN|POWER|ROCKET} LEVEL {1|2|3}; PLAYER {1|2}: {kind} LEVEL LOST; PLAYER {1|2}: FULL POWER. No speech.
Save/money/pay: no record or storage code changed; newGo/newCar/startStage/hurtCar/stepPlay hold temporary levels outside progress; keep/cleanProgress/newProgress unchanged.
Claude owes arcade-games (start/play/pause/end/exit/performance) and look sheet: all four crates, fan 1/3/5/7, both players' marks and collection ring; browser cannot run in this sandbox.
Removed: nothing. No fingerprints re-recorded. No live game, player save, board, scene script or look tool changed; no merge or push.
