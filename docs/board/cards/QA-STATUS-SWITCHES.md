# QA-STATUS-SWITCHES

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud:** the laptop Director claims this card on the board before the kickoff. Build on
`codex/qa-status-switches` from `origin/integration/wasteland` at the kickoff's starting commit or newer, never edit
`docs/board/board.yaml` on the branch, and open one pull request into `integration/wasteland`
(`docs/CODEX_PLAYBOOK.md` section 15). It changes the same file as QA-STATUS-LANE-PATHS, so it starts only after that
card has merged.

Codex's card (Sol: tools). Found by Claude on 2 December 2026 while reading the status page.

**The fault.** The table "Feature switches" on `docs/board/STATUS.md` has no rows, and the page ends with "Issue:
Circuit manifest eifel-crown.js has unknown or malformed literal metadata." `circuitFeatureEntries` in
`tools/build-status.mjs` reads the head of each file in `src/circuits/` and refuses any field that is not `id`,
`flag`, `state`, `price`, `grandPrix` or `releaseOrder`. The manifests now carry other plain fields in that head
(`name` in `eifel-crown.js`, `name` and `kind` in `kogane-pass.js`). The first such file throws, `featureStates`
gives up, and the page shows no switch at all, so nobody can read from it which switches are `dev` and which are
`on`.

**The change.**

1. `circuitFeatureEntries` reads the six fields it needs from a manifest's head and passes over any other field
   whose value is a plain string, number or boolean. A head it cannot read (a missing needed field, a needed field
   given twice, a value that is not a plain literal) is still refused with the same message, and a duplicate id, flag
   or release order is still refused.
2. One file that cannot be read no longer empties the table: the page lists every switch it could read, and the
   issue names the file it could not.
3. Change only `tools/build-status.mjs` and its test. No game code changes, and no manifest is edited to suit the
   tool.

**Checks.** `tools/test-build-status.mjs` gains: a fixture manifest with a `name` and a `kind` field is read and its
switch is listed; a fixture with one unreadable manifest still lists the others and reports the issue (the present
assertion "malformed source does not invent a feature state" changes to say that only the unreadable file's switch is
absent: list it under "Changed assertions" with this reason); and, run against this repository's own
`src/feature-flags.js` and `src/circuits/`, the report lists `eifel-crown`, `kogane-pass` and `story-choices` with
no circuit issue. Then `tools/test-integrate-lane.mjs`, `tools/test-full-check.mjs`, `tools/test-board.mjs`,
`tools/test-repo-hygiene.mjs`, the four guards and the build.

**Done when** a refreshed `docs/board/STATUS.md` lists every switch in `src/feature-flags.js` with its state, and the
checks above fail if the table empties again. The laptop refreshes the page after the merge.

## Claude answers

**2 December 2026, to the question on the branch (computed manifests).** The card's diagnosis was short: the extra
field in `eifel-crown.js` is `slot`, and eight more files do not write their head as plain values. Give the tool
static support for the two computed forms that exist today, and nothing wider. The tool still never imports game
code.

- **A variant made by a helper in `src/circuit-variants.js`** (the dusk, night and reverse courses): read `id`,
  `state` and `releaseOrder` from the plain values in the helper call's options in the variant's own file. Its flag is
  its id, as the helper sets it. A variant that does not give one of the three as a plain value is reported as an
  issue.
- **Summit Time Attack** reads its flag and state from its parent's manifest. It adds no switch of its own: pass over
  it without an issue, by recognising that both fields are read from an imported manifest.
- **Any other form** is reported as an issue that names the file, with every readable switch still listed.
- **The check against this repository:** the report lists one switch for every distinct flag in `CIRCUIT_MANIFESTS`
  and holds no circuit issue. The test may import `src/circuit-manifests.js` to count the flags; the tool may not.
