# SHIPS-OUTLINES-PACK

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud** (Kyle, 1 December 2026): build on `codex/ships-outlines-pack` from `origin/integration/wasteland`
and open a pull request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15).

Codex's card (Sol: a data format, no art and no physics). From the audit of 2 December 2026, agreed by Claude and Codex.

`src/world/ships-outlines.js` is 1,581,618 bytes, 79% of the 2 MB target for one file (`tools/size-targets.json`). It
holds 26,574 collision boxes for Deck Town, one per line, as `[root, cell, west, bottom, north, east, top, south]` in
metres. Each line repeats the root's name and spells the cell as a string. The same boxes stored as whole millimetres
measured from each cell's own corner take about 841,000 bytes, 46.8% less. Claude and Codex each measured that in
memory, and Codex ran `tools/test-ships-scene.mjs` against it: it passed.

Behind `deck-town` (`dev`), no save, no pay, nothing the released game does (rule 23).

## What to build

1. **Change the generator and its output together.** `tools/ships-outlines.mjs --write` writes the new form, and the
   committed `src/world/ships-outlines.js` is that command's output. A rebuild after a model change then keeps the
   saving. The old one-row-per-line form goes in the same change.
2. **The stored form.** One entry per root, in today's order: the root's name, its cell size in metres (0.5 for the
   lighthouse, 1 for the rest, taken from the generator's own `cell` value and never guessed from the name in the
   decoder), then one flat list of numbers, ten per box: part, cell x, cell y, cell z, and the six bounds as whole
   millimetres measured from that cell's corner.
3. **Store the offsets exactly as they come.** They run from -1 to 1,001 mm, because the generator rounds lower bounds
   down and upper bounds up (line 73). 897 of the 159,444 values lie outside the cell. Clamping them to 0 to 1,000
   would change collisions.
4. **The export does not change.** The file still exports `SHIPS_OUTLINES`, a frozen list of rows in today's shape,
   order and values, decoded once when the module loads. `src/world/ships-solids.js` and every solid's id
   (`deck-town/<root>/<cell>`) stay as they are. No top-level `await` (`tools/test-manifest-await.mjs`). The file stays
   an ordinary module behind the existing lazy import: no fetch, no base64, readable numbers.
5. **The generator proves its own output.** Before writing, it decodes what it is about to write and stops with an
   error unless that equals the rows it computed.

## Acceptance

- All 26,574 rows equal today's: same order, same cell ids, same numbers. `tools/test-ships-scene.mjs` line 58 (the
  fresh rebuild from `ships.glb` against the committed file) passes with its assertion unchanged.
- `src/world/ships-outlines.js` is under 900,000 bytes.
- `node tools/ships-outlines.mjs --write` on a clean checkout leaves no difference in Git.

**Checks:** `tools/test-ships-scene.mjs` (grow it by one line: the committed file is under 900,000 bytes),
`tools/test-manifest-await.mjs`, then the rule 23 small set and the build:
`node tools/run-tests.mjs --jobs 4 --filter core --filter test-replays --filter test-combat-replays --filter test-world-composition --filter test-ships-scene --filter test-manifest-await`
and `npm run build`. Adds no game event, so no sound cue. For Claude to run: nothing before the merge; the Deck Town
browser scenarios run in the night check.

**Removed:** the one-row-per-line form of `src/world/ships-outlines.js`, in this change.

If `ships.glb` or `src/world/ships-scene.js` changes on integration before this merges, merge integration in and run
`--write` again; never hand-edit the output.

## Claude answers
