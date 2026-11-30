# STORY-NIGHT-1-FIX

- Reserve trips journal a mark; only Night 1 skips the nightly burn in both job and saved ledger.
- A smothered reserve lamp stays out without spending the last ember; Auntie gives Claude's exact line.
- Reserve arrival no longer predicts zero; closing counts one. Ordinary roads keep their gate loss and burn.
- Checked code: `c0d78af39` plus this card's diff; only review/status/note edits follow the checks.
- Rule 23 (`--jobs 2`): all 11 selected suites passed: core (804), replays, combat replays, world composition, Night 1/Easy, Night 2/polish/scenario, ember-save, career-backup.
- First run stopped when another heavy job raised the count to three; unfinished suites resumed, guards repeated after the reserve-memory label was added.
- Fingerprints unchanged: 306 replay, 12 combat replay and 65 world-composition checks passed.
- `npm run build`: passed (existing chunk/import warnings). Board: 562 checks passed. Repository hygiene and `git diff --check`: passed.
- Assertions: added held/smothered reserve, full job/save equality, Night 2 opening, ordinary roads and later burn checks; none weakened.
- Browser/frame: not required for this off-switch fix; Claude reviews the merged story batch.
- Sound: existing `night.one.lamp` cue unchanged; no new sound event.
- Removed: reserve-trip gate stock loss, Night 1 reserve burn, and its false zero-at-dawn forecast.
