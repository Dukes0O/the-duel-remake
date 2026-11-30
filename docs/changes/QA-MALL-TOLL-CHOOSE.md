# QA-MALL-TOLL-CHOOSE

Cause: the scenario released held F before a simulation step sampled it, so opening Sump's talk depended on a rendered frame landing between the two browser commands.
Evidence: original native run timed out before payment three; screenshot showed no conversation, phase/scene null, options/disabled reasons empty, scrap 44, player at Sump, gate shut.
Fix: advance 1/30 s after each F press and release; keep the original 120 s wait and dump talk state plus a screenshot if choose times out.
Scope: scenario only, behind story-choices; no game events or sound cues added.
Checked code: HEAD 63cd2f0c6 plus scenario blob eaf2e1636e971cc26718afac678119e3da1e8c53 (this commit's code).
Browser: open-mall-road-toll passed three solo runs; all used memory-only saves, with zero browser warnings/errors.
Pool: --jobs 4 passed 4/4: toll, open-burned-scout, open-stranded-hauler, open-checkpoint; zero browser warnings/errors.
Suites: test-open-mall-road-toll, test-open-sites, test-thread-shape passed; these are every suite returned by git grep -l mall-road-toll -- tools.
Guards: --jobs 2 small set passed 7/7; core 804, race fingerprints 306, combat fingerprints 12, world composition 65 checks unchanged.
Build: npm run build passed (existing chunk-size/dynamic-import warnings); board and repository hygiene checks passed.
Assertions: unchanged; all five payments remain 8, 8, 8, 12, 12 scrap, followed by driving through the gate. Rule 23; no lane tier.
Environment: sandbox Chrome lost DevTools before startup; native Chrome ran acceptance checks. Hygiene fixtures initially found the parent Git repo; both hygiene suites passed with GIT_CEILING_DIRECTORIES at the lane's temporary folder.
**Removed:** frame-dependent F tapping replaced in place; this lane's raw evidence, build output and scratch recycled after inspection.
