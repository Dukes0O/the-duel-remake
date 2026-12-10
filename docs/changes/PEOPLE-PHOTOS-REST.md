Status: ready to merge

- Part 1 remains as delivered at `4805332f9`, awaiting Claude's look; no Part 1 fault received or asset changed. Its 20 photos and 466,422-byte sheet remain intact.
- Part 2 complete: 20 source JPEGs for Captain Imre, Mr Penny, Gasket and Pim, made and committed in that order. Method, prompts, cross-view checks and registration: `tools/blender/references/borrowers/people-photos.md`. Added catalog hashes and credits only.
- Person commits and tries: Imre `f5ebecbb6` (five calls); Penny `9c65c55b7` (six calls, left-body patches corrected); Gasket `f0733ec23` (five calls); Pim `f77c18f30` (five calls). Each has five accepted views. Other views all first take.
- Sheet: `docs/board/looks/people-photos/borrowers-1.jpg`, 495,077 bytes, committed at `d5712cc6c`. Compared all five views per person before keeping; all four are distinct on the sheet.
- Checks on `d5712cc6c`: `test-board` PASS (602); `test-repo-hygiene` PASS; `test-review-evidence` PASS (877 checks, 11 subtests; initial sandbox run lacked FFmpeg, rerun passed outside sandbox with its installed path).
- Art catalog readers: `test-art-sourcing` PASS; `test-p4-kits` PASS (35 props); `test-tanker-valve-source` PASS (30). Catalog search distinguishes art from audio readers.
- Claude must run `test-convoy-tanker-art` and `test-salt-flats`: both launch Blender, excluded by this photo-only brief. No browser scene is needed. Claude judges both sheets for matching views, clear limbs and distinct people (Part 1 also child ages).
- Extra checks: all 20 new JPEGs 1,024 by 1,536; hashes match; body crops registered to rows 72-1,463 (JPEG edge detection varies by one pixel); sheet below 500 KB; `git diff --check` PASS. Part 1 catalog entries and assets unchanged.
- Changed assertions: no assertion expression changed. Added only the required `borrowers-1.jpg` path to the hygiene placement predicate; size checks remain unchanged.
- New player text or speech: none. Saves, money and pay: untouched; no independent save review needed.
- Scope differences: Part 2 only under the current Director brief; no merge, push, Blender, game changes, guards or build. Stop here; Parts 3 onward need a later run.
- Removed: no existing assets. Recycled this run's two temporary image-finishing scripts; generated originals outside the lane left in place.

- Part 3 in progress: Old Tam, five views accepted on first takes; catalog hashes, credits and photo notes added.

- Part 3 in progress: Lug, five views accepted on first takes; catalog hashes, credits and photo notes added.

- Part 3 in progress: Mrs Vane, five views accepted on first takes; catalog hashes, credits and photo notes added.

- Part 3 in progress: Nan Tallow, five views accepted in seven calls; catalog hashes, credits and photo notes added.
