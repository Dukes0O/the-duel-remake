# Audit 3F-1 — shared art references

Moved 13 unchanged PNGs and their credits from `public/assets/reference/` to `tools/blender/references/shared/`. Updated readers and 43 paths in seven review fixtures. The placement guard reserves the old directory, including mixed-case Windows spellings.
Removed 12 local path prefixes from five credits files. Ten entries retain the source filename. Two named only an external directory.
Art sources now have an 8,000,000-byte advisory. The largest is 3,822,567 bytes. Other ordinary tracked files retain their 2,000,000-byte target.
Re-recorded the shared credits SHA-256 as `9b1dacf07ece530454902040f5d021a0d192567d28d74b5a1a8a707e9ad96cd2` because its eight document links now climb one additional directory.
Re-recorded the P1 recipe hash in its P2 child and the crew recipe hash in the three Vesper pins because their source paths moved. Image bytes, model hashes and historical review pins are unchanged.
Base `7bb4fe33e`, checked implementation tree `db269d1ffa`. Focused checks passed 15/15, changed lane 92/92, production build and independent review passed. Race replays (34 cases), combat replays (four encounters) and world signatures (32 events) matched.
Fresh production builds measured 571,394,229 bytes before and 538,970,653 after. The six portable vehicle exports regenerated into scratch matched all 45,597,264 tracked bytes.
**Removed** the 14 shared reference files from the game download. The preflight left the six public vehicle GLBs in place.
