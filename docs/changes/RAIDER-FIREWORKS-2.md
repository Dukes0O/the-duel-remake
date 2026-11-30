# RAIDER-FIREWORKS-2
Render-only larger peony/willow/ring shells, trailing stars, launch smoke and ground/car flash; simulation and chances unchanged.
Cues: existing `raider.launch` whistle retained; `raider.fireworks` report/body/crackles strengthened; no new events.
Eight-car ceiling before/after: 768 star points + 32 smoke sprites; max star draws 32 -> 1; solo shell 24 -> 64 heads + 128 trail samples.
Checks on `e60364c0e`, with only the eight-car test fixture correction and docs added in this commit; no later game-code changes.
PASS: core (804), test-combat-replays, test-manifest-await, test-race-raiders-down, test-p4-audio, test-race-raiders-fly.
PASS: test-replays, test-repo-hygiene-rules, test-repo-hygiene, test-review-evidence, test-world-composition; extra test-board (549).
Unchanged pins: replays 306 checks/34 cases; combat replays 12 checks/4 encounters; world composition 65 checks/32 events.
P4 audio race fingerprint unchanged: 797e1c5a53423d2cacf2317b084aa4fffb9785a1dee353d828a1a4624823f038.
PASS: npm run build (2.12 s; existing chunk/import warnings). No frame check: fixed pool and fewer star draws, per card.
PASS: raider-flight look, 12 captures, zero warnings/errors, High, memory-only, private port 48626; sheet round-2.jpg 497302 bytes.
Initial setup failures resolved: Chrome startup (zero captures) retried outside sandbox; FFmpeg path supplied; eight-car fixture expanded past campaign cap.
Assertions: none changed or loosened; added read-only/cap/repeatability coverage. Only failed/unrun checks resumed (8/8); first four passes retained.
Independent review approved e60364c0e and fixture correction; Claude art/sound verdict pending. Board: review / claude.
**Removed:** per-burst star geometries/materials replaced by one shared pool; own raw evidence, build and QA scratch recycled after review.
