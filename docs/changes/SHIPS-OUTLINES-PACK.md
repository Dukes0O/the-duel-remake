# SHIPS-OUTLINES-PACK

Deck Town stores box bounds as cell-local integer millimetres and decodes them on the existing lazy load.
The file went from 1,581,618 to 889,648 bytes (43.75% smaller). All 26,574 rows match `b70e14eff`, including 897 offsets outside their cells.
The generator imports its emitted source and compares decoded rows before writing. `--write` on `b9f51eb8a` left Git clean.

- Checks on `b9f51eb8a`: core (804), ships scene, manifest await (1,121), race replays (306), combat replays (12) and `npm run build` passed.
- The default Node 24.22.1 world guard gave the same Pacific Canyon hash mismatch on `b70e14eff` and `b9f51eb8a`. `node --no-use-std-math-pow tools/test-world-composition.mjs` passed all 65 checks on `b9f51eb8a`.
- Handoff board and repo hygiene passed. The two replay guards matched their pinned fingerprints.
- Changed assertions. Added the 900,000-byte limit. The fresh GLB equality assertion and world fixtures are intact.
- For Claude. Review the diff and build the merged result. The night check covers `ships-decks`. Include `look-deck-town` if the night batch's path selector omits it.
- **Removed** the old one-row-per-line collision data.
