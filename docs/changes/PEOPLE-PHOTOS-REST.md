Status: ready to merge

- Part 3 only: 20 source JPEGs for Old Tam, Lug, Mrs Vane and Nan Tallow, made with the built-in picture tool and committed in card order. Parts 1 and 2 assets and catalog records unchanged; no Part 1 fault received.
- Person commits: Old Tam `dea03ab47`, Lug `558cef34f`, Mrs Vane `a1b56cbd8`, Nan Tallow `dc52e6f3a`. First three: five calls each, all first takes. Nan: seven calls; rear buckle and head-left strap each corrected once; other views first take.
- Compared all five views before keeping each set: face, hair, headgear, clothes, accessory sides, empty hands and clear sleeves. Prompts and choices: `tools/blender/references/borrowers/people-photos.md`; scope decisions: `docs/board/questions/PEOPLE-PHOTOS-REST.md`.
- Sheet at `3b06501b0`: `docs/board/looks/people-photos/borrowers-2.jpg`, 498,435 bytes. Four rows in card order; five views each. Catalog hashes and credits appended only.
- Checks on `3b06501b0`: `test-board` PASS (636); `test-repo-hygiene` PASS; `test-review-evidence` PASS (893 checks, 11 subtests). Initial sandbox run lacked FFmpeg; rerun outside sandbox found the installed tool and passed.
- Art-catalog readers: `test-art-sourcing` PASS; `test-p4-kits` PASS (35 props); `test-tanker-valve-source` PASS (30). `git grep -l catalog.json -- tools` also finds audio readers, which read a separate catalog.
- Claude must run `test-convoy-tanker-art` and `test-salt-flats`: they launch Blender, excluded by this photo-only brief. Claude must judge `borrowers-2.jpg` for matching people across views, clear limbs and four distinct people. No browser scene is needed.
- Extra checks PASS: all 20 JPEGs 1,024 by 1,536; hashes match; prior catalog records unchanged; no Part 1/2 assets or game files changed; sheet under 500 KB; `git diff --check`. Bodies uniformly registered to the common 1,392-pixel crop at row 72; visible JPEG edges vary by a few pixels.
- Changed assertions: added only `borrowers-2.jpg` to the hygiene placement predicate, as the card requires. No assertion expression or size limit weakened.
- Every new player line or speech: none. Saves, money and pay: untouched; no independent save review required.
- Scope differs from the full card only as directed: stop after Part 3; no Blender, game change, guard, build, merge or push. Parts 4 onward await a later run; sheet verdict remains Claude's.
- Removed: no existing assets. Recycled this run's temporary `.qa-dist/finish-part3.py`; generated originals outside the lane left in place. No board, README or VERIFICATION edits.
