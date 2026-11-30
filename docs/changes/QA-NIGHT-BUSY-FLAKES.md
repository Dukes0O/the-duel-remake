# QA-NIGHT-BUSY-FLAKES
Cure: drain the browser pool, then run these four unchanged recipes one at a time at its end; ordinary work keeps four workers.
Checked source: base 0c0024765bfe5207625f86d47636c703f0b40d2f plus this commit's patch (final two browser batches without temporary frame counters).
arsenal-wave1-audio: audio-clock triggers at .7/1.6/2.5/3.3 s and the fixed 4.4 s recording need real simulation frames for flight updates and retirement.
lab-view: 15 s key deadlines, 250 ms position polling and 550 ms braking depend on rendered frames; late stops can hit the bending rig.
lab-walk: polling/braking plus 100-180 ms walking pulses can miss the narrow machine approach and its facing prompt.
lab-restore: 100 ms lining-up pulses, 250/500 ms braking and the real 44-60 s restoration depend on steady frames.
Diagnostic page frame averages, concurrent/serial: audio 14.5/15.8, view 56.1/56.5, walk 38.1/50.4, restore 50.4/53.2 FPS; includes setup/waits, not a frame gate.
Concurrent baseline: 3/4; reproduced lab-walk's weighing-pad timeout. The other three old failures did not recur in that baseline.
Browser checks: 16/16 PASS; all four twice at --jobs 1 and twice at --jobs 4 beside other lanes' heavy jobs; memory-only saves, no warnings/errors.
Tool checks: test-browser-scenarios 19/19 PASS (new case proves serial order, no overlap, retained results and continuation after failure); test-full-check 68/68 PASS.
Requested core/board/hygiene: 5/6 first run; hygiene-rules then PASS (165 checks) with GIT_CEILING_DIRECTORIES isolating lane-local temp fixtures. Build PASS (chunk/import warnings).
Existing assertions/tolerances unchanged; no game code, sound events, save fixtures or replay recordings changed.
Standing failures: removed only these four after both loaded passes; the two unrelated frame entries remain.
Removed: competing browser execution for these four recipes; no scenario removed. Temporary measurement code and generated evidence removed before handoff.
